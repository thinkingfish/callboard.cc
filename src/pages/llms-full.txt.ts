import { getPages } from '../lib/pages';

export async function GET() {
  return new Response((await getPages()).map((page) => page.raw).join('\n\n---\n\n'), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
