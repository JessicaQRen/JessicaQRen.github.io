// Reads and changes the content folder without disturbing the rest of each file.
// The admin page and the scheduled scripts share this, so both follow the same rules.
// "files" is always an object of paths and their text, such as { 'content/now.js': '...' }. Every function that
// changes something gives back a new one.

// ---------- Finding the parts ----------

const FILE_OF = {
  NOW: 'content/now.js',
  MEDIA_THROUGH: 'content/media.js',
  MEDIA: 'content/media.js',
  RECOMMENDED: 'content/media.js',
  COVERS: 'content/covers.js',
  THOUGHTS: 'content/thoughts.js',
  RESUME: 'content/resume.js',
  PROJECTS: 'content/projects.js',
  ART: 'content/art.js',
  CONTACT: 'content/settings.js',
  GUESTBOOK: 'content/settings.js',
};
export const CONTENT_FILES = [...new Set(Object.values(FILE_OF))];

// Returns [start, end] of the value in "const NAME = value;".
const findValue = (files, name) => {
  const path = FILE_OF[name];
  const text = files[path];
  if (text === undefined) throw new Error(`${path} is missing`);
  const opening = new RegExp(`^const ${name} = `, 'm').exec(text);
  if (!opening) throw new Error(`${path} has no ${name}`);
  const start = opening.index + opening[0].length;
  // The value ends at the first semicolon that leaves complete code before it
  for (let end = text.indexOf(';', start); end !== -1; end = text.indexOf(';', end + 1)) {
    try {
      new Function(`return (${text.slice(start, end)}\n)`);
      return [start, end];
    } catch {}
  }
  throw new Error(`${path} has an error in ${name}`);
};

const sourceOf = (files, name) => files[FILE_OF[name]].slice(...findValue(files, name));
export const read = (files, name) => new Function(`return (${sourceOf(files, name)}\n)`)();

const replaceSource = (files, name, source) => {
  const [start, end] = findValue(files, name);
  const path = FILE_OF[name];
  return { ...files, [path]: files[path].slice(0, start) + source + files[path].slice(end) };
};

// Every part of the content folder, or an error that names the broken one.
export const readAll = (files) => {
  for (const path of CONTENT_FILES) {
    if (files[path] === undefined) throw new Error(`${path} is missing`);
    try {
      new Function(files[path]);
    } catch (error) {
      throw new Error(`${path} has a typing error: ${error.message}`);
    }
  }
  return Object.fromEntries(Object.keys(FILE_OF).map((name) => [name, read(files, name)]));
};

// ---------- Writing values the way the file already does ----------

