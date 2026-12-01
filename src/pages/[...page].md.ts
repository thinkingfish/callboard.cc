import { getPages } from '../lib/pages';

export async function getStaticPaths() {
  return (await getPages()).map((page) => ({ params: { page: page.slug }, props: { raw: page.raw } }));
}

export function GET({ props }: { props: { raw: string } }) {
  return new Response(props.raw, { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } });
}
