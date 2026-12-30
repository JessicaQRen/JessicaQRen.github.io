// Checks the site before it is published. A problem stops publishing, so the last good version stays up.
// While publishing on GitHub, or with --pages, it then makes the file for each page (pages.mjs).
// "node scripts/check.mjs --links" also opens every outside link; that runs weekly.
import { readFile, readdir } from 'node:fs/promises';
import { makePages } from './pages.mjs';
import { check, CONTENT_FILES, readAll } from '../admin/site-file.js';

const files = new Set(
  (await readdir('.', { recursive: true, withFileTypes: true }))
    .filter((entry) => entry.isFile())
    .map((entry) => `${entry.parentPath}/${entry.name}`.replace(/^\.\//, ''))
    .filter((file) => !/^(\.git|_site)\//.test(file)),
);
const content = {};
for (const path of CONTENT_FILES) if (files.has(path)) content[path] = await readFile(path, 'utf8');
const { problems, notes } = check(content, files);

for (const file of files) {
  if (!file.endsWith('.js') || file.startsWith('admin/')) continue;
  try {
    new Function(await readFile(file, 'utf8'));
  } catch (error) {
    problems.push(`${file} has a typing error: ${error.message}`);
  }
}

if (process.argv.includes('--links') && !problems.length) {
  const site = readAll(content);
  const pages = await Promise.all(
    ['index.html', 'projects/movies/movies.html'].map((file) => readFile(file, 'utf8')),
  );
  const links = new Set([
    ...Object.values(site.CONTACT).filter((link) => link.startsWith('https:')),
    ...site.THOUGHTS.flatMap(({ text }) =>
      [...text.matchAll(/\]\((https:[^)]+)\)/g)].map((match) => match[1]),
    ),
    ...site.PROJECTS.flatMap((project) => project.link?.url || []),
    ...pages.flatMap((page) => [...page.matchAll(/<a[^>]*href="(https?:[^"]+)"/g)].map((match) => match[1])),
  ]);
  for (const link of links) {
    // Some sites turn programs away, so only "not found" counts as broken
    const status = await fetch(link, { signal: AbortSignal.timeout(20000) }).then(
      (reply) => reply.status,
      (error) => (error.cause?.code === 'ENOTFOUND' ? 'address not found' : 0),
    );
    console.log(`${status || 'no answer'}  ${link}`);
    if ([404, 410, 'address not found'].includes(status)) problems.push(`Broken link (${status}): ${link}`);
  }
}

if ((process.env.GITHUB_ACTIONS || process.argv.includes('--pages')) && !problems.length)
  console.log(`${await makePages(readAll(content))} pages made`);

for (const note of notes) console.log(`Note: ${note}`);
for (const problem of problems) console.log(`::error::${problem}`);
console.log(problems.length ? `${problems.length} problem(s)` : 'No problems');
process.exitCode = problems.length ? 1 : 0;
