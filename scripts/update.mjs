// Scheduled updates, run daily by .github/workflows/update.yml:
// - Spotify: the last three different songs, for "Listening" on Now
// - Tracker: books, films and TV from the time tracker, for Media consumed
// - Letterboxd: newly logged films and shows, for Media consumed
// updates.json turns each one on or off. The admin page changes it.
// What this prints is public, like the repository, so it never prints a row of the tracker.
import { readFile, writeFile } from 'node:fs/promises';
import * as site from '../admin/site-file.js';
import * as tracker from '../admin/tracker.js';

const { SPOTIFY_CLIENT_ID, SPOTIFY_CLIENT_SECRET, SPOTIFY_REFRESH_TOKEN, TRACKER_LINK } = process.env;
const SONGS = 3;

const get = async (url, options = {}) => {
  const reply = await fetch(url, { ...options, signal: AbortSignal.timeout(30000) });
  if (!reply.ok) {
    const words = (await reply.text()).slice(0, 200);
    throw Object.assign(new Error(`${new URL(url).host} answered ${reply.status}`), { words });
  }
  return reply;
};

// ---------- Spotify ----------

// One line: the songs, then the podcast, with "; " between them. Spotify's history has songs only, so the
// podcast stays as it is.
export const listeningLine = (current, songs) =>
  [
    ...songs,
    ...current
      .split(/;|\n/)
      .map((item) => item.trim())
      .filter((item) => item.endsWith('(podcast)')),
  ].join('; ');

export const pickSongs = (items) => {
  const songs = items
    .map(({ track }) => track)
    .filter((track) => track?.name && track.artists?.length)
    .map((track) => `${track.name}, ${track.artists[0].name}`.replace(/\s*;\s*/g, ', ').replace(/\s+/g, ' '));
  return [...new Set(songs)].slice(0, SONGS);
};

const updateSpotify = async (files) => {
  if (!SPOTIFY_CLIENT_ID || !SPOTIFY_CLIENT_SECRET || !SPOTIFY_REFRESH_TOKEN)
    throw new Error('the three SPOTIFY secrets are not all set in the repository');
  let access;
  try {
    const reply = await get('https://accounts.spotify.com/api/token', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${Buffer.from(`${SPOTIFY_CLIENT_ID}:${SPOTIFY_CLIENT_SECRET}`).toString('base64')}`,
      },
      body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: SPOTIFY_REFRESH_TOKEN }),
    });
    access = (await reply.json()).access_token;
  } catch (error) {
    if (error.words?.includes('invalid_grant'))
      throw new Error(
        'the Spotify sign-in has ended (it lasts six months). Connect it again on the admin page',
      );
    throw error;
  }
  const reply = await get('https://api.spotify.com/v1/me/player/recently-played?limit=50', {
    headers: { Authorization: `Bearer ${access}` },
  });
  const songs = pickSongs((await reply.json()).items);
  if (!songs.length) return (console.log('Spotify: no recent songs, so nothing changed'), files);

  const now = site.read(files, 'NOW');
  const sections = site.nowSections(now.text);
  const section = sections.find((s) => s.heading === 'Listening');
  if (!section) throw new Error('Now has no "Listening" heading');
  section.body = listeningLine(section.body, songs);
  console.log(`Spotify: ${songs.join(' / ')}`);
  return site.replace(files, 'NOW', { ...now, text: site.nowText(sections) });
};

// ---------- Tracker ----------

const updateTracker = async (files, settings) => {
  if (!TRACKER_LINK) throw new Error('the secret TRACKER_LINK is not set in the repository');
  let link;
  try {
    link = new URL(TRACKER_LINK.trim());
  } catch {
    throw new Error('TRACKER_LINK is not a link');
  }
  const text = await (await get(link)).text();
  if (/^\s*</.test(text))
    throw new Error('the link gives a web page, not a CSV file. Publish the media tab as CSV');
  const { entries, skipped, through } = tracker.readTracker(tracker.splitRows(text), files);
  const changes = tracker.compare(files, entries, settings.seen);
  settings.seen = [...new Set([...settings.seen, ...entries.map(tracker.seenKey)])];
  for (const words of skipped) console.log(`Tracker: ${words}`);
  const listed = changes.map(({ title, month }) => `${title} (${month})`).join(', ');
  console.log(`Tracker: ${listed ? `added or changed ${listed}` : 'nothing new'}`);
  return tracker.moveThrough(tracker.apply(files, changes), through);
};

// ---------- Letterboxd ----------

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
const plain = (text) =>
  text
    .replace(/^<!\[CDATA\[|\]\]>$/g, '')
    .replace(/&#(x?)([\da-f]+);/gi, (_, hex, code) => String.fromCodePoint(parseInt(code, hex ? 16 : 10)))
    .replace(/&(amp|lt|gt|quot|apos);/g, (_, name) => ENTITIES[name])
    .trim();

export const readDiary = (feed) =>
  [...feed.matchAll(/<item>([\s\S]*?)<\/item>/g)].flatMap(([, item]) => {
    const tag = (name) => plain(item.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`))?.[1] || '');
    const entry = {
      id: tag('guid'),
      title: tag('letterboxd:filmTitle'),
      date: tag('letterboxd:watchedDate'),
      again: tag('letterboxd:rewatch') === 'Yes',
      kind: tag('tmdb:tvId') && !tag('tmdb:movieId') ? 'TV' : 'Films',
    };
    return entry.id && entry.title && /^\d{4}-\d\d-\d\d$/.test(entry.date) ? [entry] : [];
  });

