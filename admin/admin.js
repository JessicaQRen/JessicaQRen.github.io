// The admin page. Each section below draws one tab; saving goes through save(), which writes to GitHub.
import * as site from './site-file.js';
import * as github from './github.js';
import * as tracker from './tracker.js';

const page = document.querySelector('#page');
const tabs = document.querySelector('#tabs');
const status = document.querySelector('#status');

// ---------- Small tools ----------

const el = (tag, properties = {}, ...children) => {
  const made = document.createElement(tag);
  for (const [key, value] of Object.entries(properties)) {
    if (key.startsWith('on')) made.addEventListener(key.slice(2), value);
    else if (key in made) made[key] = value;
    else made.setAttribute(key, value);
  }
  made.append(
    ...children.flat(Infinity).filter((child) => child !== null && child !== undefined && child !== false),
  );
  return made;
};
const field = (label, input, { hint, kind = '' } = {}) =>
  el('label', { className: kind }, label, hint && el('small', {}, hint), input);
const checkbox = (label, checked) => {
  const input = el('input', { type: 'checkbox', checked });
  return { input, label: el('label', { className: 'check' }, input, label) };
};
const options = (values, value) => {
  const list = el(
    'select',
    {},
    values.map(([v, words]) => el('option', { value: v }, words)),
  );
  list.value = value;
  return list;
};
const button = (words, onclick, className = 'second small') =>
  el('button', { type: 'button', className, onclick }, words);
// Asks once more before it does anything
const dangerButton = (words, sure, action) => {
  const made = button(
    words,
    () => {
      if (made.classList.contains('sure')) return action();
      made.classList.add('sure');
      made.textContent = sure;
      setTimeout(() => {
        made.classList.remove('sure');
        made.textContent = words;
      }, 6000);
    },
    'danger small',
  );
  return made;
};

const NEW_YORK = { timeZone: 'America/New_York' };
const longDate = (date = new Date()) =>
  date.toLocaleDateString('en-US', { ...NEW_YORK, year: 'numeric', month: 'long', day: 'numeric' });
const monthNow = () =>
  new Date().toLocaleDateString('en-US', { ...NEW_YORK, year: 'numeric', month: 'long' });
const clock = (date = new Date()) =>
  date.toLocaleTimeString('en-GB', { ...NEW_YORK, hour: '2-digit', minute: '2-digit' });
