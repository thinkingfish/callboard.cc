interface MarkdownPage {
  frontmatter: {
    title: string;
    description: string;
    order: number;
    date?: string | Date;
    feed?: boolean;
  };
}

const modules = import.meta.glob<MarkdownPage>('../pages/**/*.md');
const sources = import.meta.glob<string>('../pages/**/*.md', { query: '?raw', import: 'default', eager: true });

export async function getPages() {
  const pages = await Promise.all(Object.entries(modules).map(async ([path, load]) => {
    const { frontmatter } = await load();
    const slug = path.replace('../pages/', '').replace(/\.md$/, '');
    const url = slug === 'index' ? '/' : `/${slug}/`;
    return { ...frontmatter, slug, url, markdown: `/${slug}.md`, raw: sources[path] };
  }));
  return pages.sort((a, b) => a.order - b.order || a.slug.localeCompare(b.slug));
}
