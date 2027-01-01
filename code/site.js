// Fills the pages from the content folder, and shows the page named in the address (/art, /dreamai2, ...).
// The Guestbook, the puzzles and the large projects have their own files.
{
  const find = (selector) => document.querySelector(selector);
  const findAll = (selector) => [...document.querySelectorAll(selector)];
  const SAFE = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
  const escapeHtml = (text) => String(text).replace(/[&<>"]/g, (c) => SAFE[c]);
  const lines = (text) => text.trim().split('\n').filter(Boolean);
  // The same test as in phone.css: a narrow window, or a phone on its side
  const isPhone = () => matchMedia('(max-width: 700px), (max-height: 500px) and (pointer: coarse)').matches;

  // ---------- Addresses ----------
  // Every page is index.html: scripts/pages.mjs makes a copy for each address, and this file shows the right part.
  // The parts of the hour project keep a # (/hours#sleep), because they are places on one page.
  const PARTS = findAll('.part-links a').map((a) => a.hash.slice(1));
  const isPage = (name) => Boolean(PAGES[name]) || [...PROJECTS, ...THOUGHTS].some(({ id }) => id === name);
  const addressOf = (name) => (name === 'home' ? '/' : PARTS.includes(name) ? `/hours#${name}` : `/${name}`);
  // "media" for /media, /media/ and /media.html, and "home" for the front page
  const pageAt = (path) => path.replace(/^\/|(\/|\.html|\/index\.html)$/g, '').replace(/^(index)?$/, 'home');

  // Links sent before December 30, 2026 look like /#media, and still work. This also drops a slash at the end.
  const tidyAddress = () => {
    const name = location.hash.slice(1);
    const isOld =
      name === 'home' || isPage(name) || (PARTS.includes(name) && pageAt(location.pathname) !== 'hours');
    const tidy = isOld ? addressOf(name) : addressOf(pageAt(location.pathname)) + location.hash;
    const [path, hash = ''] = tidy.split('#');
    const address = path + location.search + (hash && `#${hash}`);
    if (address !== location.pathname + location.search + location.hash)
      history.replaceState(history.state, '', address);
  };
  tidyAddress(); // First, because the pictures below are found from the address

  // [words](#page) or [words](https://...) becomes a link.
  const withLinks = (text) =>
    escapeHtml(text).replace(
      /\[([^\]]+)\]\((?:#([\w-]+)|(https:\/\/[^\s)]+))\)/g,
      (_, words, page, url) => `<a href="${url || addressOf(page)}">${words}</a>`,
    );

  // One paragraph per line; lines that start with "- " become a list, and "# " starts a heading.
  const paragraphs = (text) =>
    lines(text)
      .map((line) => {
        if (line.startsWith('- ')) return `<li>${withLinks(line.slice(2))}</li>`;
        if (line.startsWith('# ')) return `<h2>${withLinks(line.slice(2))}</h2>`;
        return `<p>${withLinks(line)}</p>`;
      })
      .join('')
      .replace(/(<li>.*?<\/li>)(?!<li>)/g, '<ul>$1</ul>');

  // ---------- Résumé ----------
  const emailAddress = CONTACT.email.replace(' [at] ', '@').replaceAll(' [dot] ', '.');

  const resumeBody = (text) => {
    let html = '';
    let inList = false;
    for (const line of lines(text)) {
      const isBullet = line.startsWith('- ');
      if (isBullet !== inList) {
        html += isBullet ? '<ul>' : '</ul>';
        inList = isBullet;
      }
      if (isBullet) {
        html += `<li>${escapeHtml(line.slice(2))}</li>`;
      } else if (line.startsWith('## ')) {
        const [title, dates] = line.slice(3).split(' | ');
        html += `<div class="dated-row"><h4>${escapeHtml(title)}</h4><span>${escapeHtml(dates)}</span></div>`;
      } else if (line.startsWith('# ')) {
        html += `<h3>${escapeHtml(line.slice(2))}</h3>`;
      } else {
        html += `<p>${escapeHtml(line)}</p>`;
      }
    }
    return html;
  };

  find('#resume').innerHTML = `
    <header>
      <h2>${escapeHtml(RESUME.name)}</h2>
    </header>
    ${resumeBody(RESUME.text)}`;

  // Select the résumé to enlarge it; select it again or press Escape to close it.
  const sheet = find('#sheet');
  const isLarge = () => sheet.classList.contains('big');
  const enlarge = (on) => {
    sheet.classList.toggle('big', on);
    sheet.title = on ? 'Select to close' : 'Select to enlarge';
    sheet.scrollTop = 0;
  };
  sheet.addEventListener('click', (event) => {
    const isReading = event.target.closest('a') || String(getSelection());
    if (!isReading && (!isPhone() || isLarge())) enlarge(!isLarge());
  });
  addEventListener('keydown', (event) => {
    if (event.key === 'Escape') enlarge(false);
    if (event.key === 'Enter' && event.target === sheet) enlarge(!isLarge());
  });

  // ---------- Lists ----------
  const link = (item) => `<a href="${addressOf(item.id)}">${escapeHtml(item.title)}</a>`;
  const listItem = (item) =>
    `<div><h2>${link(item)}</h2>${item.date ? `<span class="meta">${escapeHtml(item.date)}</span>` : ''}${item.line ? `<p>${escapeHtml(item.line)}</p>` : ''}</div>`;

  for (const section of ['research', 'projects']) {
    const projects = PROJECTS.filter((project) => project.section === section);
    find(`[data-links-to="${section}"]`).innerHTML = projects.map((p) => `<li>${link(p)}</li>`).join('');
    find(`[data-list="${section}"]`).innerHTML = projects.map(listItem).join('');
  }

  // ---------- Art ----------
  const caption = (work) =>
    `<b>${escapeHtml(work.title)}</b>, ${escapeHtml(work.medium)}, ${escapeHtml(work.year)}`;
  const works = ART.filter((work) => !work.hidden);
  const figure = (work, i) =>
    `<figure><button type="button" data-work="${i}" aria-label="Enlarge ${escapeHtml(work.title)}"><img src="${escapeHtml(work.file)}" alt="${escapeHtml(work.alt)}" loading="lazy"></button><figcaption>${caption(work)}</figcaption></figure>`;
  const figures = works.map(figure);
  // The first three works share a block, and the rest hang in four columns, both laid out in art.css.
  const columns = [[], [], [], []];
  for (const [i, work] of works.entries()) {
    if (i < 3) continue;
    const shortest = columns.reduce((a, b) => (b.length < a.length ? b : a));
    (columns[work.column - 1] || shortest).push(figures[i]);
  }
  find('#works').innerHTML = figures.length
    ? `<div class="lead">${figures.slice(0, 3).join('')}</div>
       <div class="wall">${columns.map((column) => `<div>${column.join('')}</div>`).join('')}</div>`
    : '<p>Nothing here yet.</p>';
  // Each picture keeps its own proportions.
  for (const image of findAll('#works img')) {
    const fit = () =>
      image.closest('figure').style.setProperty('--ratio', image.naturalWidth / image.naturalHeight);
    if (image.naturalWidth) fit();
    else image.addEventListener('load', fit);
  }
  // Select a picture to enlarge it. Select it again or press Escape to close it; the arrow keys change it.
  // On phones there are buttons for that, and a picture that is wider than tall fills the height and scrolls sideways.
  const viewer = find('#work-viewer');
  let shown = null; // null while the poster is open
  const showPicture = (file, alt, words, buttons) => {
    viewer.innerHTML = `<div class="picture"><img src="${escapeHtml(file)}" alt="${escapeHtml(alt)}"></div>
      <p>${words}</p>
      <div class="viewer-buttons only-phone">${buttons}</div>`;
    const image = viewer.querySelector('img');
    const fit = () => {
      const ratio = image.naturalWidth / image.naturalHeight;
      image.style.setProperty('--ratio', ratio);
      image.classList.toggle('wide', ratio > 1.2);
    };
    if (image.naturalWidth) fit();
    else image.addEventListener('load', fit);
  };
  const CLOSE = '<button type="button">Close</button>';
  const showWork = (i) => {
    shown = (i + works.length) % works.length;
    const work = works[shown];
    showPicture(
      work.file,
      work.alt,
      caption(work),
      `<button type="button" data-step="-1">Previous</button>${CLOSE}<button type="button" data-step="1">Next</button>`,
    );
  };
  find('#works').addEventListener('click', (event) => {
    const button = event.target.closest('[data-work]');
    if (!button) return;
    showWork(Number(button.dataset.work));
    viewer.showModal();
  });
  viewer.addEventListener('click', (event) => {
    const step = event.target.closest('[data-step]')?.dataset.step;
    if (step) showWork(shown + Number(step));
    else viewer.close();
  });
  viewer.addEventListener('keydown', (event) => {
    if (shown === null) return;
    if (event.key === 'ArrowRight') showWork(shown + 1);
    if (event.key === 'ArrowLeft') showWork(shown - 1);
  });

  find('#posts').innerHTML = THOUGHTS.map(listItem).join('') || '<p>Nothing here yet.</p>';

  // ---------- Now ----------
  for (const place of findAll('[data-now-date]')) place.textContent = NOW.date;
  for (const part of NOW.text.trim().split(/^# /m).filter(Boolean)) {
    const [heading, ...rest] = lines(part);
    if (!rest.length) continue;
    find('#now-text').innerHTML +=
      `<div><dt>${escapeHtml(heading)}</dt><dd>${paragraphs(rest.join('\n'))}</dd></div>`;
  }

  // Now links open a pop-up over the current page. Escape or a click outside closes it.
  const popup = find('#now-popup');
  const isOutside = (event) => {
    const box = popup.getBoundingClientRect();
    return (
      event.clientX < box.left ||
      event.clientX > box.right ||
      event.clientY < box.top ||
      event.clientY > box.bottom
    );
  };
  // While it is open, the address ends in /now. Closing it, or going back, returns to the page's own address.
  const isNow = () => pageAt(location.pathname) === 'now';
  const openNow = () => {
    popup.showModal();
    history.pushState({ isOverPage: true }, '', '/now');
  };
  popup.addEventListener('close', () => {
    if (!isNow()) return;
    if (history.state?.isOverPage) history.back();
    else history.replaceState(null, '', '/');
  });
  document.addEventListener('click', (event) => {
    if (event.target === popup && isOutside(event)) popup.close();
  });

  // ---------- Media Consumed ----------
  const withoutSeason = (title) => title.replace(/ S[\d.]+$/, '');
  const coverFile = (title) => COVERS[title] || COVERS[withoutSeason(title)];
  const recommended = new Set(RECOMMENDED.split(';').map((title) => title.trim()));
  const isRecommended = (title) => recommended.has(title) || recommended.has(withoutSeason(title));
  const mediaItem = (entry, label) => {
    const [, title, note] = entry.match(/^(.*?)(?: \((again|unfinished)\))?$/);
    const file = coverFile(title);
    // Bold for reconsumed, italics for unfinished
    const tag = { again: 'strong', unfinished: 'em' }[note];
    // (book) and (movie) only tell the covers apart, so they are not shown
    const shown = escapeHtml(title.replace(/ \((book|movie)\)$/, '').replaceAll("'", '’'));
    const name = tag ? `<${tag}>${shown}</${tag}>` : shown;
    const cover = file
      ? `<img src="${escapeHtml(file)}" alt="" loading="lazy"><span>${name}</span>`
      : `<div class="missing"><b>Missing poster</b><span>${name}</span></div>`;
    const box = isRecommended(title) ? 'item recommended' : 'item';
    return `<li><b class="kind">${label}</b><div class="${box}">${cover}</div></li>`;
  };
  const counted = { Books: new Set(), Films: new Set(), TV: new Set() };
  let months = '';
  for (const month of MEDIA.trim().split(/^# /m).filter(Boolean)) {
    const [name, ...rows] = lines(month);
    let items = '';
    for (const row of rows) {
      const kind = row.slice(0, row.indexOf(': '));
      const titles = row.slice(kind.length + 2);
      for (const title of titles.split('; '))
        counted[kind]?.add(title.replace(/ \((again|unfinished)\)$/, ''));
      // Books, films and TV follow each other on the same line, and the first of each kind is labeled
      items += titles
        .split('; ')
        .map((entry, i) => mediaItem(entry, i ? '' : kind))
        .join('');
    }
    months += `<div class="month"><h2>${escapeHtml(name)}</h2><ul class="covers">${items}</ul></div>`;
  }
  find('#months').innerHTML = months;
  // On phones, a button for each month. The year is added once the list covers more than one.
  const monthNames = findAll('#months h2').map((h2) => h2.textContent.split(' '));
  const years = new Set(monthNames.map(([, year]) => year));
  find('#month-links').innerHTML = monthNames
    .map(([month, year], i) => {
      const label = month.slice(0, 3) + (years.size > 1 ? ` ’${year.slice(2)}` : '');
      return `<button type="button" data-month="${i}" aria-label="${month} ${year}">${label}</button>`;
    })
    .join('');
  find('#month-links').addEventListener('click', (event) => {
    const button = event.target.closest('[data-month]');
    if (button) findAll('#months .month')[button.dataset.month].scrollIntoView();
  });
  // Every item is as tall as the one with the longest title, so all rows match
  const fitItems = () => {
    const heights = findAll('.covers .item').map(
      (item) => item.querySelector('span').getBoundingClientRect().bottom - item.getBoundingClientRect().top,
    );
    find('#months').style.setProperty('--item-height', `${Math.ceil(Math.max(0, ...heights)) + 3}px`);
  };
  new ResizeObserver(fitItems).observe(find('#months'));
  find('#media-count').textContent =
    `${counted.Books.size} books, ${counted.Films.size} films, and ${counted.TV.size} TV shows or seasons, through ${MEDIA_THROUGH}. I recommend the ones in a red box. Bold means reconsumed, and italics mean unfinished (as of now).`;

  // ---------- Contact links ----------
  for (const list of findAll('[data-reach]')) {
    list.innerHTML = `
      <li><a href="${CONTACT.linkedin}" target="_blank" rel="noopener">LinkedIn</a></li>
      <li><a href="${CONTACT.github}" target="_blank" rel="noopener">GitHub</a></li>
      <li><a href="${CONTACT.letterboxd}" target="_blank" rel="noopener">Letterboxd</a></li>
      <li><a href="${CONTACT.instagram}" target="_blank" rel="noopener">Instagram</a></li>
      <li><a href="mailto:${emailAddress}" target="_blank" rel="noopener">Email</a></li>`;
  }

  // ---------- Pages ----------
  // squares.js also calls this once everything has its final height.
  window.scrollToPart = () => {
    const part = location.hash.slice(1);
    if (pageName === 'hours' && PARTS.includes(part)) document.getElementById('s-' + part).scrollIntoView();
  };

  const posterImage = ({ small, large, alt }) =>
    `<img class="poster" src="${escapeHtml(large)}" srcset="${escapeHtml(small)} 2600w, ${escapeHtml(large)} 5200w" sizes="94vw" width="5200" height="3467" alt="${escapeHtml(alt)}">`;

  const showProject = (project) => {
    find('#project').innerHTML = `
      <div class="project-header"><div class="w">
        <div>
          <p class="meta">${escapeHtml(project.date)}</p>
          <h1 tabindex="-1"${project.title.length > 45 ? ' class="long"' : ''}>${escapeHtml(project.title)}</h1>
          <p>${escapeHtml(project.line)}</p>
          ${project.link ? `<p class="paper"><a href="${escapeHtml(project.link.url)}" target="_blank" rel="noopener">${escapeHtml(project.link.text)}</a></p>` : ''}
        </div>
        ${project.art ? `<img class="art" src="${escapeHtml(project.art)}" alt="">` : ''}
      </div></div>
      ${project.poster ? posterImage(project.poster) : ''}
      ${project.poster ? '<p class="enlarge-poster only-phone"><button type="button" class="btn">Enlarge the poster</button></p>' : ''}
      ${project.text ? `<div class="w text">${paragraphs(project.text)}</div>` : ''}`;
  };

  // On phones, the poster opens at a size that can be read, and scrolls
  find('#project').addEventListener('click', (event) => {
    if (!isPhone() || !event.target.closest('.poster, .enlarge-poster button')) return;
    const { poster } = PROJECTS.find(({ id }) => id === pageName);
    shown = null;
    showPicture(poster.small, poster.alt, '', CLOSE);
    viewer.querySelector('img').classList.add('poster-picture');
    viewer.showModal();
  });

  const showThought = (thought) => {
    find('#post').innerHTML =
      `<h1 tabindex="-1">${escapeHtml(thought.title)}</h1>${thought.date ? `<p class="meta">${escapeHtml(thought.date)}</p>` : ''}${paragraphs(thought.text)}`;
  };

  let pageName; // The page on screen, which stays the same under the Now pop-up
  // For the files that have a page of their own. It doesn't count while the Now pop-up covers it.
  window.isOnPage = (name) => pageName === name && !popup.open;

  const showPage = (name, isFirst) => {
    pageName = name;
    const project = PROJECTS.find((p) => p.id === name && (p.text || p.poster));
    const thought = THOUGHTS.find((t) => t.id === name);

    let page = isPage(name) ? name : 'home';
    let tab = '';
    if (project) {
      page = 'project';
      tab = project.section;
      showProject(project);
    } else if (thought) {
      page = 'post';
      tab = 'personal';
      showThought(thought);
    } else if (['research', 'projects'].includes(page)) {
      tab = page;
    } else if (['hours', 'mostly-movies'].includes(page)) {
      tab = 'projects';
    } else if (page !== 'home') {
      tab = 'personal';
    }

    enlarge(false);
    popup.close();
    viewer.close();
    find('#slot').innerHTML =
      page === 'mostly-movies'
        ? '<iframe id="frame" title="Mostly Movies" src="projects/movies/movies.html"></iframe>'
        : '';
    for (const section of findAll('[data-page]')) section.hidden = section.dataset.page !== page;
    document.body.classList.toggle('night', page === 'hours');
    document.body.classList.toggle('starry', page === 'guestbook');
    for (const bar of findAll('.top, .foot')) bar.hidden = page === 'home';
    measureHeader();
    for (const a of findAll('.top nav a')) {
      if (a.pathname === '/' + tab) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    }
    const { title } =
      [...PROJECTS, ...THOUGHTS].find(({ id }) => id === page || id === name) || PAGES[page] || {};
    document.title = title ? `${title} | Jessica Q. Ren` : 'Jessica Q. Ren';

    if (!isFirst) {
      scrollTo(0, 0);
      find(`[data-page="${page}"] h1`)?.focus({ preventScroll: true });
    }
    scrollToPart();
  };
  // The pinned header's height, for everything that sticks below it
  const header = find('.top');
  const measureHeader = () => {
    // On phones, the hour project's header isn't pinned
    const isPinned = getComputedStyle(header).position === 'sticky';
    document.documentElement.style.setProperty('--top', (isPinned ? header.offsetHeight : 0) + 'px');
  };
  new ResizeObserver(measureHeader).observe(header);

  // Shows whatever the address names. The other files listen for "pagechange".
  let place; // The page and part on screen, which stay the same under the Now pop-up
  const followAddress = (isFirst) => {
    tidyAddress();
    if (isNow()) {
      if (isFirst) showPage('home', true);
      place ??= 'home';
      if (!popup.open) popup.showModal();
      return;
    }
    popup.close();
    const name = pageAt(location.pathname);
    const newPlace = name + location.hash;
    if (newPlace === place) return;
    place = newPlace;
    if (name === pageName) scrollToPart();
    else showPage(name, isFirst);
    if (!isFirst) dispatchEvent(new Event('pagechange'));
  };

  // A link to a page of this site changes the address without loading everything again. Links that open a new tab,
  // and links to a part of the page on screen, are left to the browser.
  document.addEventListener('click', (event) => {
    const a = event.target.closest('a[href]');
    if (!a || event.defaultPrevented || event.button || a.target || a.origin !== location.origin) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const name = pageAt(a.pathname);
    if (a.getAttribute('href').startsWith('#') || !(name === 'home' || isPage(name))) return;
    event.preventDefault();
    if (name === 'now') {
      if (!popup.open) openNow();
      return;
    }
    if (a.href !== location.href) history.pushState(null, '', a.href);
    followAddress(false);
  });
  addEventListener('popstate', () => followAddress(false));
  addEventListener('hashchange', () => followAddress(false));
  followAddress(true);
}