const moment = (when) => `${longDate(new Date(when))}, ${clock(new Date(when))}`;
const slug = (text) =>
  text
    .normalize('NFKD')
    .replace(/[\u0300-\u036f'’]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60) || 'untitled';

const say = (words, isBad = false) => {
  status.hidden = !words;
  status.classList.toggle('bad', isBad);
  status.textContent = words;
};

// ---------- State and saving ----------

const FILES = [...site.CONTENT_FILES, 'updates.json'];
let files = {}; // The text of each file above
let values = {}; // What the content files say
const fresh = new Map(); // Pictures added in this visit, shown before they are published
const load = (latest) => {
  files = latest;
  values = site.readAll(files);
};
const pictureUrl = (file) => fresh.get(file) || `../${file.split('/').map(encodeURIComponent).join('/')}`;

let isBusy = false;
let isChanged = false;
let saveCount = 0;
page.addEventListener('input', (event) => {
  if (event.target.closest('form')) isChanged = true;
});
addEventListener('beforeunload', (event) => {
  if (isChanged || isBusy) event.preventDefault();
});

const clearLater = (mine) => setTimeout(() => mine === saveCount && say(''), 8000);
// Waits until the published site matches what was saved
const watchPublishing = async (path) => {
  const mine = ++saveCount;
  const text = files[path];
  for (let i = 0; i < 60; i++) {
    await new Promise((resolve) => setTimeout(resolve, 5000));
    if (mine !== saveCount) return;
    try {
      const reply = await fetch(`../${path}?${Date.now()}`, { cache: 'no-store' });
      if (reply.ok && (await reply.text()) === text) {
        say(`Live at ${clock()}.`);
        return clearLater(mine);
      }
    } catch {}
  }
  if (mine === saveCount)
    say('Saved, but not live after five minutes. Look at Updates for the reason.', true);
};

// Runs a save, and says how it went. change gets the latest files and gives back the new ones.
// Returns true if it worked.
const save = async (message, change, pictures = []) => {
  if (isBusy) return false;
  isBusy = true;
  saveCount++;
  say('Saving.');
  for (const made of page.querySelectorAll('button')) made.disabled = true;
  try {
    const saved = await github.save(
      message,
      FILES,
      (latest) => {
        const next = change(latest);
        site.readAll(next); // Nothing is saved if it would break the site
        return next;
      },
      pictures,
    );
    isChanged = false;
    if (!saved) {
      say('Nothing to save: that matches the site already.');
      return true;
    }
    load(saved.files);
    const [path] = saved.changed.filter((changed) => changed !== 'updates.json');
    say(`Saved at ${clock()}.${path ? ' It should be live in a minute or two.' : ''}`);
    if (path) watchPublishing(path);
    else clearLater(saveCount);
    return true;
  } catch (error) {
    say(`Not saved. ${error.message}`, true);
    return false;
  } finally {
    isBusy = false;
    for (const made of page.querySelectorAll('button')) made.disabled = false;
  }
};

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
// Replaces one part of the content folder, unless it changed somewhere else after this page read it
const savePart = (name, value, message, pictures) => {
  const opened = values[name];
  return save(
    message,
    (latest) => {
      if (!same(site.read(latest, name), opened))
        throw new Error('This part changed somewhere else. Copy your words, then reload the page.');
      return site.replace(latest, name, value);
    },
    pictures,
  );
};
const form = (properties, onsave, ...children) =>
  el(
    'form',
    {
      ...properties,
      onsubmit: (event) => {
        event.preventDefault();
        onsave();
      },
    },
    children,
  );
const redraw = () => show(location.hash.slice(1));

// ---------- Pictures ----------

// "cover" keeps the picture at least as large as the box, and "inside" keeps it within the box.
// Redrawing a picture shrinks it and drops what the camera saved with it, such as where it was taken
const shrink = async (file, { fit, width, height, quality }) => {
  const url = URL.createObjectURL(file);
  try {
    const picture = new Image();
    picture.src = url;
    await picture.decode().catch(() => {
      throw new Error('That picture couldn’t be opened. Try a JPEG or PNG.');
    });
    const pick = fit === 'cover' ? Math.max : Math.min;
    const scale = Math.min(1, pick(width / picture.naturalWidth, height / picture.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(picture.naturalWidth * scale);
    canvas.height = Math.round(picture.naturalHeight * scale);
    const pen = canvas.getContext('2d');
    pen.fillStyle = '#fff';
    pen.fillRect(0, 0, canvas.width, canvas.height);
    pen.imageSmoothingQuality = 'high';
    pen.drawImage(picture, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', quality);
  } finally {
    URL.revokeObjectURL(url);
  }
};
// A picture for a save: { path, base64 }. It gets a name that no other file has.
const POSTER = { fit: 'cover', width: 360, height: 540, quality: 0.86 };
const ARTWORK = { fit: 'inside', width: 1920, height: 1920, quality: 0.88 };
const preparePicture = async (file, folder, name, size) => {
  const data = await shrink(file, size);
  const files = await github.listFiles();
  let path = `${folder}/${slug(name)}.jpg`;
  for (let n = 2; files.has(path); n++) path = `${folder}/${slug(name)}-${n}.jpg`;
  fresh.set(path, data);
  return { path, base64: data.slice(data.indexOf(',') + 1) };
};
const pictureInput = () => el('input', { type: 'file', accept: 'image/*' });
const tryTo = async (action) => {
  try {
    return await action();
  } catch (error) {
    say(error.message, true);
    return null;
  }
};

// ---------- Now ----------

const showNow = () => {
  const opened = values.NOW;
  const date = el('input', { value: opened.date, required: true });
  const list = el('div', { className: 'item' });
  const draw = (sections) => {
    list.replaceChildren(
      ...sections.map((section, i) => {
        const heading = el('input', {
          value: section.heading,
          className: 'heading',
          'aria-label': 'Heading',
          placeholder: 'Heading',
          oninput: () => (section.heading = heading.value),
        });
        const body = el('textarea', {
          value: section.body,
          'aria-label': `Text under ${section.heading || 'this heading'}`,
          oninput: () => (section.body = body.value),
        });
        const move = (step) => {
          isChanged = true;
          sections.splice(i + step, 0, sections.splice(i, 1)[0]);
          draw(sections);
        };
        return el(
          'fieldset',
          {},
          el(
            'div',
            { className: 'row' },
            heading,
            button('Up', () => i && move(-1)),
            button('Down', () => i < sections.length - 1 && move(1)),
            dangerButton('Remove', `Remove ${section.heading}?`, () => {
              isChanged = true;
              sections.splice(i, 1);
              draw(sections);
            }),
          ),
          section.heading === 'Listening' &&
            el(
              'small',
              { className: 'quiet' },
              'The daily update rewrites the songs here when Spotify is on. The podcast stays as it is.',
            ),
          body,
        );
      }),
    );
  };
  const sections = site.nowSections(opened.text);
  draw(sections);
  const saveNow = () => {
    const names = sections.map((s) => s.heading.trim());
    if (names.some((name) => !name) || new Set(names).size < names.length)
      return say('Give every heading a different name.', true);
    // The date moves to today by itself when the words change
    const isEdited = site.nowText(sections) !== opened.text;
    const day = date.value.trim() === opened.date && isEdited ? longDate() : date.value.trim();
    const mine = { ...opened, date: day, text: site.nowText(sections) };
    return save('Now', (latest) =>
      site.replace(latest, 'NOW', site.mergeNow(opened, mine, site.read(latest, 'NOW'))),
    ).then((isSaved) => isSaved && redraw());
  };
  return [
    el('h1', {}, 'Now'),
    el(
      'p',
      { className: 'quiet' },
      'One paragraph per line. Start a line with “- ” for a bullet. A heading with no text is hidden.',
    ),
    form(
      {},
      saveNow,
      el(
        'div',
        { className: 'row bar' },
        field('Date', date, { hint: 'Becomes today when you change the words.', kind: 'wide' }),
        button(
          'Add a heading',
          () => {
            sections.push({ heading: '', body: '' });
            draw(sections);
            list.lastElementChild.querySelector('input').focus();
          },
          'second',
        ),
        el('button', {}, 'Save'),
      ),
      list,
    ),
  ];
};

// ---------- Media consumed ----------

const NOTES = [
  ['', 'None'],
  ['again', 'Reconsumed'],
  ['unfinished', 'Unfinished'],
];
const kindOptions = (value) =>
  options(
    site.KINDS.map((kind) => [kind, kind]),
    value,
  );

const showMedia = () => {
  const months = site.mediaMonths(values.MEDIA);
  const recommended = site.recommendedList(files);

  // The fields for one title, used both to add and to change
  const titleFields = (item) => {
    const fields = {
      title: el('input', { value: item.title, required: true }),
      kind: kindOptions(item.kind),
      note: options(NOTES, item.note),
      box: checkbox('Recommended', item.title !== '' && site.isRecommended(recommended, item.title)),
      poster: pictureInput(),
    };
    fields.rows = [
      el(
        'div',
        { className: 'row' },
        field('Title', fields.title, { kind: 'wide' }),
        field('Kind', fields.kind),
        field('Note', fields.note),
      ),
      el('div', { className: 'row' }, field('Poster', fields.poster, { kind: 'wide' }), fields.box.label),
    ];
    return fields;
  };
  // Applies the fields: the title first, then its red box and poster
  const saveTitle = async (fields, message, changeList) => {
    const title = site.cleanTitle(fields.title.value);
    const item = { title, kind: fields.kind.value, note: fields.note.value };
    const [file] = fields.poster.files;
    const picture = file && (await tryTo(() => preparePicture(file, 'covers', title, POSTER)));
    if (file && !picture) return;
    const isSaved = await save(
      message(title),
      (latest) => {
        let changed = changeList(latest, item);
        changed = site.setRecommended(changed, title, fields.box.input.checked);
        return picture ? site.setCover(changed, title, picture.path) : changed;
      },
      picture ? [picture] : [],
    );
    if (isSaved) redraw();
  };

  const adding = titleFields({ title: '', kind: 'Films', note: '' });
  const monthNames = [...new Set([monthNow(), ...months.map((m) => m.name)])].sort(
    (a, b) => Date.parse(`1 ${b}`) - Date.parse(`1 ${a}`),
  );
  const addMonth = options(
    monthNames.map((name) => [name, name]),
    monthNow(),
  );
  const through = el('input', { value: values.MEDIA_THROUGH });

  const row = (month, item) => {
    const cover = site.coverFor(values.COVERS, item.title);
    const place = el('li');
    const closed = () =>
      place.replaceChildren(
        el(
          'div',
          { className: 'line' },
          cover
            ? el('img', { src: pictureUrl(cover), alt: '', loading: 'lazy' })
            : el('div', { className: 'none', title: 'No poster' }),
          el(
            'div',
            { className: 'words' },
            el('b', { className: site.isRecommended(recommended, item.title) ? 'red' : '' }, item.title),
            el(
              'span',
              {},
              [item.kind, item.note && NOTES.find(([v]) => v === item.note)[1], !cover && 'No poster']
                .filter(Boolean)
                .join(', '),
            ),
          ),
          button('Edit', open),
        ),
      );
    const open = () => {
      const fields = titleFields(item);
      const move = (step) => async () => {
        if (
          await save(`Media consumed: move ${item.title}`, (latest) =>
            site.moveTitle(latest, month.name, item, step),
          )
        )
          redraw();
      };
      place.replaceChildren(
        form(
          { className: 'item' },
          () =>
            saveTitle(
              fields,
              (title) => `Media consumed: ${title}`,
              (latest, changed) => site.changeTitle(latest, month.name, item, changed),
            ),
          fields.rows,
          el(
            'div',
            { className: 'row' },
            el('button', { className: 'small' }, 'Save'),
            button('Cancel', () => {
              isChanged = false;
              closed();
            }),
            button('Up', move(-1)),
            button('Down', move(1)),
            dangerButton('Remove', `Remove from ${month.name}?`, async () => {
              if (
                await save(`Media consumed: remove ${item.title}`, (latest) =>
                  site.removeTitle(latest, month.name, item),
                )
              )
                redraw();
            }),
          ),
        ),
      );
      fields.title.focus();
    };
    closed();
    return place;
  };

  return [
    el('h1', {}, 'Media consumed'),
    form(
      { className: 'box' },
      () =>
        saveTitle(
          adding,
          (title) => `Media consumed: add ${title}`,
          (latest, item) => site.addTitle(latest, addMonth.value, item),
        ),
      field('Month', addMonth),
      adding.rows,
      el('div', { className: 'row' }, el('button', {}, 'Add')),
    ),
    el('p', { className: 'quiet' }, 'Give each season of a show its own title, such as Shameless S2.'),
    ...trackerForm(),
    form(
      { className: 'row' },
      async () => {
        const day = through.value.trim();
        if (!/^[A-Z][a-z]+ \d{1,2}, \d{4}$/.test(day) || Number.isNaN(Date.parse(day)))
          return say('Write the date like December 28, 2026.', true);
        if (
          await save('Media consumed: last day covered', (latest) =>
            site.replace(latest, 'MEDIA_THROUGH', day),
          )
        )
          redraw();
      },
      field('Last day covered', through, { hint: 'In the sentence at the top of the page' }),
      el('button', { className: 'second' }, 'Save'),
    ),
    ...months.flatMap((month) => [
      el('h2', {}, month.name),
      el(
        'ul',
        { className: 'list' },
        month.items.map((item) => row(month, item)),
      ),
    ]),
  ];
};

// ---------- Media consumed, from the tracker ----------
// Rows copied in Excel, Numbers or Google Sheets and pasted here. Only what is ticked gets saved.

// Copied cells also come as a web page, which is the only place that keeps their colors
const DARK_GRAY = [128, 192]; // B7B7B7 is the gray that means "recommended" in the 2026 tracker
const isDarkGray = (color) => {
  const hex = color?.match(/#([\da-f]{6})\b/i)?.[1];
  const parts = hex
    ? [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16))
    : color
        ?.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/)
        ?.slice(1)
        .map(Number);
  if (!parts) return false;
  const [low, high] = [Math.min(...parts), Math.max(...parts)];
  return high - low < 8 && low >= DARK_GRAY[0] && high <= DARK_GRAY[1];
};
const rowsFromPage = (html) => {
  const copied = new DOMParser().parseFromString(html, 'text/html');
  const background = /background(?:-color)?:\s*([^;}]+)/i;
  // Excel gives each look a class, and Google Sheets writes it on the cell
  const looks = new Map(
    [...copied.querySelectorAll('style')]
      .flatMap((style) => [...style.textContent.matchAll(/\.(\w+)\s*\{([^}]*)\}/g)])
      .map(([, name, rules]) => [name, rules.match(background)?.[1]]),
  );
  const table = copied.querySelector('table');
  if (!table) return null;
  return [...table.rows].map((row) =>
    [...row.cells].flatMap((cell) => {
      for (const line of cell.querySelectorAll('br')) line.replaceWith('\n');
      const color =
        cell.getAttribute('style')?.match(background)?.[1] ||
        cell.getAttribute('bgcolor') ||
        looks.get(cell.className);
      const read = { words: cell.textContent.trim(), isGray: isDarkGray(color) };
      return [read, ...Array(cell.colSpan - 1).fill({ words: '', isGray: false })];
    }),
  );
};

const trackerForm = () => {
  const box = el('textarea', {
    placeholder: 'Copy the rows in your tracker, headings included, and paste them here.',
    'aria-label': 'Rows from the tracker',
    rows: 3,
  });
  const found = el('div');
  const read = (rows) =>
    tryTo(async () => {
      const { entries, skipped, through } = tracker.readTracker(rows, files);
      const { seen } = JSON.parse(files['updates.json']).tracker;
      const changes = tracker.compare(files, entries, seen);
      const lines = changes.map((change) => {
        const title = el('input', {
          value: change.title,
          'aria-label': 'Title',
          disabled: Boolean(change.old),
        });
        const pick = checkbox('', true);
        pick.input.setAttribute('aria-label', `Add ${change.title}`);
        const words = [
          change.month,
          change.kind,
          change.note && NOTES.find(([note]) => note === change.note)[1],
          change.isRecommended && 'Recommended',
          change.old && 'Already listed, with a different note or no red box',
        ];
        return {
          change,
          title,
          pick,
          row: el(
            'li',
            { className: 'line' },
            pick.label,
            el('div', { className: 'words' }, title, el('span', {}, words.filter(Boolean).join(', '))),
          ),
        };
      });
      found.replaceChildren(
        ...skipped.map((words) => el('p', { className: 'bad' }, words)),
        lines.length
          ? form(
              {},
              async () => {
                const picked = lines
                  .filter(({ pick }) => pick.input.checked)
                  .map(({ change, title }) => ({ ...change, title: title.value.trim() }));
                const isSaved = await save('Media consumed: from the tracker', (latest) => {
                  const settings = JSON.parse(latest['updates.json']);
                  settings.tracker.seen = [
                    ...new Set([...settings.tracker.seen, ...picked.map((change) => change.key)]),
                  ];
                  return {
                    ...tracker.moveThrough(tracker.apply(latest, picked), through),
                    'updates.json': JSON.stringify(settings, null, 2) + '\n',
                  };
                });
                if (isSaved) redraw();
              },
              el('p', {}, 'Correct any title before you add it. Untick what you don’t want.'),
              el(
                'ul',
                { className: 'list' },
                lines.map(({ row }) => row),
              ),
              el('div', { className: 'row' }, el('button', {}, 'Add these')),
            )
          : el('p', {}, entries.length ? 'Everything there is on the site already.' : 'No titles found.'),
      );
    });
  box.addEventListener('paste', (event) => {
    event.preventDefault();
    const words = event.clipboardData.getData('text/plain');
    const page = event.clipboardData.getData('text/html');
    box.value = words;
    read((page && rowsFromPage(page)) || tracker.splitRows(words));
  });
  box.addEventListener('change', () => box.value.trim() && read(tracker.splitRows(box.value)));
  return [
    el('h2', {}, 'Add from the tracker'),
    el(
      'p',
      { className: 'quiet' },
      'Only months, kinds, titles, marks (#, *, !) and dark gray cells are read. Nothing is saved until you choose “Add these”.',
    ),
    box,
    found,
  ];
};

// ---------- Guestbook ----------
// Entries are kept in Firebase. Reading is open to anyone; hiding and deleting need Jessica's sign-in.
// Hiding moves an entry from the collection "guestbook" to "hidden", which only she can read (firestore.rules).

const MOST_RECORDS = 5000;
const IMAGE_PATTERN = /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/;
const firebase = {
  token: '',
  async post(url, body, token) {
    const reply = await fetch(`${url}?key=${values.GUESTBOOK.apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
      body: JSON.stringify(body),
    });
    const answer = await reply.json();
    if (!reply.ok)
      throw new Error(`Firebase answered ${reply.status}: ${(answer.error || answer[0]?.error)?.message}`);
    return answer;
  },
  root: () => `projects/${values.GUESTBOOK.projectId}/databases/(default)/documents`,
  async signIn(email, password) {
    const answer = await this.post('https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword', {
      email,
      password,
      returnSecureToken: true,
    });
    this.token = answer.idToken;
    await github.saveSecrets({ firebase: answer.refreshToken });
  },
  async resume() {
    if (this.token || !github.secrets.firebase) return;
    const answer = await this.post('https://securetoken.googleapis.com/v1/token', {
      grant_type: 'refresh_token',
      refresh_token: github.secrets.firebase,
    });
    this.token = answer.id_token;
  },
  // Newest first. collection is "guestbook" or "hidden".
  async entries(collection, limit, after) {
    const query = {
      from: [{ collectionId: collection }],
      orderBy: [{ field: { fieldPath: 'at' }, direction: 'DESCENDING' }],
      limit,
    };
    if (after) query.startAt = { values: [{ timestampValue: after }], before: false };
    const rows = await this.post(
      `https://firestore.googleapis.com/v1/${this.root()}:runQuery`,
      { structuredQuery: query },
      collection === 'hidden' ? this.token : '',
    );
    return rows
      .filter((row) => row.document)
      .map(({ document: { name, fields } }) => ({
        path: name,
        fields,
        name: fields.name.stringValue,
        text: fields.text.stringValue,
        image: fields.image.stringValue,
        at: fields.at.timestampValue,
      }));
  },
  // Visits since a date, newest first
  async visits(since) {
    const query = {
      from: [{ collectionId: 'visits' }],
      where: {
        fieldFilter: {
          field: { fieldPath: 'at' },
          op: 'GREATER_THAN_OR_EQUAL',
          value: { timestampValue: since },
        },
      },
      orderBy: [{ field: { fieldPath: 'at' }, direction: 'DESCENDING' }],
      limit: MOST_RECORDS,
    };
    const rows = await this.post(
      `https://firestore.googleapis.com/v1/${this.root()}:runQuery`,
      { structuredQuery: query },
      this.token,
    );
    return rows
      .filter((row) => row.document)
      .map(({ document: { fields } }) =>
        Object.fromEntries(
          Object.entries(fields).map(([key, value]) => [
            key,
            'integerValue' in value
              ? Number(value.integerValue)
              : (value.stringValue ?? value.timestampValue),
          ]),
        ),
      );
  },
  // Moves an entry to the other collection, unchanged. Both steps happen together or not at all.
  async move(entry, collection) {
    const path = `${this.root()}/${collection}/${entry.path.split('/').pop()}`;
    const reply = await fetch(`https://firestore.googleapis.com/v1/${this.root()}:commit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${this.token}` },
      body: JSON.stringify({
        writes: [
          { update: { name: path, fields: entry.fields }, currentDocument: { exists: false } },
          { delete: entry.path, currentDocument: { exists: true } },
        ],
      }),
    });
    this.explain(reply);
    return { ...entry, path };
  },
  async remove(path) {
    const reply = await fetch(`https://firestore.googleapis.com/v1/${path}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${this.token}` },
    });
    this.explain(reply);
  },
  explain(reply) {
    if (reply.status === 401) this.token = '';
    if (!reply.ok)
      throw new Error(
        reply.status === 403
          ? 'Firebase refused. Check that its rules match firestore.rules, with your user ID.'
          : `Firebase answered ${reply.status}. Reload the page and try again.`,
      );
  },
};

