import { lerDb, entregar } from './_lib.js';

export async function GET(request) {
  const id = new URL(request.url).searchParams.get('a');
  const db = await lerDb();
  const album = db.albuns.find((x) => x.id === id);
  if (!album || !album.capa) return new Response('Sem capa', { status: 404 });
  return entregar(request, album.capa, { cache: 'public, max-age=300' });
}
