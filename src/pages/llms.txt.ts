import { getPages } from '../lib/pages';
import { licenseNotice, site } from '../lib/site';

export async function GET() {
  const pages = await getPages();
  const links = pages.map((page) => `- [${page.title}](${new URL(page.markdown, site.url)}): ${page.description}`);
  const text = `# ${site.title}\n\n> ${site.description}\n\n${licenseNotice}\n\n## Pages\n\n${links.join('\n')}\n\n## Optional\n\n- [Full text](${site.url}/llms-full.txt): All pages in reading order.\n- [Source code](${site.repository}): Callboard's implementation and design notes.\n`;
  return new Response(text, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