const firebaseForm = (words) => {
  const email = el('input', { type: 'email', required: true, autocomplete: 'username' });
  const password = el('input', { type: 'password', required: true, autocomplete: 'current-password' });
  return form(
    { className: 'box' },
    () =>
      tryTo(async () => {
        await firebase.signIn(email.value.trim(), password.value);
        isChanged = false;
        redraw();
      }),
    el('p', {}, words),
    el('div', { className: 'row' }, field('Email', email), field('Password', password)),
    el('div', { className: 'row' }, el('button', {}, 'Sign in')),
  );
};

const showGuestbook = () => {
  const { projectId, apiKey } = values.GUESTBOOK;
  const title = el('h1', {}, 'Guestbook');
  const project = el('input', { value: projectId, required: true, autocomplete: 'off' });
  const key = el('input', { value: apiKey, required: true, autocomplete: 'off' });
  const connection = form(
    { className: 'item' },
    async () => {
      const value = { ...values.GUESTBOOK, projectId: project.value.trim(), apiKey: key.value.trim() };
      if (await savePart('GUESTBOOK', value, 'Guestbook: connect Firebase')) redraw();
    },
    el('div', { className: 'row' }, field('Project ID', project), field('Web API key', key)),
    el('div', { className: 'row' }, el('button', {}, 'Save')),
  );
  if (!projectId || !apiKey)
    return [
      title,
      el(
        'p',
        {},
        'Not connected yet. admin/README.md has the steps for Firebase, which stores the entries. Then paste its two values here. Both are meant to be public.',
      ),
      connection,
    ];

  const list = el('ul', { className: 'list' });
  const note = el('p', { className: 'quiet' }, 'Loading entries.');
  const signIn = el('div');
  let last;
  const more = button('Older entries', () => loadEntries());
  more.hidden = true;
  const hiddenList = el('ul', { className: 'list' });
  const hidden = el(
    'section',
    { hidden: true },
    el('h2', {}, 'Hidden'),
    el('p', { className: 'quiet' }, 'Only you can see these. Each keeps its date and its place.'),
    hiddenList,
    el('h2', {}, 'On the site'),
  );
  // Adds a row where its date puts it
  const putBack = (place, row) =>
    place.insertBefore(
      row,
      [...place.children].find((other) => Date.parse(other.dataset.at) < Date.parse(row.dataset.at)) || null,
    );
  const showCounts = () => {
    hidden.hidden = !hiddenList.children.length;
    note.textContent = list.children.length ? '' : 'No entries yet.';
  };
  const entryRow = (entry, isHidden = false) => {
    const move = () =>
      tryTo(async () => {
        const moved = await firebase.move(entry, isHidden ? 'guestbook' : 'hidden');
        item.remove();
        // An entry older than the ones loaded so far comes with "Older entries"
        if (!isHidden) putBack(hiddenList, entryRow(moved, true));
        else if (more.hidden || Date.parse(entry.at) > Date.parse(last)) putBack(list, entryRow(moved));
        showCounts();
        say(
          isHidden
            ? `The entry from ${entry.name} is on the site again.`
            : `Hid the entry from ${entry.name}. It leaves pages that are already open when they reload.`,
        );
      });
    const item = el(
      'li',
      { className: 'entry' },
      el(
        'div',
        { className: 'line' },
        el('div', { className: 'words' }, el('b', {}, entry.name), el('span', {}, moment(entry.at))),
        firebase.token && button(isHidden ? 'Show again' : 'Hide', move),
        firebase.token &&
          dangerButton('Delete', 'Delete for good?', () =>
            tryTo(async () => {
              await firebase.remove(entry.path);
              item.remove();
              showCounts();
              say(`Deleted the entry from ${entry.name}.`);
            }),
          ),
      ),
      entry.text && el('p', {}, entry.text),
      IMAGE_PATTERN.test(entry.image) && el('img', { src: entry.image, alt: `Image from ${entry.name}` }),
    );
    item.dataset.at = entry.at;
    return item;
  };
  const loadEntries = async () => {
    try {
      const entries = await firebase.entries('guestbook', 13, last);
      list.append(...entries.slice(0, 12).map((entry) => entryRow(entry)));
      last = entries[Math.min(entries.length, 12) - 1]?.at;
      more.hidden = entries.length < 13;
      showCounts();
    } catch (error) {
      note.textContent = `The entries didn’t load. ${error.message}`;
    }
  };
  const loadHidden = async () => {
    try {
      const entries = await firebase.entries('hidden', 200);
      hiddenList.append(...entries.map((entry) => entryRow(entry, true)));
      showCounts();
    } catch (error) {
      const reason = error.message.includes('403')
        ? 'Hiding doesn’t work yet: copy the part about hidden entries from firestore.rules into the rules in Firebase.'
        : `The hidden entries didn’t load. ${error.message}`;
      signIn.replaceChildren(el('p', { className: 'bad' }, reason));
    }
  };
  const start = async () => {
    await firebase.resume().catch(() => {});
    if (!firebase.token) {
      signIn.replaceChildren(
        firebaseForm('Sign in with the user you made in Firebase to hide or delete entries.'),
      );
    }
    await loadEntries();
    if (firebase.token) await loadHidden();
  };
  start();
  return [title, signIn, hidden, note, list, more, el('h2', {}, 'Connection'), connection];
};

