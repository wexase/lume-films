import { lerDb, entregar, verificar, ehAdmin } from './_lib.js';

export async function GET(request) {
  const q = new URL(request.url).searchParams;
  const a = q.get('a');
  const tk = verificar(q.get('t'));
  if (!(ehAdmin(request) || (tk && tk.a === a))) return new Response('Acesso negado', { status: 403 });
  const db = await lerDb();
  const album = db.albuns.find((x) => x.id === a);
  const f = album?.arquivos.find((x) => x.id === q.get('f'));
  if (!f) return new Response('Não encontrado', { status: 404 });
  return entregar(request, f.path, { baixar: q.get('baixar') === '1', nome: f.titulo, cache: 'private, max-age=600' });
}
