// Reads media out of a time tracker, for Media consumed. The admin page uses it for pasted rows, and
// scripts/update.mjs for the daily import. admin/README.md, "The tracker", shows the layouts it understands.
import * as site from './site-file.js';

// ---------- Rows ----------

// Tab-separated (copied from a spreadsheet) or comma-separated (downloaded from one), with quoted cells
export const splitRows = (text) => {
  const separator = text.includes('\t') ? '\t' : ',';
  const rows = [[]];
  let cell = '';
  let isQuoted = false;
  const endCell = () => {
    rows.at(-1).push(cell.trim());
    cell = '';
  };
  const source = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  for (let i = 0; i < source.length; i++) {
    const c = source[i];
    if (isQuoted) {
      if (c === '"' && source[i + 1] === '"') cell += source[++i];
      else if (c === '"') isQuoted = false;
      else cell += c;
    } else if (c === '"' && !cell.trim()) {
      isQuoted = true;
      cell = '';
    } else if (c === separator) endCell();
    else if (c === '\n') {
      endCell();
      rows.push([]);
    } else cell += c;
  }
  endCell();
  return rows.map((cells) => cells.map((words) => ({ words, isGray: false })));
};

// ---------- What the columns are ----------

const KIND_WORDS = {
  Books: /^(books?|reading|read)$/i,
  Films: /^(films?|movies?)$/i,
  TV: /^(tv|tv ?shows?|shows?|series|television)$/i,
};
const kindOf = (words) => site.KINDS.find((kind) => KIND_WORDS[kind].test(words.trim()));
const COLUMNS = {
  when: /^(date|day|month|when|finished)$/i,
  kind: /^(kind|type|medium|category|format)$/i,
  title: /^(titles?|names?|media|what)$/i,
  note: /^(notes?|status|key|mark)$/i,
  recommend: /^(recommend(s|ed|ation)?|rec|red box|favou?rites?)$/i,
};

// Finds the row of headings. Either one row per title, or a column for each kind.
const findColumns = (rows) => {
  for (const [i, row] of rows.slice(0, 12).entries()) {
    const columns = {};
    const kinds = [];
    row.forEach(({ words }, at) => {
      const name = Object.keys(COLUMNS).find((key) => COLUMNS[key].test(words));
      if (name) columns[name] ??= at;
      if (kindOf(words)) kinds.push([at, kindOf(words)]);
    });
    if (columns.title !== undefined && columns.kind !== undefined) return { start: i + 1, columns };
    if (columns.title === undefined && kinds.length > 1) return { start: i + 1, columns, kinds };
  }
  // No headings: a date or month, a kind, a title, then maybe a note and a recommendation
  if (rows.some((row) => kindOf(row[1]?.words || '') && row[2]?.words))
    return { start: 0, columns: { when: 0, kind: 1, title: 2, note: 3, recommend: 4 } };
  throw new Error(
    'The columns weren’t recognized. Include the row of headings: Date, Kind and Title, or Date, Books, Films and TV.',
  );
};

// ---------- Dates, notes and titles ----------

const MONTHS = 'January February March April May June July August September October November December'.split(
  ' ',
);
// { month: 'January 2027', day: '2027-01-03' or '' }, or null. Without a year, it is the latest one that isn't
// in the future.
export const readWhen = (words, today = new Date()) => {
  const [nowYear, nowMonth] = today
    .toLocaleDateString('en-CA', { timeZone: 'America/New_York' })
    .split('-')
    .map(Number);
  let year;
  let month;
  let day;
  const iso = words.match(/^(\d{4})-(\d{1,2})(?:-(\d{1,2}))?/);
  const slashes = words.match(/^(\d{1,2})[/.-](\d{1,2})(?:[/.-](\d{2,4}))?$/);
  const named = words.match(
    /^(?:[a-z]+,? )?([a-z]{3,})\.? ?(\d{1,2}(?!\d))?(?:st|nd|rd|th)?,? ?(?:'?(\d{4}|\d{2}))?$/i,
  );
  const dayFirst = words.match(/^(\d{1,2})[ -]([a-z]{3,})\.?(?:[ ,-]+(\d{4}|\d{2}))?$/i);
  const monthNumber = (name) => MONTHS.findIndex((m) => m.toLowerCase().startsWith(name.toLowerCase())) + 1;
  if (iso) [, year, month, day] = iso;
  else if (slashes) [, month, day, year] = slashes;
  else if (dayFirst) [day, month, year] = [dayFirst[1], monthNumber(dayFirst[2]), dayFirst[3]];
  else if (named) [month, day, year] = [monthNumber(named[1]), named[2], named[3]];
  month = Number(month);
  if (!month || month > 12 || Number(day) > 31) return null;
  year = Number(year) || (month > nowMonth ? nowYear - 1 : nowYear);
  if (year < 100) year += 2000;
  const two = (n) => String(n).padStart(2, '0');
  return {
    month: `${MONTHS[month - 1]} ${year}`,
    day: day ? `${year}-${two(month)}-${two(Number(day))}` : '',
  };
};

const NOTE_WORDS = [
  ['unfinished', /[*!]|unfinished|not finish|dnf|in progress|still|currently|actively/i],
  ['again', /#|again|recons|re-?(read|watch)/i],
];
const noteOf = (words) => NOTE_WORDS.find(([, pattern]) => pattern.test(words))?.[0] || '';
const isYes = (words) => Boolean(words) && !/^(no?|false|0|-|–|—)$/i.test(words);

// "Veronica Mars (movie)" and "veronica mars" are the same title
export const sameAs = (title) =>
  title
    .replace(/ \((book|movie)\)$/, '')
    .normalize('NFKD')
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^\p{L}\p{N}]/gu, '');

