import { json, lerPf } from './_lib.js';

// Lista pública do portfólio (o site lê aqui). Se o painel ainda não foi usado, devolve vazio e o site usa o portfolio.js.
export async function GET() {
  const db = await lerPf();
  if (!db) return json({ itens: [] }, 200, { 'Cache-Control': 'public, max-age=0, s-maxage=15, stale-while-revalidate=60' });
  const itens = db.itens.map((p) => {
    const r2 = p.origem === 'r2';
    return {
      tipo: p.tipo, cat: p.cat || '', etiqueta: p.etiqueta || '', titulo: p.titulo || '',
      src: r2 ? `/api/pf?i=${p.id}` : '/' + p.arquivo,
      capaUrl: p.tipo === 'video' && p.capa ? (r2 ? `/api/pf?i=${p.id}&c=1` : '/' + p.capa) : '',
    };
  });
  return json({ itens, inicial: db.inicial || 12 }, 200, { 'Cache-Control': 'public, max-age=0, s-maxage=15, stale-while-revalidate=60' });
}
