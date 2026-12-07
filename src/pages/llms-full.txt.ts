import { getPages } from '../lib/pages';
import { licenseNotice } from '../lib/site';

export async function GET() {
  const pages = (await getPages()).map((page) => page.raw);
  return new Response([licenseNotice, ...pages].join('\n\n---\n\n'), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