// The key of the 2026 tracker: # reconsumed, * did not finish, ! still consuming, before or after a title.
// known has the titles already on the site, because some titles have a mark of their own (Thunderbolts*).
const splitMarks = (words, known) => {
  if (known.has(words)) return [words, ''];
  const [, before, title, after] = words.match(/^([#*!\s]*)(.*?)([#*\s]*(?:\s!)?[#*\s]*)$/s);
  if (known.has(title + after.trim())) return [title + after.trim(), before];
  // An exclamation point right after a word is taken as the title's own (Airplane!), unless the site knows better
  if (title.endsWith('!') && known.has(title.slice(0, -1))) return [title.slice(0, -1), `${before}!`];
  return [title, before + after];
};

// ---------- Reading ----------

// Gives { entries, skipped, through }. An entry is { month, kind, title, note, isRecommended }, skipped has words
// about the rows that couldn't be read, and through is the last day found. Nothing else in the tracker is kept.
export const readTracker = (rows, files, today = new Date()) => {
  const { start, columns, kinds } = findColumns(rows);
  const known = new Set([
    ...Object.keys(site.read(files, 'COVERS')),
    ...site.mediaMonths(site.read(files, 'MEDIA')).flatMap((month) => month.items.map((item) => item.title)),
  ]);
  const entries = [];
  const skipped = [];
  const days = [];
  let when = null;
  for (const [i, row] of rows.slice(start).entries()) {
    const at = (name) => row[columns[name]]?.words || '';
    const number = start + i + 1;
    if (at('when')) when = readWhen(at('when'), today);
    const cells = kinds
      ? kinds.map(([place, kind]) => [row[place], kind])
      : [[row[columns.title], kindOf(at('kind'))]];
    for (const [cell, kind] of cells) {
      if (!cell?.words) continue;
      if (!when) {
        skipped.push(`Row ${number} has no date or month that could be read`);
        continue;
      }
      if (!kind) {
        skipped.push(`Row ${number} has no kind: use Book, Film or TV`);
        continue;
      }
      for (const words of cell.words.split(/\n|;/)) {
        const [name, marks] = splitMarks(words.trim(), known);
        const title = site.cleanTitle(name);
        if (!title) continue;
        const isRecommended = cell.isGray || (!kinds && isYes(at('recommend')));
        entries.push({
          month: when.month,
          kind,
          title,
          note: noteOf(marks) || noteOf(at('note')),
          isRecommended,
        });
        if (when.day) days.push(when.day);
      }
    }
  }
  return { entries, skipped, through: days.sort().at(-1) || '' };
};

// ---------- Comparing with the site ----------

const keyOf = ({ month, kind, title }) => `${month}|${kind}|${sameAs(title)}`;
export const seenKey = (entry) => `${keyOf(entry)}|${entry.note}${entry.isRecommended ? '|red' : ''}`;

// What the site doesn't have yet: new titles, and titles whose note or red box changed. seen lists what was handled
// before, so anything renamed, changed or removed on the site stays that way. Nothing is ever removed.
export const compare = (files, entries, seen = []) => {
  const months = site.mediaMonths(site.read(files, 'MEDIA'));
  const handled = new Set(seen);
  const handledTitles = new Set(seen.map((key) => key.split('|').slice(0, 3).join('|')));
  const recommended = site.recommendedList(files);
  const spelling = new Map();
  for (const { items } of months)
    for (const { kind, title } of items) spelling.set(`${kind}|${sameAs(title)}`, title);
  const changes = new Map();
  for (const entry of entries) {
    const onSite = months
      .find((month) => month.name === entry.month)
      ?.items.find((item) => item.kind === entry.kind && sameAs(item.title) === sameAs(entry.title));
    const isChanged =
      onSite &&
      !handled.has(seenKey(entry)) &&
      (onSite.note !== entry.note || (entry.isRecommended && !site.isRecommended(recommended, onSite.title)));
    if (!isChanged && (onSite || handledTitles.has(keyOf(entry)))) continue;
    const title = onSite?.title || spelling.get(`${entry.kind}|${sameAs(entry.title)}`) || entry.title;
    changes.set(keyOf(entry), { ...entry, title, old: onSite, key: seenKey(entry) });
  }
  return [...changes.values()];
};

export const apply = (files, changes) => {
  for (const { month, kind, title, note, isRecommended, old } of changes) {
    const item = { kind, title, note };
    files = old ? site.changeTitle(files, month, old, item) : site.addTitle(files, month, item);
    if (isRecommended) files = site.setRecommended(files, title, true);
  }
  return files;
};

// Moves the "through" date forward, never back
export const moveThrough = (files, day) => {
  if (!day || Date.parse(`${day}T12:00:00Z`) <= Date.parse(`${site.read(files, 'MEDIA_THROUGH')} 12:00 UTC`))
    return files;
  const words = new Date(`${day}T12:00:00Z`).toLocaleDateString('en-US', {
    timeZone: 'UTC',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  return site.replace(files, 'MEDIA_THROUGH', words);
};
