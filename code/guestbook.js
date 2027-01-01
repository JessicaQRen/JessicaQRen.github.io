// The Guestbook: visitors leave a name with a message, a picture or both, and it shows right away.
// Entries are kept in the Firebase project named in content/settings.js. Its rules are in firestore.rules.
// They are hidden or deleted from the admin page. The form is in index.html, and the look is in guestbook.css.
{
  const find = (selector) => document.querySelector(selector);
  const form = find('#guest-form');
  const nameBox = find('#guest-name');
  const messageBox = find('#guest-message');
  const imageBox = find('#guest-image');
  const preview = find('#guest-preview');
  const formNote = find('#guest-form-note');
  const signButton = find('#guest-sign');
  const list = find('#guest-entries');
  const listNote = find('#guest-list-note');
  const pages = find('#guest-pages');
  const viewer = find('#guest-viewer');

  // firestore.rules must allow one more than this.
  const PER_PAGE = 24;
  // Pictures are shrunk to fit inside an entry. firestore.rules allows 200,000 characters.
  const IMAGE_SIDE = 1200;
  const IMAGE_LIMIT = 190000;
  // Firebase's own library, loaded only to be told about new entries
  const FIREBASE_LIBRARY = 'https://www.gstatic.com/firebasejs/13.5.1';
  const IMAGE_PATTERN = /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/;

  // ---------- Where entries are kept ----------
  // The store has page(after), which gives { entries, next }, add(entry), and watch(after, onNew).
  // An entry is { id, name, text, image, at }.

  const firebaseStore = async () => {
    const { projectId, apiKey } = GUESTBOOK;
    if (!projectId || !apiKey) throw new Error('GUESTBOOK in content/settings.js is empty');
    const root = `projects/${projectId}/databases/(default)/documents`;
    let database;
    const call = async (method, body) => {
      const reply = await fetch(`https://firestore.googleapis.com/v1/${root}:${method}?key=${apiKey}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (!reply.ok) throw new Error(`Firebase answered ${reply.status}`);
      return reply.json();
    };
    const toEntry = ({ name, fields }) => ({
      id: name.split('/').pop(),
      name: fields.name.stringValue,
      text: fields.text.stringValue,
      image: fields.image.stringValue,
      at: fields.at.timestampValue,
    });
    return {
      async page(after) {
        const query = {
          from: [{ collectionId: 'guestbook' }],
          orderBy: [{ field: { fieldPath: 'at' }, direction: 'DESCENDING' }],
          limit: PER_PAGE + 1,
        };
        if (after) query.startAt = { values: [{ timestampValue: after }], before: false };
        const rows = await call('runQuery', { structuredQuery: query });
        const found = rows.filter((row) => row.document).map((row) => toEntry(row.document));
        const entries = found.slice(0, PER_PAGE);
        return { entries, next: found.length > PER_PAGE ? entries.at(-1).at : null };
      },
      // Calls onNew with each entry signed after a date, as it is signed. Gives back a way to stop.
      async watch(after, onNew) {
        const { initializeApp } = await import(`${FIREBASE_LIBRARY}/firebase-app.js`);
        const { getFirestore, collection, query, where, orderBy, limit, onSnapshot, Timestamp } =
          await import(`${FIREBASE_LIBRARY}/firebase-firestore.js`);
        database ??= getFirestore(initializeApp(GUESTBOOK, 'guestbook'));
        const newer = query(
          collection(database, 'guestbook'),
          where('at', '>', Timestamp.fromDate(new Date(after || 0))),
          orderBy('at', 'desc'),
          limit(PER_PAGE + 1),
        );
        return onSnapshot(
          newer,
          (snapshot) => {
            const added = snapshot.docChanges().filter((change) => change.type === 'added');
            for (const { doc } of added.reverse()) {
              onNew({ id: doc.id, ...doc.data(), at: doc.data().at.toDate().toISOString() });
            }
          },
          (error) => console.warn('Guestbook:', error),
        );
      },
      async add(entry) {
        const id = crypto.randomUUID();
        const fields = {};
        for (const [key, value] of Object.entries(entry)) fields[key] = { stringValue: value };
        // Firebase sets the date itself, so a visitor can't fake it.
        const { commitTime } = await call('commit', {
          writes: [
            {
              update: { name: `${root}/guestbook/${id}`, fields },
              updateTransforms: [{ fieldPath: 'at', setToServerValue: 'REQUEST_TIME' }],
              currentDocument: { exists: false },
            },
          ],
        });
        return { id, ...entry, at: commitTime };
      },
    };
  };

  const withTimeLimit = (promise) =>
    Promise.race([
      promise,
      new Promise((resolve, reject) => setTimeout(() => reject(new Error('Took too long')), 20000)),
    ]);
  let opening;
  const openStore = () => {
    opening ??= firebaseStore().catch((error) => {
      opening = null;
      throw error;
    });
    return opening;
  };

  // ---------- Entries ----------
  const element = (tag, properties, ...children) => {
    const made = Object.assign(document.createElement(tag), properties);
    made.append(...children);
    return made;
  };
  // "December 28, 2026, 08:05", in the visitor's own time zone
  const longDate = (at) => {
    const date = new Date(at);
    const day = date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
    const twoDigits = (number) => String(number).padStart(2, '0');
    return `${day}, ${twoDigits(date.getHours())}:${twoDigits(date.getMinutes())}`;
  };

  // Select a picture to enlarge it. Select it again or press Escape to close it.
  const thumbnail = (entry) => {
    const alt = `Image from ${entry.name}`;
    const button = element(
      'button',
      { type: 'button', className: 'thumbnail', ariaLabel: `Enlarge the image from ${entry.name}` },
      element('img', { src: entry.image, alt }),
    );
    button.addEventListener('click', () => {
      viewer.replaceChildren(
        element('div', { className: 'picture' }, element('img', { src: entry.image, alt })),
        element('p', {}, element('b', { textContent: entry.name }), `, ${longDate(entry.at)}`),
        element(
          'div',
          { className: 'viewer-buttons only-phone' },
          element('button', { type: 'button', textContent: 'Close' }),
        ),
      );
      viewer.showModal();
    });
    return button;
  };
  viewer.addEventListener('click', () => viewer.close());

  // Visitors' words are only ever set as text, never as HTML.
  const entryItem = (entry) => {
    const item = element(
      'li',
      {},
      element('p', {}, element('b', { textContent: entry.name }), ' ', entry.text),
      element('time', { dateTime: entry.at, textContent: longDate(entry.at) }),
    );
    item.dataset.id = entry.id;
    if (IMAGE_PATTERN.test(entry.image)) item.append(thumbnail(entry));
    return item;
  };

  const showEmpty = () => {
    listNote.textContent = list.children.length ? '' : 'No entries yet.';
  };

  // ---------- Pages of entries ----------
  // starts[n] is where page n begins: the date of the last entry on the page before it.
  // The pages after the next one aren't known yet, so they have no button.
  let starts = [null];
  let shownPage = 0;
  let isLoaded = false;
  let isLoading = false;

  let newestAt = '';

  // Adds an entry above the others, unless it is there already.
  const addToTop = (entry) => {
    if ([...list.children].some((item) => item.dataset.id === entry.id)) return;
    list.prepend(entryItem(entry));
    if (entry.at > newestAt) newestAt = entry.at;
    showEmpty();
  };

  const pageButton = (label, number) => {
    const button = element('button', { type: 'button', className: 'box', textContent: label });
    if (label === String(shownPage + 1)) button.setAttribute('aria-current', 'page');
    button.addEventListener('click', () => showEntries(number));
    return button;
  };
  const showPageButtons = () => {
    const buttons = starts.map((start, number) => pageButton(String(number + 1), number));
    if (starts.length > shownPage + 1) buttons.push(pageButton('Next', shownPage + 1));
    pages.replaceChildren(...(starts.length > 1 ? buttons : []));
  };

  const showEntries = async (number) => {
    if (isLoading) return;
    isLoading = true;
    if (!list.children.length) listNote.textContent = 'Loading entries.';
    try {
      const store = await withTimeLimit(openStore());
      const { entries, next } = await withTimeLimit(store.page(starts[number]));
      list.replaceChildren(...entries.map((entry) => entryItem(entry)));
      if (next) starts[number + 1] = next;
      else starts.length = number + 1;
      if (isLoaded && number !== shownPage) find('#guest-heading').scrollIntoView({ block: 'nearest' });
      shownPage = number;
      if (number === 0) newestAt = entries[0]?.at || '';
      isLoaded = true;
      showEmpty();
      showPageButtons();
      watchForNew();
    } catch (error) {
      console.warn('Guestbook:', error);
      listNote.textContent = 'The entries didn’t load.';
      pages.replaceChildren(pageButton('Try again', number));
    }
    isLoading = false;
  };

  // ---------- New entries ----------
  // While the page is open, entries that other people sign appear by themselves.
  // Only the first page needs them: the others are older, and the first one loads again when it is opened.
  const isOpen = () => isOnPage('guestbook');
  let stopWatching = null;
  const watchForNew = async () => {
    if (stopWatching || !isOpen()) return;
    let isStopped = false;
    let disconnect = () => {};
    stopWatching = () => {
      isStopped = true;
      disconnect();
      stopWatching = null;
    };
    try {
      const store = await openStore();
      const arrive = (entry) => {
        if (isLoading) setTimeout(arrive, 300, entry);
        else if (shownPage === 0) addToTop(entry);
      };
      disconnect = await store.watch(newestAt, arrive);
      if (isStopped) disconnect();
    } catch (error) {
      // Without the live connection, new entries still show after a reload.
      console.warn('Guestbook:', error);
      stopWatching = null;
    }
  };

  // ---------- Pictures ----------
  let image = '';
  let isShrinking = false;
  const setImage = (data) => {
    image = data;
    preview.hidden = !data;
    preview.querySelector('img').src = data || 'data:,';
    if (!data) imageBox.value = '';
  };

  // Redrawing a picture also drops what the camera saved with it, such as where it was taken.
  const shrink = async (file) => {
    const url = URL.createObjectURL(file);
    try {
      const picture = new Image();
      picture.src = url;
      await picture.decode();
      const { naturalWidth: width, naturalHeight: height } = picture;
      const canvas = document.createElement('canvas');
      for (let side = IMAGE_SIDE; side > 200; side *= 0.8) {
        const scale = Math.min(1, side / Math.max(width, height));
        canvas.width = Math.max(1, Math.round(width * scale));
        canvas.height = Math.max(1, Math.round(height * scale));
        const pen = canvas.getContext('2d');
        pen.fillStyle = '#fff';
        pen.fillRect(0, 0, canvas.width, canvas.height);
        pen.drawImage(picture, 0, 0, canvas.width, canvas.height);
        for (const quality of [0.85, 0.7, 0.55]) {
          const data = canvas.toDataURL('image/jpeg', quality);
          if (data.length <= IMAGE_LIMIT) return data;
        }
      }
      throw new Error('Too large');
    } finally {
      URL.revokeObjectURL(url);
    }
  };

  imageBox.addEventListener('change', async () => {
    const [file] = imageBox.files;
    if (!file) return;
    formNote.textContent = '';
    isShrinking = true;
    signButton.disabled = true;
    try {
      setImage(await shrink(file));
    } catch {
      setImage('');
      formNote.textContent = 'That image couldn’t be opened. Try a JPEG or PNG.';
    }
    isShrinking = false;
    signButton.disabled = false;
  });
  find('#guest-image-remove').addEventListener('click', () => {
    setImage('');
    imageBox.focus();
  });

  // ---------- Signing ----------
  // Unsent words are kept in this tab in case the page reloads.
  const DRAFT = 'guestbook-draft';
  try {
    const draft = JSON.parse(sessionStorage.getItem(DRAFT)) || {};
    nameBox.value = draft.name || '';
    messageBox.value = draft.text || '';
  } catch {}
  const keepDraft = () => {
    try {
      sessionStorage.setItem(DRAFT, JSON.stringify({ name: nameBox.value, text: messageBox.value }));
    } catch {}
  };
  form.addEventListener('input', keepDraft);

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (isShrinking || signButton.disabled) return;
    const entry = { name: nameBox.value.trim(), text: messageBox.value.trim(), image };
    if (!entry.name) {
      formNote.textContent = 'Add your name.';
      nameBox.focus();
      return;
    }
    if (!entry.text && !entry.image) {
      formNote.textContent = 'Add a message or an image.';
      messageBox.focus();
      return;
    }
    // People don't see this box, but programs that fill in every box do.
    if (find('#guest-website').value) return;

    signButton.disabled = true;
    formNote.textContent = 'Posting.';
    try {
      const store = await withTimeLimit(openStore());
      const saved = await withTimeLimit(store.add(entry));
      if (shownPage) {
        await showEntries(0);
      } else {
        addToTop(saved);
      }
      form.reset();
      setImage('');
      keepDraft();
      formNote.textContent = 'Posted.';
    } catch (error) {
      console.warn('Guestbook:', error);
      formNote.textContent = 'That didn’t post. Your entry is still here, so you can try again.';
    }
    signButton.disabled = false;
  });

  // Entries load the first time the page is opened, and new ones arrive for as long as it is open.
  const openPage = () => {
    viewer.close();
    if (!isOpen()) stopWatching?.();
    else if (isLoaded) watchForNew();
    else showEntries(0);
  };
  addEventListener('pagechange', openPage);
  openPage();
}
