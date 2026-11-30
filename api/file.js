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
  const baixar = q.get('baixar') === '1';
  const resp = await entregar(request, f.path, { cache: 'private, max-age=3600' });
  if (baixar) resp.headers.set('Content-Disposition', `attachment; filename="${encodeURIComponent(f.titulo)}"`);
  return resp;
}