// ---------- Visitors ----------
// code/visits.js on the site sends a record when a page is opened or left, or an outside link is chosen.
// One visit is one load of the site: a reload, or coming back later, starts another.

// The names the site shows for each address. The parts are those of the hour project.
const SITE_PAGES = {
  home: 'Front page',
  now: 'Now',
  research: 'Research',
  projects: 'Projects',
  personal: 'Personal',
  guestbook: 'Guestbook',
  thoughts: 'Thoughts',
  art: 'Art',
  media: 'Media Consumed',
  ppp: 'PPP (Password Protected Puzzles)',
};
const HOUR_PARTS = {
  'the-log': 'The log',
  'story-year': 'The year',
  activities: 'Week by week',
  'average-day': 'High school to college',
  sleep: 'Sleep',
  relationships: 'Connections',
  dictionary: 'Words',
  'a-year-ago': 'A year ago',
};
const pageTitle = (id) => {
  const listed = [...values.PROJECTS, ...values.THOUGHTS].find((item) => item.id === id);
  if (listed) return listed.title.split(': ')[0]; // DreamAI2, without its subtitle
  if (Object.hasOwn(HOUR_PARTS, id)) return `${pageTitle('hours')}: ${HOUR_PARTS[id]}`;
  return Object.hasOwn(SITE_PAGES, id) ? SITE_PAGES[id] : `/${id} (no such page now)`;
};
// Mostly Movies scrolls inside a frame, and Now covers another page, so how far down people got isn't known there
const hasDepth = (id) => !['mostly-movies', 'now'].includes(id);

const duration = (seconds) => {
  const whole = Math.round(seconds);
  if (whole < 60) return `${whole} s`;
  if (whole < 3600) return `${Math.floor(whole / 60)} min ${whole % 60} s`;
  return `${Math.floor(whole / 3600)} h ${Math.floor((whole % 3600) / 60)} min`;
};
const middle = (numbers) => {
  const sorted = [...numbers].sort((a, b) => a - b);
  const half = sorted.length >> 1;
  return sorted.length % 2 ? sorted[half] : (sorted[half - 1] + sorted[half]) / 2;
};
const countBy = (items, key) => {
  const counts = new Map();
  for (const item of items) if (item[key]) counts.set(item[key], (counts.get(item[key]) || 0) + 1);
  return counts;
};
const languageName = (code) => {
  try {
    return new Intl.DisplayNames(['en'], { type: 'language', languageDisplay: 'standard' }).of(code);
  } catch {
    return code;
  }
};
const zoneName = (zone) => zone.replaceAll('_', ' ');

// Puts the records of each visit together, oldest visit first. The time on a page is the sum of its "leave"
// records. Records sent at the same moment can arrive in either order, so every "open" is read first.
const gatherVisits = (records) => {
  const visits = new Map();
  const ordered = records.map((record) => ({ ...record, at: Date.parse(record.at) }));
  ordered.sort((a, b) => a.at - b.at);
  const openPage = (visit, { page, at }) => {
    const view = { id: page, name: pageTitle(page), at, seconds: 0, depth: 0, clicks: [] };
    visit.pages.push(view);
    return view;
  };
  for (const record of ordered) {
    if (!visits.has(record.visit))
      visits.set(record.visit, {
        ...record,
        language: languageName(record.language),
        zone: zoneName(record.zone),
        browser: record.browser === 'Other' ? 'Unknown browser' : record.browser,
        system: record.system === 'Other' ? 'Unknown system' : record.system,
        pages: [],
        seconds: 0,
      });
    if (record.kind === 'open') openPage(visits.get(record.visit), record);
  }
  for (const record of ordered) {
    if (record.kind === 'open') continue;
    const visit = visits.get(record.visit);
    const sameId = visit.pages.filter((view) => view.id === record.page);
    // No page is found if it was opened before the time shown, or if its "open" was lost
    const view = sameId.findLast((other) => other.at <= record.at) || sameId[0] || openPage(visit, record);
    if (record.kind === 'click') view.clicks.push(record.to);
    if (record.kind === 'leave') {
      visit.seconds += record.seconds;
      view.seconds += record.seconds;
      view.depth = Math.max(view.depth, record.depth);
    }
  }
  for (const visit of visits.values()) visit.pages.sort((a, b) => a.at - b.at);
  return [...visits.values()];
};

