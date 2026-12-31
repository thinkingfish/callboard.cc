import { parse } from 'yaml';

/** A guide's front matter and body, for the scripts: the page gets both from Astro. */
export function parseGuide(source) {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n*([\s\S]*)$/.exec(source);
  if (!m) throw new Error('A guide needs front matter');
  return { frontmatter: parse(m[1]), body: m[2] };
}