export const addDiary = (files, entries, { since, seen }) => {
  const added = [];
  const handled = new Set(seen);
  for (const entry of [...entries].sort((a, b) => a.date.localeCompare(b.date))) {
    if (handled.has(entry.id) || entry.date < since) continue;
    // Remembered even if she deletes it later, so it does not come back
    handled.add(entry.id);
    const month = new Date(`${entry.date}T12:00:00Z`).toLocaleDateString('en-US', {
      timeZone: 'UTC',
      month: 'long',
      year: 'numeric',
    });
    const months = site.mediaMonths(site.read(files, 'MEDIA'));
    const matches = (item) =>
      item.kind !== 'Books' && tracker.sameAs(item.title) === tracker.sameAs(entry.title);
    if (months.find((m) => m.name === month)?.items.some(matches)) continue;
    // Use her spelling if the title has been listed before
    const known = months.flatMap((m) => m.items).find((i) => i.kind === entry.kind && matches(i));
    const title = known?.title || site.cleanTitle(entry.title);
    files = site.addTitle(files, month, { kind: entry.kind, title, note: entry.again ? 'again' : '' });
    added.push(`${title} (${month})`);
  }
  return { files, added, seen: [...handled] };
};

const updateLetterboxd = async (files, settings) => {
  const reply = await get(`https://letterboxd.com/${encodeURIComponent(settings.user)}/rss/`, {
    headers: { 'User-Agent': 'Mozilla/5.0 (personal website, one request a day)' },
  });
  const entries = readDiary(await reply.text());
  const result = addDiary(files, entries, settings);
  // The feed holds about 50 entries, so older ones can be forgotten
  settings.seen = result.seen.slice(-300);
  console.log(`Letterboxd: ${result.added.length ? `added ${result.added.join(', ')}` : 'nothing new'}`);
  return result.files;
};

// ---------- Running both ----------

const run = async () => {
  const original = Object.fromEntries(
    await Promise.all(site.CONTENT_FILES.map(async (path) => [path, await readFile(path, 'utf8')])),
  );
  const settingsText = await readFile('updates.json', 'utf8');
  const settings = JSON.parse(settingsText);
  let files = original;
  const jobs = {
    spotify: updateSpotify,
    tracker: updateTracker,
    letterboxd: updateLetterboxd,
  };
  // One failing does not stop the others
  for (const [name, job] of Object.entries(jobs)) {
    if (!settings[name].on) {
      console.log(`${name}: off`);
      continue;
    }
    const itsSettings = structuredClone(settings[name]);
    try {
      const changed = await job(files, itsSettings);
      site.readAll(changed);
      files = changed;
      settings[name] = itsSettings;
    } catch (error) {
      console.log(`::error title=${name}::${name} was not updated: ${error.message}`);
      process.exitCode = 1;
    }
  }
  for (const path of site.CONTENT_FILES)
    if (files[path] !== original[path]) await writeFile(path, files[path]);
  const newSettings = JSON.stringify(settings, null, 2) + '\n';
  if (newSettings !== settingsText) await writeFile('updates.json', newSettings);
};
if (process.argv[1]?.endsWith('update.mjs')) await run();
