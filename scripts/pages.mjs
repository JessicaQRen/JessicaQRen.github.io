// Makes a file for each page, so that opening or reloading its address works (/media is media.html). Each one is
// index.html with that page's own title and description. check.mjs runs this while publishing; the files are not
// kept in the repository. A page that shares its name with a folder (/art) goes inside it, as index.html.
import { existsSync } from 'node:fs';
import { readFile, writeFile } from 'node:fs/promises';

const escapeHtml = (text) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');

export const makePages = async ({ PROJECTS, THOUGHTS }) => {
  const PAGES = new Function(`${await readFile('content/pages.js', 'utf8')}; return PAGES;`)();
  const home = await readFile('index.html', 'utf8');
  const usual = home.match(/name="description"\s+content="([^"]*)"/)[1];
  const pages = [
    ...Object.entries(PAGES).map(([id, page]) => ({ id, ...page })),
    ...[...PROJECTS, ...THOUGHTS].map(({ id, title, line }) => ({ id, title, description: line })),
  ];
  for (const { id, title, description } of pages) {
    const name = escapeHtml(`${title} | Jessica Q. Ren`);
    const about = description ? escapeHtml(description) : usual;
    let html = home
      .replace(/<title>.*?<\/title>/, () => `<title>${name}</title>`)
      .replace(/(name="description"\s+content=")[^"]*/, (_, start) => start + about)
      .replace(/(property="og:title" content=")[^"]*/, (_, start) => start + name)
      .replace(/(property="og:description"\s+content=")[^"]*/, (_, start) => start + about)
      // From the top of the site, because some of these files are in folders
      .replace(/(href|src)="(code|content|projects)\//g, '$1="/$2/');
    // Starts on the page itself, not on the front page. site.js fills in the rest.
    if (id !== 'now')
      html = html
        .replace('data-page="home"', 'data-page="home" hidden')
        .replace(`data-page="${id}" hidden`, `data-page="${id}"`);
    await writeFile(existsSync(id) ? `${id}/index.html` : `${id}.html`, html);
  }
  return pages.length;
};
