// Counts visits. The admin page shows them under Visitors, and only Jessica can read them (firestore.rules).
// Does nothing until GUESTBOOK in content/settings.js is filled in, because both use the same Firebase project.
// Recorded: pages, times, how far down, outside links, ?from= in the address, the site the visitor came from,
// device, browser, system, screen and window size, dark mode, language, and time zone.
// Not recorded: IP address, name, or anything that would recognize the same person on another visit.
{
  const { projectId, apiKey } = GUESTBOOK;
  const isOn = projectId && apiKey;
  const isJessica = (() => {
    try {
      return Boolean(localStorage.getItem('skip-visits')); // Set by the admin page
    } catch {
      return false;
    }
  })();
  const isDeclined = navigator.globalPrivacyControl || navigator.doNotTrack === '1';

  if (isOn && !isJessica && !isDeclined && !navigator.webdriver) {
    const short = (text, length = 60) => String(text || '').slice(0, length);
    const agent = navigator.userAgent;
    const firstMatch = (list) => list.find(([, pattern]) => pattern.test(agent))?.[0] || 'Other';
    // Android phones say "Mobile" and Android tablets don't. An iPad can call itself a Mac.
    const isTablet =
      /iPad|Tablet/.test(agent) ||
      (/Android/.test(agent) && !/Mobile/.test(agent)) ||
      (/Mac/.test(agent) && navigator.maxTouchPoints > 1);

    const address = new URL(location.href);
    const from = short(address.searchParams.get('from'), 40);
    if (from) {
      // Taken out of the address, so a copied link doesn't carry it on
      address.searchParams.delete('from');
      history.replaceState(null, '', address);
    }
    const referrer = (() => {
      try {
        const { hostname } = new URL(document.referrer);
        return hostname === location.hostname ? '' : hostname.replace(/^www\./, '');
      } catch {
        return '';
      }
    })();

    // The same for the whole visit. The visit number lasts until the page is closed or reloaded.
    const visit = {
      visit: crypto.randomUUID(),
      from,
      referrer: short(referrer),
      device: isTablet ? 'Tablet' : /Mobi|Android/.test(agent) ? 'Phone' : 'Computer',
      browser: firstMatch([
        // Links opened inside an app
        ['Instagram', /Instagram/],
        ['Facebook', /FBAN|FBAV/],
        ['LinkedIn', /LinkedInApp/],
        ['Google app', /GSA\//],
        ['Edge', /Edg/],
        ['Opera', /OPR/],
        ['Samsung Internet', /SamsungBrowser/],
        ['Firefox', /Firefox|FxiOS/],
        ['Chrome', /Chrome|CriOS/],
        ['Safari', /Safari/],
        ['Inside an app', /AppleWebKit/],
      ]),
      system:
        isTablet && /Mac|iPad/.test(agent)
          ? 'iPadOS'
          : firstMatch([
              ['iOS', /iPhone|iPod/],
              ['Android', /Android/],
              ['Windows', /Windows/],
              ['macOS', /Mac/],
              ['ChromeOS', /CrOS/],
              ['Linux', /Linux/],
            ]),
      screen: `${screen.width} × ${screen.height}`,
      window: `${innerWidth} × ${innerHeight}`,
      theme: matchMedia('(prefers-color-scheme: dark)').matches ? 'Dark' : 'Light',
      language: short(navigator.language, 20),
      zone: short(Intl.DateTimeFormat().resolvedOptions().timeZone),
    };

    const root = `projects/${projectId}/databases/(default)/documents`;
    const send = (record) => {
      const fields = {};
      for (const [key, value] of Object.entries({ ...visit, ...record }))
        fields[key] = typeof value === 'number' ? { integerValue: value } : { stringValue: value };
      fetch(`https://firestore.googleapis.com/v1/${root}:commit?key=${apiKey}`, {
        method: 'POST',
        keepalive: true, // Finishes even if the page is closing
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          writes: [
            {
              update: { name: `${root}/visits/${crypto.randomUUID()}`, fields },
              updateTransforms: [{ fieldPath: 'at', setToServerValue: 'REQUEST_TIME' }],
              currentDocument: { exists: false },
            },
          ],
        }),
      }).catch(() => {});
    };

    const pageName = () => short(location.hash.slice(1) || location.pathname.slice(1) || 'home');
    let page = pageName();
    const seen = new Set(); // Pages opened in this visit
    let seconds = 0;
    let depth = 0;
    let since = null; // When the page last came into view, or null while it is out of view
    const measure = () => {
      if (document.visibilityState === 'visible') {
        const { scrollHeight } = document.documentElement;
        depth = Math.max(depth, Math.min(100, Math.round(((scrollY + innerHeight) / scrollHeight) * 100)));
      }
    };
    // A page can be left more than once, such as by changing tabs, so each record adds to the last
    const leave = () => {
      if (since !== null) seconds += (performance.now() - since) / 1000;
      since = null;
      const whole = Math.min(86400, Math.round(seconds));
      if (whole > 0) send({ kind: 'leave', page, to: '', seconds: whole, depth });
      seconds = 0;
    };
    const resume = (name) => {
      page = name;
      seconds = 0;
      depth = 0;
      since = document.visibilityState === 'visible' ? performance.now() : null;
      requestAnimationFrame(measure);
    };
    const open = (name = pageName()) => {
      resume(name);
      seen.add(name);
      send({ kind: 'open', page, to: '', seconds: 0, depth: 0 });
    };
    addEventListener('scroll', measure, { passive: true });
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') leave();
      else since = performance.now();
    });
    addEventListener('pagechange', () => {
      leave();
      open();
    });
    // The Now pop-up counts as a page. The page under it goes on afterward, without counting twice.
    const popup = document.querySelector('#now-popup');
    let under = 'home';
    new MutationObserver(() => {
      if (popup.open && page !== 'now') {
        under = page;
        leave();
        open('now');
      } else if (!popup.open && page === 'now') {
        leave();
        if (seen.has(under)) resume(under);
        else open(under);
      }
    }).observe(popup, { attributeFilter: ['open'] });
    // Outside links, without anything after "?"
    document.addEventListener('click', (event) => {
      const link = event.target.closest?.('a[href]');
      if (!link || !/^(https?|mailto):/.test(link.href) || link.hostname === location.hostname) return;
      const to = link.protocol === 'mailto:' ? 'Email' : link.hostname.replace(/^www\./, '') + link.pathname;
      send({ kind: 'click', page, to: short(to, 200), seconds: 0, depth: 0 });
    });
    open();
  }
}
