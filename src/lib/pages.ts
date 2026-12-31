interface PageFrontmatter {
  title: string;
  description: string;
  order: number;
  date?: string | Date;
  feed?: boolean;
}

interface MarkdownModule {
  frontmatter: PageFrontmatter;
}

const pageModules = import.meta.glob<MarkdownModule>('../pages/**/*.md');
const pageSources = import.meta.glob<string>('../pages/**/*.md', { query: '?raw', import: 'default', eager: true });
const companionModules = import.meta.glob<MarkdownModule>('../markdown/**/*.md');
const companionSources = import.meta.glob<string>('../markdown/**/*.md', { query: '?raw', import: 'default', eager: true });
const guideModules = import.meta.glob<MarkdownModule>('../guides/*.md');
const guideSources = import.meta.glob<string>('../guides/*.md', { query: '?raw', import: 'default', eager: true });

export function stripFrontmatter(source: string): string {
  return source.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n*/, '');
}

export async function getPages() {
  const entries = new Map<string, { load: () => Promise<MarkdownModule>; raw: string }>();

  for (const [path, load] of Object.entries(pageModules)) {
    const slug = path.replace('../pages/', '').replace(/\.md$/, '');
    entries.set(slug, { load, raw: stripFrontmatter(pageSources[path]) });
  }

  for (const [path, load] of Object.entries(companionModules)) {
    const slug = path.replace('../markdown/', '').replace(/\.md$/, '');
    entries.set(slug, { load, raw: stripFrontmatter(companionSources[path]) });
  }

  for (const [path, load] of Object.entries(guideModules)) {
    const slug = path.replace('../', '').replace(/\.md$/, '');
    entries.set(slug, { load, raw: stripFrontmatter(guideSources[path]) });
  }

  const pages = await Promise.all(
    [...entries.entries()].map(async ([slug, { load, raw }]) => {
      const { frontmatter } = await load();
      const url = slug === 'index' ? '/' : `/${slug}/`;
      return { ...frontmatter, slug, url, markdown: `/${slug}.md`, raw };
    }),
  );

  return pages.sort((a, b) => a.order - b.order || a.slug.localeCompare(b.slug));
}