// Bars for one question: how many visits gave each answer. extra adds words after the number.
const MOST_BARS = 31;
const bars = (heading, counts, { extra, none = 'None yet.' } = {}) => {
  const rows = [...counts].sort((a, b) => b[1] - a[1]);
  const most = Math.max(...rows.map(([, count]) => count));
  return el(
    'section',
    {},
    el('h2', {}, heading),
    rows.length
      ? el(
          'ul',
          { className: 'bars' },
          rows.slice(0, MOST_BARS).map(([name, count]) => {
            const bar = el('i');
            bar.style.width = `${(count / most) * 100}%`;
            return el(
              'li',
              {},
              el('span', {}, name),
              el('div', {}, bar),
              el('b', {}, String(count)),
              extra && el('small', {}, extra(name)),
            );
          }),
        )
      : el('p', { className: 'quiet' }, none),
    rows.length > MOST_BARS && el('p', { className: 'quiet' }, `And ${rows.length - MOST_BARS} more.`),
  );
};

// Columns for days or hours, in order, with the empty ones kept. Each is [short label, full label, visits].
const columns = (heading, items) => {
  const most = Math.max(1, ...items.map(([, , count]) => count));
  return el(
    'section',
    {},
    el('h2', {}, heading),
    el(
      'ol',
      { className: 'columns' },
      items.map(([label, name, count]) => {
        const column = el('i');
        column.style.height = `${(count / most) * 80}px`;
        const words = `${name}: ${count} ${count === 1 ? 'visit' : 'visits'}`;
        return el(
          'li',
          { title: words },
          el('b', {}, count ? String(count) : ''),
          column,
          el('span', {}, label),
        );
      }),
    ),
  );
};

// The latest days in New York, oldest first
const latestDays = (count) => {
  const today = Date.parse(`${new Date().toLocaleDateString('en-CA', NEW_YORK)}T12:00:00Z`);
  return Array.from({ length: count }, (_, i) => longDate(new Date(today - (count - 1 - i) * 86400000)));
};

const visitRow = (visit) => {
  const steps = visit.pages.flatMap((view, i) => {
    const details = [
      view.seconds && duration(view.seconds),
      view.seconds && hasDepth(view.id) && `${view.depth}% down`,
      ...view.clicks.map((to) => `opened ${to}`),
    ].filter(Boolean);
    return [i > 0 && ' → ', el('strong', {}, view.name), details.length > 0 && ` (${details.join(', ')})`];
  });
  // Their own clock, when it isn't New York's
  let localTime = '';
  try {
    const zone = visit.zone.replaceAll(' ', '_');
    const theirs = new Date(visit.at).toLocaleTimeString('en-GB', {
      timeZone: zone,
      hour: '2-digit',
      minute: '2-digit',
    });
    if (zone && theirs !== clock(new Date(visit.at))) localTime = ` (${theirs} there)`;
  } catch {}
  const about = [
    visit.device,
    visit.system,
    visit.browser,
    `${visit.screen} screen`,
    `${visit.window} window`,
    `${visit.theme.toLowerCase()} mode`,
    visit.language,
    visit.zone && visit.zone + localTime,
  ];
  return el(
    'li',
    { className: 'visit' },
    el(
      'div',
      { className: 'visit-top' },
      visit.from && el('b', { className: 'visit-link' }, visit.from),
      el('b', {}, moment(visit.at)),
      visit.seconds > 0 && el('span', {}, `${duration(visit.seconds)} in all`),
      visit.referrer && el('span', {}, `from ${visit.referrer}`),
    ),
    el('div', {}, steps),
    el('small', {}, about.filter(Boolean).join(', ')),
  );
};

const VISITS_AT_ONCE = 25;
const visitList = (visits) => {
  const waiting = [...visits].reverse();
  const list = el('ul', { className: 'list' });
  const more = button('', () => add());
  const add = () => {
    list.append(...waiting.splice(0, VISITS_AT_ONCE).map(visitRow));
    more.hidden = !waiting.length;
    more.textContent = `Older visits (${waiting.length})`;
  };
  add();
  return el(
    'section',
    {},
    el('h2', {}, 'Latest visits'),
    el(
      'p',
      { className: 'quiet' },
      'New York time. A reload or a later return is a new visit, so one person can be here more than once.',
    ),
    list,
    more,
  );
};

const visitReport = (records) => {
  const visits = gatherVisits(records);
  if (!visits.length) return [el('p', {}, 'No visits in this time.')];
  const views = visits.flatMap((visit) => visit.pages);
  const clicks = views.flatMap((view) => view.clicks.map((to) => ({ to })));
  const times = visits.map((visit) => visit.seconds).filter(Boolean);
  const dayOf = countBy(
    visits.map((visit) => ({ day: longDate(new Date(visit.at)) })),
    'day',
  );
  const hourOf = countBy(
    visits.map((visit) => ({ hour: clock(new Date(visit.at)).slice(0, 2) })),
    'hour',
  );
  const days = latestDays(Math.min(31, Number(visitDays) + 1));
  const typical = (name) => {
    const seen = views.filter((view) => view.name === name && view.seconds);
    if (!seen.length) return '';
    const time = duration(middle(seen.map((view) => view.seconds)));
    if (!hasDepth(seen[0].id)) return time;
    return `${time}, ${Math.round(middle(seen.map((view) => view.depth)))}% down`;
  };
  return [
    el(
      'p',
      { className: 'totals' },
      el('b', {}, String(visits.length)),
      visits.length === 1 ? ' visit, ' : ' visits, ',
      el('b', {}, String(views.length)),
      views.length === 1 ? ' page view' : ' page views',
      times.length > 0 && [', ', el('b', {}, duration(middle(times))), ' in a typical visit'],
    ),
    records.length === MOST_RECORDS
      ? el('p', { className: 'bad' }, `Only the latest ${MOST_RECORDS} records are shown.`)
      : '',
    bars('Pages', countBy(views, 'name'), { extra: typical }),
    el('p', { className: 'quiet' }, 'Beside each page: typical time on it, and how far down people got.'),
    bars('Your own links', countBy(visits, 'from'), {
      none: 'Add ?from=name to a link you send, before any #, to see when it is opened.',
    }),
    visitList(visits),
    columns(
      `Days, ${days[0].split(',')[0]} to ${days.at(-1).split(',')[0]}`,
      days.map((day) => [day.match(/\d+/)[0], day, dayOf.get(day) || 0]),
    ),
    columns(
      'Hours, New York time',
      Array.from({ length: 24 }, (_, h) => String(h).padStart(2, '0')).map((hour) => [
        hour,
        `${hour}:00`,
        hourOf.get(hour) || 0,
      ]),
    ),
    el(
      'div',
      { className: 'facts' },
      bars('Came from', countBy(visits, 'referrer'), { none: 'No other site has sent anyone yet.' }),
      bars('Outside links chosen', countBy(clicks, 'to')),
      bars('Time zones', countBy(visits, 'zone')),
      bars('Languages', countBy(visits, 'language')),
      bars('Devices', countBy(visits, 'device')),
      bars('Systems', countBy(visits, 'system')),
      bars('Browsers', countBy(visits, 'browser')),
      bars('Light or dark mode', countBy(visits, 'theme')),
      bars('Screen sizes', countBy(visits, 'screen')),
      bars('Window sizes', countBy(visits, 'window')),
    ),
  ];
};

