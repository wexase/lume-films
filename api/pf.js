import { lerPf, entregar } from './_lib.js';

// Entrega um arquivo do portfólio guardado no R2 (público: é a vitrine do site)
export async function GET(request) {
  const q = new URL(request.url).searchParams;
  const db = await lerPf();
  const it = db?.itens.find((x) => x.id === q.get('i') && x.origem === 'r2');
  const key = it && (q.get('c') === '1' ? it.capa : it.arquivo);
  if (!key) return new Response('Não encontrado', { status: 404 });
  return entregar(request, key, { cache: 'public, max-age=300' });
}
