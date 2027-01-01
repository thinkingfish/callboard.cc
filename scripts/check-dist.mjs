import { readFile, readdir, stat } from 'node:fs/promises';
import { resolve, relative, join } from 'node:path';
import assert from 'node:assert/strict';
import { NAME_PATTERNS } from '../src/lib/guides.ts';
import { parseGuide } from './guide-file.mjs';

const root = resolve('dist');
const origin = 'https://callboard.cc';
const contentLicense = 'https://creativecommons.org/licenses/by/4.0/';
const read = (path) => readFile(path, 'utf8');
const stripFrontmatter = (source) => source.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n*/, '');

async function walk(directory) {
  let entries;
  try {
    entries = await readdir(directory, { withFileTypes: true });
  } catch {
    return [];
  }
  return (await Promise.all(entries.map((entry) => entry.isDirectory()
    ? walk(join(directory, entry.name))
    : [join(directory, entry.name)]))).flat();
}
const decode = (text) => text.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
async function target(pathname) {
  const path = resolve(root, `.${decodeURIComponent(pathname)}`);
  assert(path === root || path.startsWith(`${root}/`), `Path escapes dist: ${pathname}`);
  try {
    const info = await stat(path);
    return info.isDirectory() ? join(path, 'index.html') : path;
  } catch {
    return join(path, 'index.html');
  }
}
const guidePolicy = "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src 'none'; form-action 'none'; base-uri 'none'";
const files = await walk(root);
const html = files.filter((file) => file.endsWith('.html'));
let links = 0;
for (const file of html) {
  const content = await read(file);
  const route = '/' + relative(root, file).replace(/index\.html$/, '');
  // Only a guide has a script: the one file, under a policy that comes before anything it governs.
  const scripts = content.match(/<script\b[\s\S]*?<\/script>/gi) ?? [];
  if (route.startsWith('/guides/')) {
    assert.deepEqual(scripts, ['<script type="module" src="/guide.js"></script>'], `A guide loads guide.js and no other script: ${file}`);
    const policy = `<meta http-equiv="Content-Security-Policy" content="${guidePolicy}">`;
    assert.equal(decode(content).split(policy).length, 2, `Missing or changed content policy: ${file}`);
    assert(decode(content).indexOf(policy) < content.search(/<(?:link|script|img|style|base)\b/i), `The content policy must come before anything the page loads: ${file}`);
    assert(!/<style\b|\sstyle=|\son\w+=/i.test(content), `Inline style or handler, which the content policy blocks: ${file}`);
  } else {
    assert.deepEqual(scripts, [], `Unexpected client-side script: ${file}`);
  }
  assert(!/<script\b/i.test(content.replace(/<script\b[\s\S]*?<\/script>/gi, '')), `Unclosed script: ${file}`);
  assert(content.includes(`rel="license" href="${contentLicense}"`), `Missing CC BY 4.0 notice: ${file}`);
  for (const match of content.matchAll(/\b(?:href|src)="([^"]+)"/g)) {
    const url = new URL(decode(match[1]), origin + route);
    if (url.origin !== origin) continue;
    const destination = await target(url.pathname);
    const body = await read(destination).catch(() => assert.fail(`Broken link in ${relative(root, file)}: ${match[1]}`));
    if (url.hash && destination.endsWith('.html')) {
      const ids = [...body.matchAll(/\bid="([^"]+)"/g)].map((m) => decode(m[1]));
      assert(ids.includes(decodeURIComponent(url.hash.slice(1))), `Missing fragment: ${match[1]} in ${file}`);
    }
    links++;
  }
}

const pageSources = (await walk(resolve('src/pages'))).filter((file) => file.endsWith('.md'));
const companionSources = (await walk(resolve('src/markdown'))).filter((file) => file.endsWith('.md'));
const guideSources = (await walk(resolve('src/guides'))).filter((file) => file.endsWith('.md'));
const bySlug = new Map();
for (const file of guideSources) bySlug.set(relative(resolve('src'), file).replace(/\.md$/, ''), file);
for (const file of pageSources) {
  bySlug.set(relative(resolve('src/pages'), file).replace(/\.md$/, ''), file);
}
for (const file of companionSources) {
  bySlug.set(relative(resolve('src/markdown'), file).replace(/\.md$/, ''), file);
}

const pages = await Promise.all([...bySlug.entries()].map(async ([slug, file]) => {
  const full = await read(file);
  const order = Number(full.match(/^order:\s*(\d+)\s*$/m)?.[1]);
  assert(Number.isFinite(order), `Reading order required: ${file}`);
  return { raw: stripFrontmatter(full), slug, order };
}));
pages.sort((a, b) => a.order - b.order || a.slug.localeCompare(b.slug));
const llms = await read(join(root, 'llms.txt'));
assert(llms.includes(contentLicense), 'Missing CC BY 4.0 notice in llms.txt');
let previous = -1;
for (const page of pages) {
  const publishedMd = await read(join(root, `${page.slug}.md`));
  assert.equal(publishedMd, page.raw, `Markdown differs: ${page.slug}`);
  assert(!/<(?:div|section|article|span)\b/i.test(publishedMd), `HTML layout markup found in Markdown export: ${page.slug}`);
  const route = page.slug === 'index' ? '/' : `/${page.slug}/`;
  const pageHtml = await read(await target(route));
  assert(pageHtml.includes(`type="text/markdown" href="/${page.slug}.md"`), `Missing Markdown alternate: ${route}`);
  const position = llms.indexOf(`${origin}/${page.slug}.md`);
  assert(position > previous, `Missing or unordered llms entry: ${page.slug}`);
  previous = position;
}