const quoted = (text) => `'${String(text).replace(/[\\']/g, '\\$&').replace(/\r?\n/g, '\\n')}'`;
const block = (text) =>
  '`' +
  String(text)
    .replace(/\r/g, '')
    .replace(/[\\`]|\$(?=\{)/g, '\\$&') +
  '`';

// Text that runs over several lines is written between backticks.
const write = (value, indent = '') => {
  if (typeof value === 'string') return value.includes('\n') ? block(value) : quoted(value);
  if (value === null || typeof value !== 'object') return String(value);
  const isList = Array.isArray(value);
  const inner = indent + '  ';
  const rows = isList
    ? value.map((item) => write(item, inner))
    : Object.entries(value)
        .filter(([, item]) => item !== undefined)
        .map(([key, item]) => `${key}: ${write(item, inner)}`);
  const [open, close] = isList ? '[]' : '{}';
  if (!rows.length) return open + close;
  return `${open}\n${rows.map((row) => `${inner}${row},\n`).join('')}${indent}${close}`;
};
export const replace = (files, name, value) => replaceSource(files, name, write(value));

// ---------- Now ----------
// NOW.text is a series of "# Heading" lines, each followed by its words.

export const nowSections = (text) =>
  text
    .trim()
    .split(/^# /m)
    .filter(Boolean)
    .map((part) => {
      const [heading, ...rest] = part.split('\n');
      return { heading: heading.trim(), body: rest.join('\n').trim() };
    });

export const nowText = (sections) =>
  `\n${sections.map(({ heading, body }) => `# ${heading}\n${body.trim() ? body.trim() + '\n' : ''}`).join('\n')}`;

// If an update changed a section while the page was open, keep the update unless she changed that section too.
export const mergeNow = (opened, mine, latest) => {
  const bodies = (text) => new Map(nowSections(text).map((s) => [s.heading, s.body]));
  const before = bodies(opened.text);
  const now = bodies(latest.text);
  const sections = nowSections(mine.text).map(({ heading, body }) => ({
    heading,
    body: before.get(heading) === body && now.has(heading) ? now.get(heading) : body,
  }));
  return { ...latest, date: mine.date === opened.date ? latest.date : mine.date, text: nowText(sections) };
};

// ---------- Media consumed ----------
// Months are { name, items }, and an item is { kind, title, note }.

export const KINDS = ['Books', 'Films', 'TV'];
export const mediaMonths = (text) =>
  text
    .trim()
    .split(/^# /m)
    .filter(Boolean)
    .map((part) => {
      const [name, ...rows] = part.trim().split('\n');
      const items = rows.flatMap((row) => {
        const kind = row.slice(0, row.indexOf(': '));
        return row
          .slice(kind.length + 2)
          .split('; ')
          .map((entry) => {
            const [, title, note = ''] = entry.match(/^(.*?)(?: \((again|unfinished)\))?$/);
            return { kind, title, note };
          });
      });
      return { name: name.trim(), items };
    });

const mediaText = (months) =>
  `\n${months
    .map(({ name, items }) => {
      const rows = KINDS.map((kind) => {
        const entries = items
          .filter((item) => item.kind === kind)
          .map(({ title, note }) => (note ? `${title} (${note})` : title));
        return entries.length ? `${kind}: ${entries.join('; ')}\n` : '';
      });
      return `# ${name}\n${rows.join('')}`;
    })
    .join('\n')}`;

const writeMedia = (files, months) =>
  replaceSource(files, 'MEDIA', block(mediaText(months.filter((month) => month.items.length))));

// Semicolons separate titles, so a title can't contain one.
export const cleanTitle = (title) =>
  title
    .replace(/\s*;\s*/g, ', ')
    .replace(/\s+/g, ' ')
    .trim();
const monthTime = (name) => Date.parse(`1 ${name}`);

export const addTitle = (files, monthName, item) => {
  if (Number.isNaN(monthTime(monthName))) throw new Error(`"${monthName}" is not a month`);
  const months = mediaMonths(read(files, 'MEDIA'));
  let month = months.find((m) => m.name === monthName);
  if (!month) {
    month = { name: monthName, items: [] };
    const place = months.findIndex((m) => monthTime(m.name) < monthTime(monthName));
    months.splice(place === -1 ? months.length : place, 0, month);
  }
  const title = cleanTitle(item.title);
  if (!title) throw new Error('Add a title');
  if (month.items.some((other) => other.kind === item.kind && other.title === title))
    throw new Error(`${title} is already in ${monthName}`);
  month.items.push({ ...item, title });
  return writeMedia(files, months);
};

const findTitle = (months, monthName, old) => {
  const items = months.find((m) => m.name === monthName)?.items || [];
  const place = items.findIndex((i) => i.kind === old.kind && i.title === old.title && i.note === old.note);
  if (place === -1) throw new Error(`${old.title} is no longer in ${monthName}. Reload the page`);
  return [items, place];
};

export const removeTitle = (files, monthName, old) => {
  const months = mediaMonths(read(files, 'MEDIA'));
  const [items, place] = findTitle(months, monthName, old);
  items.splice(place, 1);
  return writeMedia(files, months);
};

// Moves a title one place among titles of the same kind.
export const moveTitle = (files, monthName, old, step) => {
  const months = mediaMonths(read(files, 'MEDIA'));
  const [items, place] = findTitle(months, monthName, old);
  let other = place + step;
  while (items[other] && items[other].kind !== old.kind) other += step;
  if (!items[other]) return files;
  [items[place], items[other]] = [items[other], items[place]];
  return writeMedia(files, months);
};

// A new title takes its poster and red box along, unless the old title is still used somewhere.
export const changeTitle = (files, monthName, old, item) => {
  const months = mediaMonths(read(files, 'MEDIA'));
  const [items, place] = findTitle(months, monthName, old);
  const title = cleanTitle(item.title);
  if (!title) throw new Error('Add a title');
  if (items.some((i, n) => n !== place && i.kind === item.kind && i.title === title))
    throw new Error(`${title} is already in ${monthName}`);
  items[place] = { ...item, title };
  let changed = writeMedia(files, months);
  const isUsed = months.some((m) => m.items.some((i) => i.title === old.title));
  if (title !== old.title && !isUsed) {
    const file = read(changed, 'COVERS')[old.title];
    if (file) changed = setCover(removeCover(changed, old.title), title, file);
    if (recommendedList(changed).includes(old.title))
      changed = setRecommended(setRecommended(changed, old.title, false), title, true);
  }
  return changed;
};

// ---------- Posters and the red box ----------

const withoutSeason = (title) => title.replace(/ S[\d.]+$/, '');
export const coverFor = (covers, title) => covers[title] || covers[withoutSeason(title)];

const coverLine = (title) =>
  new RegExp(`^  ${quoted(title).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}: .*\\n`, 'm');
const removeCover = (files, title) =>
  replaceSource(files, 'COVERS', sourceOf(files, 'COVERS').replace(coverLine(title), ''));
export const setCover = (files, title, file) => {
  const covers = sourceOf(files, 'COVERS');
  const line = `  ${quoted(title)}: ${quoted(file)},\n`;
  const changed = coverLine(title).test(covers)
    ? covers.replace(coverLine(title), () => line)
    : covers.replace(/\}$/, () => `${line}}`);
  return replaceSource(files, 'COVERS', changed);
};

export const recommendedList = (files) =>
  read(files, 'RECOMMENDED')
    .split(';')
    .map((title) => title.trim())
    .filter(Boolean);
export const isRecommended = (list, title) => list.includes(title) || list.includes(withoutSeason(title));
export const setRecommended = (files, title, on) => {
  const list = recommendedList(files);
  if (isRecommended(list, title) === on) return files;
  const titles = on ? [...list, title] : list.filter((t) => t !== title && t !== withoutSeason(title));
  // Wrapped like the original, at about 110 characters
  const rows = [''];
  titles.forEach((t, i) => {
    const piece = t + (i < titles.length - 1 ? ';' : '');
    const row = rows.at(-1);
    if (row && row.length + piece.length > 105) rows.push(piece);
    else rows[rows.length - 1] = row ? `${row} ${piece}` : piece;
  });
  return replaceSource(files, 'RECOMMENDED', block(`\n${rows.join('\n')}\n`));
};

// ---------- Checks ----------

// The last part of each address. A thought or project can't use one of these.
export const PAGE_NAMES =
  'home index admin code content covers now research projects personal art thoughts media ppp guestbook hours mostly-movies the-log story-year activities average-day sleep relationships dictionary a-year-ago'.split(
    ' ',
  );

// Problems stop the site from being published. Notes are only reported.

const REQUIRED = [
  'index.html',
  'code/site.js',
  'content/pages.js',
  'code/site.css',
  'projects/hours/hours-data.js',
  'projects/movies/movies.html',
];

// paths is a Set of every file in the repository.
export const check = (files, paths, today = new Date()) => {
  const problems = [];
  const notes = [];
  let site;
  try {
    site = readAll(files);
  } catch (error) {
    return { problems: [error.message], notes };
  }
  const months = mediaMonths(site.MEDIA);
  const titles = new Set(months.flatMap((month) => month.items.map((item) => item.title)));

  for (const path of REQUIRED) if (!paths.has(path)) problems.push(`${path} is missing`);
  for (const month of months) {
    if (Number.isNaN(monthTime(month.name))) problems.push(`Media consumed: "${month.name}" is not a month`);
    const seen = new Set();
    for (const { kind, title } of month.items) {
      if (!KINDS.includes(kind)) problems.push(`Media consumed, ${month.name}: "${kind}" is not a kind`);
      if (seen.has(kind + title)) notes.push(`${title} is listed twice in ${month.name}`);
      seen.add(kind + title);
    }
  }

  const used = new Set();
  const needsFile = (file, where) => {
    used.add(file);
    if (!paths.has(file)) notes.push(`${where}: the file ${file} is missing`);
  };
  for (const title of titles) if (!coverFor(site.COVERS, title)) notes.push(`${title} has no poster`);
  for (const [title, file] of Object.entries(site.COVERS)) {
    needsFile(file, title);
    const isUsed = titles.has(title) || [...titles].some((t) => withoutSeason(t) === title);
    if (!isUsed) notes.push(`There is a poster for ${title}, but it is not in Media consumed`);
  }
  for (const title of recommendedList(files))
    if (!titles.has(title) && ![...titles].some((t) => withoutSeason(t) === title))
      notes.push(`${title} is recommended, but it is not in Media consumed`);
  for (const work of site.ART) {
    needsFile(work.file, work.title || 'Art');
    if (!work.alt) notes.push(`${work.title} has no description for people who can't see it`);
  }
  for (const project of site.PROJECTS) {
    if (project.art) needsFile(project.art, project.title);
    if (project.poster) for (const size of ['small', 'large']) needsFile(project.poster[size], project.title);
  }
  const ids = [...site.PROJECTS, ...site.THOUGHTS].map((page) => page.id);
  for (const id of new Set(ids.filter((id, i) => ids.indexOf(id) !== i)))
    problems.push(`Two pages use the address /${id}`);
  for (const { id } of site.THOUGHTS)
    if (!/^[a-z0-9-]+$/.test(id) || PAGE_NAMES.includes(id))
      problems.push(`A thought can't use the address /${id}`);
  for (const file of paths)
    if (/^(covers|art)\//.test(file) && !used.has(file)) notes.push(`${file} is not used anywhere`);

  const days = Math.floor((today - Date.parse(site.NOW.date)) / 86400000);
  if (Number.isNaN(days)) notes.push(`Now: "${site.NOW.date}" is not a date`);
  else if (days > 45) notes.push(`Now was last updated ${days} days ago`);
  const through = Date.parse(site.MEDIA_THROUGH);
  if (Number.isNaN(through)) notes.push(`Media consumed: "${site.MEDIA_THROUGH}" is not a date`);
  else if (months.some((m) => monthTime(m.name) > through))
    notes.push(`Media consumed says it runs through ${site.MEDIA_THROUGH}, but a later month is listed`);
  if (!site.GUESTBOOK.projectId || !site.GUESTBOOK.apiKey)
    notes.push('The Guestbook and visit counts are not connected to Firebase yet');
  return { problems, notes };
};
