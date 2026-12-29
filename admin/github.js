// Talks to the repository, and keeps the key to it locked with a password.

const OWNER = 'JessicaQRen';
const REPO = 'JessicaQRen.github.io';
const BRANCH = 'main';
export const REPO_PAGE = `https://github.com/${OWNER}/${REPO}`;
const API = `https://api.github.com/repos/${OWNER}/${REPO}`;

// ---------- The locked key ----------
// The key is stored on this device only, encrypted. The password is never stored.

const STORE = 'admin-vault';
const toBase64 = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes)));
const fromBase64 = (text) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
let vaultKey;
let vaultSalt;
export let secrets = {};

const makeKey = async (password, salt) => {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, [
    'deriveKey',
  ]);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 600000 },
    base,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
};

export const hasVault = () => Boolean(localStorage.getItem(STORE));
export const forgetVault = () => localStorage.removeItem(STORE);

export const saveSecrets = async (changes) => {
  secrets = { ...secrets, ...changes };
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const words = new TextEncoder().encode(JSON.stringify(secrets));
  const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, vaultKey, words);
  localStorage.setItem(
    STORE,
    JSON.stringify({ salt: toBase64(vaultSalt), iv: toBase64(iv), data: toBase64(data) }),
  );
};

export const createVault = async (password, first) => {
  secrets = first;
  await call('');
  vaultSalt = crypto.getRandomValues(new Uint8Array(16));
  vaultKey = await makeKey(password, vaultSalt);
  await saveSecrets({});
};

export const openVault = async (password) => {
  const { salt, iv, data } = JSON.parse(localStorage.getItem(STORE));
  vaultSalt = fromBase64(salt);
  vaultKey = await makeKey(password, vaultSalt);
  let words;
  try {
    words = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromBase64(iv) }, vaultKey, fromBase64(data));
  } catch {
    throw new Error('That password didn’t open it.');
  }
  secrets = JSON.parse(new TextDecoder().decode(words));
};

// ---------- GitHub ----------

const REASONS = {
  401: 'GitHub refused the key. It may have expired: make a new one, then choose “Forget this device”.',
  403: 'GitHub refused. The key may be missing a permission: it needs Contents and Actions, both read and write.',
  404: `GitHub can’t find ${OWNER}/${REPO}, or the key doesn’t cover it.`,
};

export const call = async (path, { method = 'GET', body, raw } = {}) => {
  let reply;
  try {
    reply = await fetch(API + path, {
      method,
      cache: 'no-store',
      headers: {
        Accept: raw ? 'application/vnd.github.raw+json' : 'application/vnd.github+json',
        Authorization: `Bearer ${secrets.github}`,
        'X-GitHub-Api-Version': '2022-11-28',
      },
      body: body && JSON.stringify(body),
    });
  } catch {
    throw new Error('GitHub couldn’t be reached. Check your connection.');
  }
  if (!reply.ok)
    throw Object.assign(new Error(REASONS[reply.status] || `GitHub answered ${reply.status}.`), {
      status: reply.status,
    });
  if (raw) return reply.text();
  return reply.status === 204 ? null : reply.json();
};

const latest = async () => (await call(`/git/ref/heads/${BRANCH}`)).object.sha;
const encodePath = (path) => path.split('/').map(encodeURIComponent).join('/');
const readAt = (path, commit) => call(`/contents/${encodePath(path)}?ref=${commit}`, { raw: true });

const readAllAt = async (paths, commit) =>
  Object.fromEntries(await Promise.all(paths.map(async (path) => [path, await readAt(path, commit)])));
export const readFiles = async (paths) => readAllAt(paths, await latest());

const filesIn = async (tree) => {
  const { tree: entries, truncated } = await call(`/git/trees/${tree}?recursive=1`);
  if (truncated) throw new Error('The repository has too many files to list.');
  return new Map(entries.filter((entry) => entry.type === 'blob').map((entry) => [entry.path, entry]));
};
export const listFiles = async () => {
  const { tree } = await call(`/git/commits/${await latest()}`);
  return new Set((await filesIn(tree.sha)).keys());
};

// Adds one commit. makeTree gets the latest commit and returns the changed entries, so if something else was
// saved in the meantime, the change is made again on top of it.
const commit = async (message, makeTree) => {
  for (let attempt = 1; ; attempt++) {
    const parent = await latest();
    const { tree } = await call(`/git/commits/${parent}`);
    const entries = await makeTree(parent, tree.sha);
    if (!entries.length) return false;
    const { sha: newTree } = await call('/git/trees', {
      method: 'POST',
      body: { base_tree: tree.sha, tree: entries },
    });
    const { sha } = await call('/git/commits', {
      method: 'POST',
      body: { message, tree: newTree, parents: [parent] },
    });
    try {
      await call(`/git/refs/heads/${BRANCH}`, { method: 'PATCH', body: { sha, force: false } });
      return true;
    } catch (error) {
      if (![409, 422].includes(error.status) || attempt === 4) throw error;
    }
  }
};

// Reads the files in paths, gives them to change, and saves the ones it changed. pictures: [{ path, base64 }].
// Returns { files, changed }, where changed lists the paths, or null if nothing did.
export const save = async (message, paths, change, pictures = []) => {
  const uploaded = await Promise.all(
    pictures.map(async ({ path, base64 }) => {
      const { sha } = await call('/git/blobs', {
        method: 'POST',
        body: { content: base64, encoding: 'base64' },
      });
      return { path, mode: '100644', type: 'blob', sha };
    }),
  );
  let files;
  let changed;
  const isSaved = await commit(message, async (parent) => {
    const before = await readAllAt(paths, parent);
    files = change(before);
    changed = paths.filter((path) => files[path] !== before[path]);
    return [
      ...uploaded,
      ...changed.map((path) => ({ path, mode: '100644', type: 'blob', content: files[path] })),
    ];
  });
  return isSaved ? { files, changed } : null;
};

// Puts the site's files back as they were, as a new commit. The admin page, the scripts and the settings
// stay current.
const isBackend = (path) =>
  /^(admin|scripts|\.github)\//.test(path) || ['updates.json', 'README.md', 'firestore.rules'].includes(path);
export const restore = (sha, message) =>
  commit(message, async (parent, currentTree) => {
    const { tree } = await call(`/git/commits/${sha}`);
    const [old, current] = await Promise.all([filesIn(tree.sha), filesIn(currentTree)]);
    const entries = [];
    for (const [path, { mode, sha: blob }] of old)
      if (!isBackend(path) && current.get(path)?.sha !== blob)
        entries.push({ path, mode, type: 'blob', sha: blob });
    for (const [path, { mode }] of current)
      if (!isBackend(path) && !old.has(path)) entries.push({ path, mode, type: 'blob', sha: null });
    return entries;
  });

export const history = () => call(`/commits?sha=${BRANCH}&per_page=40`);
export const runs = async (file) => (await call(`/actions/workflows/${file}/runs?per_page=8`)).workflow_runs;
export const workflow = (file) => call(`/actions/workflows/${file}`);
export const enableWorkflow = (file) => call(`/actions/workflows/${file}/enable`, { method: 'PUT' });
export const startRun = (file) =>
  call(`/actions/workflows/${file}/dispatches`, { method: 'POST', body: { ref: BRANCH } });
