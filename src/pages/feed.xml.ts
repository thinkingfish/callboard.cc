import rss from '@astrojs/rss';
import { getPages } from '../lib/pages';
import { site } from '../lib/site';

export async function GET() {
  const pages = (await getPages()).filter((page) => page.feed && page.date);
  return rss({
    title: site.title,
    description: site.description,
    site: site.url,
    items: pages.map((page) => ({
      title: page.title,
      description: page.description,
      link: page.url,
      pubDate: new Date(page.date!),
    })),
  });
}