let visitDays = '30';
const showVisitors = () => {
  const title = el('h1', {}, 'Visitors');
  if (!values.GUESTBOOK.projectId || !values.GUESTBOOK.apiKey)
    return [
      title,
      el('p', {}, 'Not connected yet. Visits start counting once Firebase is connected under Guestbook.'),
    ];
  const range = options(
    [
      ['1', 'Last 24 hours'],
      ['7', 'Last 7 days'],
      ['30', 'Last 30 days'],
      ['365', 'Last 365 days'],
    ],
    visitDays,
  );
  range.addEventListener('change', () => {
    visitDays = range.value;
    redraw();
  });
  const box = el('div', {}, el('p', { className: 'quiet' }, 'Loading.'));
  tryTo(async () => {
    await firebase.resume().catch(() => {});
    if (!firebase.token)
      return box.replaceChildren(firebaseForm('Sign in with the user you made in Firebase to see visits.'));
    const since = new Date(Date.now() - Number(visitDays) * 86400000).toISOString();
    try {
      box.replaceChildren(...visitReport(await firebase.visits(since)));
    } catch (error) {
      firebase.token = '';
      box.replaceChildren(
        el(
          'p',
          {},
          `Visits didn’t load. ${error.message}. If it says 403, check that your user ID is in the rules, and that the rules include visits.`,
        ),
      );
    }
  });
  return [
    title,
    el(
      'p',
      { className: 'quiet' },
      'Visits from this browser aren’t counted. Neither are people who ask sites not to track them.',
    ),
    el('div', { className: 'narrow' }, field('Show', range)),
    box,
  ];
};

// ---------- Art, Thoughts, Research, and Projects ----------
// All are lists of things with a few fields, so they share one editor. Research and Projects are one list in
// content/projects.js, so belongs says which of its items a tab shows.

const listEditor = ({ name, intro, fields, blank, line, picture, prepare, belongs = () => true }) => {
  const items = values[name];
  const saveList = async (list, message, pictures) => {
    if (await savePart(name, list, message, pictures)) redraw();
  };
  const editor = (item, i) => {
    const inputs = fields
      .filter((f) => !f.only || f.only(item))
      .map((f) => ({
        ...f,
        input: el(f.long ? 'textarea' : 'input', {
          value: f.get ? f.get(item) : (item[f.key] ?? ''),
          required: Boolean(f.required),
        }),
      }));
    const hidden = picture && checkbox('Hidden from the page', Boolean(item.hidden));
    const file = picture && pictureInput();
    if (file) file.required = i === undefined;
    const collect = () =>
      tryTo(async () => {
        const changed = structuredClone(item);
        for (const { key, input, long, set } of inputs) {
          const words = long ? input.value.replace(/\r/g, '').trim() : input.value.trim();
          if (set) set(changed, words);
          else if (words || key in item) changed[key] = words;
        }
        if (hidden) {
          if (hidden.input.checked) changed.hidden = true;
          else delete changed.hidden;
        }
        prepare?.(changed, i === undefined);
        const pictures = [];
        if (file?.files[0]) {
          pictures.push(await preparePicture(file.files[0], 'art', changed.title, ARTWORK));
          changed.file = pictures[0].path;
        }
        const list = [...items];
        if (i === undefined) list.unshift(changed);
        else list[i] = changed;
        await saveList(list, `${intro.title}: ${i === undefined ? 'add ' : ''}${changed.title}`, pictures);
      });
    return {
      collect,
      rows: [
        inputs.map((f) => field(f.label, f.input, { hint: f.hint })),
        file && field('Picture', file),
        hidden?.label,
      ],
    };
  };
  const row = (item, i) => {
    const place = el('li');
    const closed = () =>
      place.replaceChildren(
        el(
          'div',
          { className: 'line art' },
          picture && el('img', { src: pictureUrl(item.file), alt: '', loading: 'lazy' }),
          el('div', { className: 'words' }, el('b', {}, item.title), el('span', {}, line(item))),
          button('Edit', open),
        ),
      );
    const open = () => {
      const { collect, rows } = editor(item, i);
      const move = (step) => () => {
        let other = i + step;
        while (items[other] && !belongs(items[other])) other += step;
        if (!items[other]) return;
        const list = [...items];
        [list[i], list[other]] = [list[other], list[i]];
        saveList(list, `${intro.title}: move ${item.title}`);
      };
      place.replaceChildren(
        form(
          { className: 'item' },
          collect,
          rows,
          el(
            'div',
            { className: 'row' },
            el('button', { className: 'small' }, 'Save'),
            button('Cancel', () => {
              isChanged = false;
              closed();
            }),
            button('Up', move(-1)),
            button('Down', move(1)),
            dangerButton('Remove', `Remove ${item.title}?`, () =>
              saveList(
                items.filter((_, n) => n !== i),
                `${intro.title}: remove ${item.title}`,
              ),
            ),
          ),
        ),
      );
    };
    closed();
    return place;
  };
  const adding = el('div');
  return [
    el('h1', {}, intro.title),
    intro.words && el('p', { className: 'quiet' }, intro.words),
    blank &&
      button(
        'Add',
        () => {
          const { collect, rows } = editor(blank());
          adding.replaceChildren(
            form(
              { className: 'box' },
              collect,
              rows,
              el('div', { className: 'row' }, el('button', {}, 'Add')),
            ),
          );
          adding.querySelector('input, textarea').focus();
        },
        '',
      ),
    adding,
    el('h2', {}, `${items.filter(belongs).length} listed`),
    el(
      'ul',
      { className: 'list' },
      items.map((item, i) => belongs(item) && row(item, i)),
    ),
  ];
};

const showArt = () =>
  listEditor({
    name: 'ART',
    intro: { title: 'Art', words: 'In the order of the page. The first three share one block at the top.' },
    fields: [
      { key: 'title', label: 'Title', required: true },
      { key: 'medium', label: 'Medium' },
      { key: 'year', label: 'Year' },
      {
        key: 'alt',
        label: 'What it shows',
        hint: 'Read aloud to people who can’t see the picture',
        long: true,
        required: true,
      },
    ],
    blank: () => ({ file: '', title: '', medium: '', year: String(new Date().getFullYear()), alt: '' }),
    line: (work) => [work.medium, work.year, work.hidden && 'Hidden'].filter(Boolean).join(', '),
    picture: true,
  });

const TEXT_FIELD = {
  key: 'text',
  label: 'Text',
  hint: 'One paragraph per line. “- ” starts a bullet.',
  long: true,
};
const showThoughts = () =>
  listEditor({
    name: 'THOUGHTS',
    intro: {
      title: 'Thoughts',
      words:
        'Newest first. One paragraph per line. Start a line with “# ” for a heading or “- ” for a bullet. For a link, write [words](#hours) or [words](https://example.com).',
    },
    fields: [
      { key: 'title', label: 'Title', required: true },
      { key: 'date', label: 'Date' },
      { key: 'line', label: 'One sentence', hint: 'Shown in the list. Optional.' },
      {
        ...TEXT_FIELD,
        required: true,
        get: (item) => item.text.trim(),
        set: (item, words) => (item.text = `\n${words}\n`),
      },
    ],
    blank: () => ({ id: '', title: '', date: longDate(), line: '', text: '' }),
    line: (thought) => [thought.date, `/${thought.id}`].filter(Boolean).join(', '),
    // The link is made from the title once, so later edits don't break links people saved
    prepare: (thought, isNew) => {
      if (!isNew) return;
      const taken = new Set([...values.THOUGHTS, ...values.PROJECTS].map((other) => other.id));
      let id = slug(thought.title);
      for (let n = 2; taken.has(id) || site.PAGE_NAMES.includes(id); n++) id = `${slug(thought.title)}-${n}`;
      thought.id = id;
    },
  });

const projectList = (section, intro) =>
  listEditor({
    name: 'PROJECTS',
    intro,
    belongs: (project) => project.section === section,
    fields: [
      { key: 'title', label: 'Title', required: true },
      { key: 'date', label: 'Date' },
      { key: 'line', label: 'Description', long: true },
      {
        key: 'linkText',
        label: 'Words of the link',
        only: (p) => p.link,
        get: (p) => p.link.text,
        set: (p, words) => (p.link.text = words),
      },
      {
        key: 'linkUrl',
        label: 'Address of the link',
        only: (p) => p.link,
        get: (p) => p.link.url,
        set: (p, words) => (p.link.url = words),
      },
      {
        ...TEXT_FIELD,
        only: (p) => p.poster || p.text,
        get: (p) => (p.text || '').trim(),
        set: (p, words) => {
          if (words) p.text = `\n${words}\n`;
          else delete p.text;
        },
      },
    ],
    line: (project) => project.date,
  });
const showResearch = () =>
  projectList('research', { title: 'Research', words: 'Titles, dates, descriptions, and links.' });
const showProjects = () =>
  projectList('projects', {
    title: 'Projects',
    words:
      'Titles, dates, and descriptions. The pages of the hour project and Mostly Movies are in their own files.',
  });

// ---------- Résumé and contact ----------