// guide.js sends nothing and goes nowhere. The policy enforces most of that; this names the rest, and is a
// warning for whoever edits the script, not proof.
const guideScript = await read(join(root, 'guide.js'));
const code = guideScript.replace(/^\s*\/\/.*$/gm, '');
for (const word of ['fetch', 'XMLHttpRequest', 'sendBeacon', 'WebSocket', 'EventSource', 'WebTransport', 'RTCPeerConnection', 'import', 'location', 'open', 'submit', 'cookie', 'eval', 'Function', 'innerHTML', 'src', 'href']) {
  assert(!new RegExp(`\\b${word}\\b`).test(code), `guide.js must not use ${word}`);
}
for (const pattern of Object.values(NAME_PATTERNS)) {
  assert(guideScript.replaceAll('\\/', '/').includes(`/${pattern}/`), `guide.js and src/lib/guides.ts disagree on what a field accepts: ${pattern}`);
}
const css = (await Promise.all(files.filter((file) => file.endsWith('.css')).map(read))).join('\n');
for (const file of guideSources) {
  const slug = relative(resolve('src'), file).replace(/\.md$/, '');
  const page = await read(await target(`/${slug}/`));
  const { frontmatter, body } = parseGuide(await read(file));
  for (const c of frontmatter.choices) for (const o of c.options) {
    const id = `${c.id}-${o.id}`;
    assert(page.includes(`id="${id}"`), `Missing answer ${id}: ${slug}`);
    assert(css.includes(`#${id}:checked`), `guide.css has no rule for the answer ${id}`);
    assert(body.includes(c.label), `The Markdown copy does not ask: ${c.label}`);
  }
  for (const n of frontmatter.names) {
    assert(new RegExp(NAME_PATTERNS[n.kind]).test(n.example), `The example breaks its own rule: ${n.example}`);
    assert(body.includes(`- ${n.label}: \`${n.example}\``), `The Markdown copy does not list the name: ${n.label}`);
    assert(page.includes(`data-name="${n.id}" data-form=`), `The page never uses the name: ${n.label}`);
  }
  assert(!/<!--\s*(if:|end|fixes|text only|by hand)/.test(page), `A part marker is left in the page: ${slug}`);
  for (const [sha] of body.matchAll(/\b[0-9a-f]{40}\b/g)) assert.equal(sha, frontmatter.callboard, `${slug} names another Callboard commit than its front matter`);
}
const [licenseNotice, ...fullText] = (await read(join(root, 'llms-full.txt'))).split('\n\n---\n\n');
assert(licenseNotice.includes(contentLicense), 'llms-full.txt must open with the CC BY 4.0 notice');
assert.equal(fullText.join('\n\n---\n\n'), pages.map((page) => page.raw).join('\n\n---\n\n'));
assert((await read(join(root, '404.html'))).includes('Page not found.'));
const feed = await read(join(root, 'feed.xml'));
assert(feed.includes('<rss') && feed.includes('<item>'), 'RSS must contain a piece');
assert(/<copyright>[^<]*creativecommons\.org\/licenses\/by\/4\.0\/[^<]*<\/copyright>/.test(feed), 'RSS must carry the CC BY 4.0 notice');
const sitemapIndex = await read(join(root, 'sitemap-index.xml'));
assert(sitemapIndex.includes('<sitemapindex'), 'Missing sitemap index');
for (const file of files.filter((file) => /sitemap.*\.xml$/.test(file))) {
  for (const match of (await read(file)).matchAll(/<loc>([^<]+)<\/loc>/g)) {
    const url = new URL(decode(match[1]));
    assert(!/\.(md|txt)$/.test(url.pathname), 'Non-HTML content in sitemap');
    await read(await target(url.pathname));
  }
}
assert.equal(await read(join(root, 'managed-workspace.svg')), await read(resolve('illustrations/managed-workspace.svg')), 'Served SVG differs from illustrations/managed-workspace.svg');
const headers = await read(join(root, '_headers'));
assert(headers.includes('text/markdown'), 'Cloudflare Markdown MIME type missing');
assert(!files.some((file) => file.endsWith('/CNAME')), 'Unexpected CNAME');
assert(!files.some((file) => file.includes('/drafts/')), 'Drafts must not be published');
console.log(`Checked ${html.length} HTML pages, ${links} local links/assets, ${pages.length} clean Markdown exports, llms files, RSS, sitemap, 404, and license notices.`);
