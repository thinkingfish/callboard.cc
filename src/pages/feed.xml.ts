import rss from '@astrojs/rss';
import { getPages } from '../lib/pages';
import { licenseNotice, site } from '../lib/site';

const xmlText = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export async function GET() {
  const pages = (await getPages()).filter((page) => page.feed && page.date);
  return rss({
    title: site.title,
    description: site.description,
    site: site.url,
    customData: `<copyright>${xmlText(licenseNotice)}</copyright>`,
    items: pages.map((page) => ({
      title: page.title,
      description: page.description,
      link: page.url,
      pubDate: new Date(page.date!),
    })),
  });
}