const showResume = () => {
  const name = el('input', { value: values.RESUME.name, required: true });
  const text = el('textarea', { value: values.RESUME.text.trim(), className: 'code', spellcheck: true });
  const contact = Object.fromEntries(
    Object.entries(values.CONTACT).map(([key, value]) => [key, el('input', { value, required: true })]),
  );
  return [
    el('h1', {}, 'Résumé'),
    el(
      'p',
      { className: 'quiet' },
      '# starts a section, ## starts an entry with its dates after “ | ”, and “- ” starts a bullet. The text appears word for word.',
    ),
    form(
      {},
      async () => {
        const words = text.value.replace(/\r/g, '').trim();
        if (await savePart('RESUME', { name: name.value.trim(), text: `\n${words}\n` }, 'Résumé')) redraw();
      },
      field('Name', name),
      field('Text', text),
      el('div', { className: 'row' }, el('button', {}, 'Save')),
    ),
    el('h2', {}, 'Contact links'),
    form(
      {},
      async () => {
        const mine = Object.fromEntries(
          Object.entries(contact).map(([key, input]) => [key, input.value.trim()]),
        );
        if (await savePart('CONTACT', mine, 'Contact links')) redraw();
      },
      field('Email', contact.email, { hint: 'Keep the form name [at] school [dot] edu' }),
      field('LinkedIn', contact.linkedin),
      field('GitHub', contact.github),
      field('Letterboxd', contact.letterboxd),
      field('Instagram', contact.instagram),
      el('div', { className: 'row' }, el('button', {}, 'Save')),
    ),
  ];
};

// ---------- Updates ----------

const RESULTS = { success: 'Worked', failure: 'Failed', cancelled: 'Stopped', skipped: 'Skipped' };
const REDIRECT = location.origin + location.pathname;
const SPOTIFY_STEP = 'spotify-connect';

const showUpdates = () => {
  const box = el('div', {}, el('p', { className: 'quiet' }, 'Loading.'));
  const runList = (runs) =>
    runs.length
      ? el(
          'ul',
          { className: 'list' },
          runs.map((run) => {
            const result = run.status === 'completed' ? RESULTS[run.conclusion] || run.conclusion : 'Running';
            return el(
              'li',
              { className: 'line' },
              el(
                'div',
                { className: 'words' },
                el('b', { className: run.conclusion === 'failure' ? 'bad' : '' }, result),
                el('span', {}, moment(run.created_at)),
              ),
              el('a', { href: run.html_url, target: '_blank', rel: 'noopener' }, 'Details'),
            );
          }),
        )
      : el('p', {}, 'It hasn’t run yet.');

  tryTo(async () => {
    const [updates, publishes, job] = await Promise.all([
      github.runs('update.yml'),
      github.runs('publish.yml'),
      github.workflow('update.yml'),
    ]);
    const settings = JSON.parse(files['updates.json']);
    const spotify = checkbox('Listening, from Spotify', settings.spotify.on);
    const fromTracker = checkbox('Media consumed, from the tracker', settings.tracker.on);
    const letterboxd = checkbox('Media consumed, from Letterboxd', settings.letterboxd.on);
    const user = el('input', { value: settings.letterboxd.user, autocomplete: 'off' });
    const since = el('input', { type: 'date', value: settings.letterboxd.since || '2026-12-22' });
    box.replaceChildren(
      form(
        {},
        async () => {
          if (letterboxd.input.checked && !/^\w+$/.test(user.value.trim()))
            return say('Add your Letterboxd username.', true);
          await save('Settings of the daily update', (latest) => {
            const next = JSON.parse(latest['updates.json']);
            next.spotify.on = spotify.input.checked;
            next.tracker.on = fromTracker.input.checked;
            Object.assign(next.letterboxd, {
              on: letterboxd.input.checked,
              user: user.value.trim(),
              since: since.value,
            });
            return { ...latest, 'updates.json': JSON.stringify(next, null, 2) + '\n' };
          });
        },
        spotify.label,
        fromTracker.label,
        letterboxd.label,
        letterboxd.input.checked && fromTracker.input.checked
          ? el('p', { className: 'quiet' }, 'Both add films. The same film in the same month is added once.')
          : '',
        el(
          'div',
          { className: 'row' },
          field('Letterboxd username', user),
          field('Add what I watched from', since),
        ),
        el(
          'div',
          { className: 'row' },
          el('button', {}, 'Save'),
          button(
            'Run now',
            () =>
              tryTo(async () => {
                await github.startRun('update.yml');
                say('Started. Reload this page in a minute to see the result.');
              }),
            'second',
          ),
        ),
      ),
      job.state === 'active'
        ? ''
        : el(
            'p',
            { className: 'bad' },
            'GitHub has paused the daily update. It does this after 60 days without a change to the site. ',
            button('Turn it back on', () =>
              tryTo(async () => {
                await github.enableWorkflow('update.yml');
                redraw();
              }),
            ),
          ),
      el('h2', {}, 'Daily update'),
      runList(updates),
      el('h2', {}, 'Publishing'),
      el(
        'p',
        { className: 'quiet' },
        'Every save is checked, then published. If one fails, the site stays as it was.',
      ),
      runList(publishes),
      el('h2', {}, 'Connect Spotify'),
      ...spotifyForm(),
    );
  }).then((done) => {
    if (done === null) box.replaceChildren(el('p', {}, 'The updates didn’t load.'));
  });
  return [
    el('h1', {}, 'Updates'),
    el('p', {}, 'Runs once a day, around 05:00 New York time. GitHub emails you if it fails.'),
    box,
  ];
};

const spotifyForm = () => {
  const id = el('input', { required: true, autocomplete: 'off' });
  const secret = el('input', { type: 'password', required: true, autocomplete: 'off' });
  return [
    el(
      'p',
      {},
      'Spotify sign-ins end after six months, so this is needed twice a year. It requires Spotify Premium.',
    ),
    el(
      'ol',
      {},
      el(
        'li',
        {},
        'At ',
        el(
          'a',
          { href: 'https://developer.spotify.com/dashboard', target: '_blank', rel: 'noopener' },
          'developer.spotify.com/dashboard',
        ),
        ', make an app that uses the Web API. Give it this redirect URI: ',
        el('code', {}, REDIRECT),
      ),
      el('li', {}, 'Paste its client ID and client secret here, then continue to Spotify.'),
      el('li', {}, 'You’ll come back here with three values to save on GitHub.'),
    ),
    form(
      { className: 'narrow' },
      () => {
        const step = { id: id.value.trim(), secret: secret.value.trim(), state: crypto.randomUUID() };
        sessionStorage.setItem(SPOTIFY_STEP, JSON.stringify(step));
        isChanged = false;
        location.href = `https://accounts.spotify.com/authorize?${new URLSearchParams({
          response_type: 'code',
          client_id: step.id,
          scope: 'user-read-recently-played',
          redirect_uri: REDIRECT,
          state: step.state,
        })}`;
      },
      field('Client ID', id),
      field('Client secret', secret),
      el('div', { className: 'row' }, el('button', { className: 'second' }, 'Continue to Spotify')),
    ),
  ];
};

// Coming back from Spotify: trade its code for the sign-in the daily update uses
const finishSpotify = async (address) => {
  const step = JSON.parse(sessionStorage.getItem(SPOTIFY_STEP) || 'null');
  sessionStorage.removeItem(SPOTIFY_STEP);
  history.replaceState(null, '', `${REDIRECT}#updates`);
  const back = el(
    'p',
    {},
    el('a', { href: '#updates', onclick: () => location.reload() }, 'Back to the admin page'),
  );
  try {
    if (!step || address.get('state') !== step.state)
      throw new Error('This didn’t start from here. Try again.');
    if (address.get('error')) throw new Error(`Spotify said: ${address.get('error')}.`);
    const reply = await fetch('https://accounts.spotify.com/api/token', {
      method: 'POST',
      headers: { Authorization: `Basic ${btoa(`${step.id}:${step.secret}`)}` },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code: address.get('code'),
        redirect_uri: REDIRECT,
      }),
    });
    if (!reply.ok) throw new Error(`Spotify answered ${reply.status}. Check the client secret.`);
    const { refresh_token: refresh } = await reply.json();
    const rows = {
      SPOTIFY_CLIENT_ID: step.id,
      SPOTIFY_CLIENT_SECRET: step.secret,
      SPOTIFY_REFRESH_TOKEN: refresh,
    };
    page.replaceChildren(
      el('h1', {}, 'Spotify is ready'),
      el(
        'p',
        {},
        'Save these three on GitHub as ',
        el(
          'a',
          { href: `${github.REPO_PAGE}/settings/secrets/actions`, target: '_blank', rel: 'noopener' },
          'repository secrets',
        ),
        ', each under its own name. They won’t be shown again. Then turn on Spotify under Updates.',
      ),
      el(
        'ul',
        { className: 'list' },
        Object.entries(rows).map(([name, value]) =>
          el(
            'li',
            { className: 'line' },
            el('div', { className: 'words' }, el('b', {}, name)),
            button('Copy value', () =>
              navigator.clipboard.writeText(value).then(() => say(`Copied ${name}.`)),
            ),
          ),
        ),
      ),
      back,
    );
  } catch (error) {
    page.replaceChildren(el('h1', {}, 'Spotify didn’t connect'), el('p', {}, error.message), back);
  }
};

// ---------- Checks ----------

const showChecks = () => {
  const box = el('div', {}, el('p', { className: 'quiet' }, 'Checking.'));
  tryTo(async () => {
    const { problems, notes } = site.check(files, await github.listFiles());
    const listed = (items) =>
      el(
        'ul',
        { className: 'list' },
        items.map((item) => el('li', {}, item)),
      );
    box.replaceChildren(
      ...(problems.length ? [el('h2', { className: 'bad' }, 'Stops publishing'), listed(problems)] : []),
      ...(notes.length ? [el('h2', {}, 'Worth a look'), listed(notes)] : []),
      ...(problems.length + notes.length ? [] : [el('p', {}, 'Nothing is missing or out of place.')]),
    );
  });
  return [
    el('h1', {}, 'Checks'),
    el(
      'p',
      {},
      'Missing files and posters, titles listed twice, pictures that aren’t used, and dates that have fallen behind.',
    ),
    box,
    el(
      'p',
      { className: 'quiet' },
      'Links to other sites are opened every Monday. GitHub emails you if one is broken.',
    ),
    button('Check links now', () =>
      tryTo(async () => {
        await github.startRun('links.yml');
        say('Started. The result will be under Actions on GitHub.');
      }),
    ),
  ];
};

// ---------- History ----------

const showHistory = () => {
  const list = el('ul', { className: 'list' });
  tryTo(async () => {
    const commits = await github.history();
    list.append(
      ...commits.map(({ sha, html_url: url, commit }, i) =>
        el(
          'li',
          { className: 'line' },
          el(
            'div',
            { className: 'words' },
            el('b', {}, commit.message.split('\n')[0]),
            el('span', {}, moment(commit.committer.date)),
          ),
          el('a', { href: url, target: '_blank', rel: 'noopener' }, 'What changed'),
          i
            ? dangerButton('Go back to this', 'Undo everything after it?', async () => {
                say('Restoring.');
                await tryTo(async () => {
                  const isRestored = await github.restore(sha, `Go back to ${moment(commit.committer.date)}`);
                  load(await github.readFiles(FILES));
                  redraw();
                  if (!isRestored) return say('Nothing to restore: the site already matches that version.');
                  say(`Restored at ${clock()}. It should be live in a minute or two.`);
                  watchPublishing(site.CONTENT_FILES[0]);
                });
              })
            : el('span', { className: 'quiet' }, 'Current'),
        ),
      ),
    );
  });
  return [
    el('h1', {}, 'History'),
    el(
      'p',
      {},
      'The last 40 saves. Going back is itself a save, so it can be undone too. Guestbook entries are not affected.',
    ),
    list,
  ];
};

// ---------- All text ----------

let openFile = site.CONTENT_FILES[0];
const showAll = () => {
  const opened = files[openFile];
  const pick = options(
    site.CONTENT_FILES.map((path) => [path, path]),
    openFile,
  );
  pick.addEventListener('change', () => {
    if (isChanged && !confirm('Leave without saving?')) return (pick.value = openFile);
    openFile = pick.value;
    isChanged = false;
    redraw();
  });
  const text = el('textarea', { value: opened, className: 'code', spellcheck: false, 'aria-label': 'Text' });
  return [
    el('h1', {}, 'All text'),
    el(
      'p',
      {},
      'Each file of the content folder as it is, for anything the other sections don’t cover. It won’t save with a typing error in it.',
    ),
    el('div', { className: 'narrow' }, field('File', pick)),
    form(
      {},
      async () => {
        const isSaved = await save(`Edit ${openFile}`, (latest) => {
          if (latest[openFile] !== opened)
            throw new Error('The file changed somewhere else. Copy your words, then reload the page.');
          return { ...latest, [openFile]: text.value.replace(/\r/g, '') };
        });
        if (isSaved) redraw();
      },
      text,
      el('div', { className: 'row' }, el('button', {}, 'Save')),
    ),
  ];
};

// ---------- Tabs and signing in ----------

const SECTIONS = {
  now: ['Now', showNow],
  resume: ['Résumé', showResume],
  guestbook: ['Guestbook', showGuestbook],
  media: ['Media consumed', showMedia],
  thoughts: ['Thoughts', showThoughts],
  art: ['Art', showArt],
  research: ['Research', showResearch],
  projects: ['Projects', showProjects],
  visitors: ['Visitors', showVisitors],
  updates: ['Updates', showUpdates],
  checks: ['Checks', showChecks],
  history: ['History', showHistory],
  all: ['All text', showAll],
};
let shown = '';
const show = (name) => {
  const id = SECTIONS[name] ? name : 'now';
  if (id !== shown && isChanged && !confirm('Leave without saving?')) {
    history.replaceState(null, '', `#${shown}`);
    return;
  }
  const isNew = id !== shown;
  isChanged = false;
  shown = id;
  page.replaceChildren(...SECTIONS[id][1]().filter(Boolean));
  document.title = `${SECTIONS[id][0]} | Admin`;
  for (const a of tabs.children) {
    if (a.hash === `#${id}`) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  }
  if (isNew) scrollTo(0, 0);
};

const start = async () => {
  localStorage.setItem('skip-visits', 'yes'); // So her own visits aren't counted (code/visits.js)
  say('Loading.');
  load(await github.readFiles(FILES));
  tabs.replaceChildren(...Object.entries(SECTIONS).map(([id, [name]]) => el('a', { href: `#${id}` }, name)));
  tabs.append(
    el(
      'a',
      {
        href: '#',
        onclick: (event) => {
          event.preventDefault();
          if (!confirm('Remove the key from this device? You will need to paste it again.')) return;
          github.forgetVault();
          location.reload();
        },
      },
      'Forget this device',
    ),
  );
  tabs.hidden = false;
  addEventListener('hashchange', () => show(location.hash.slice(1)));
  isChanged = false;
  show(location.hash.slice(1));
  say('');
};

const showSignIn = () => {
  // Password managers want a name beside the password
  const user = el('input', { type: 'text', value: 'admin', autocomplete: 'username', hidden: true });
  const attempt = (action) => async () => {
    say('Opening.');
    const made = page.querySelector('button');
    made.disabled = true;
    await tryTo(async () => {
      await action();
      await start();
    });
    made.disabled = false;
  };
  if (github.hasVault()) {
    const password = el('input', { type: 'password', required: true, autocomplete: 'current-password' });
    page.replaceChildren(
      el('h1', {}, 'Admin'),
      form(
        { className: 'narrow' },
        attempt(() => github.openVault(password.value)),
        user,
        field('Password', password),
        el(
          'div',
          { className: 'row' },
          el('button', {}, 'Open'),
          dangerButton('Forget this device', 'Remove the key?', () => {
            github.forgetVault();
            showSignIn();
          }),
        ),
      ),
    );
    password.focus();
    return;
  }
  const key = el('input', { type: 'password', required: true, autocomplete: 'off' });
  const password = el('input', {
    type: 'password',
    required: true,
    minLength: 10,
    autocomplete: 'new-password',
  });
  page.replaceChildren(
    el('h1', {}, 'Admin'),
    el('p', {}, 'First time on this device. admin/README.md explains how to make the GitHub key.'),
    form(
      { className: 'narrow' },
      attempt(() => github.createVault(password.value, { github: key.value.trim() })),
      user,
      field('GitHub key', key),
      field('New password for this page', password, {
        hint: 'At least 10 characters. It locks the key on this device and can’t be recovered; if you forget it, make a new key.',
      }),
      el('div', { className: 'row' }, el('button', {}, 'Save and open')),
    ),
  );
};

const address = new URLSearchParams(location.search);
if (address.has('state')) finishSpotify(address);
else showSignIn();
