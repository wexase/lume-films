import { json, lerDb, codigoConfere, assinar, esperar } from './_lib.js';

// Cliente informa o código do álbum -> recebe um acesso temporário (6h)
export async function POST(request) {
  let corpo = {};
  try { corpo = await request.json(); } catch {}
  const db = await lerDb();
  const album = db.albuns.find((x) => x.id === corpo.id);
  if (!album || !codigoConfere(corpo.codigo, album)) {
    await esperar(1200); // freia tentativas de adivinhar
    return json({ erro: 'Código incorreto.' }, 401);
  }
  const t = assinar({ a: album.id }, 360);
  return json({
    nome: album.nome,
    itens: album.arquivos.map((f) => ({
      tipo: f.tipo,
      titulo: f.titulo,
      url: `/api/file?a=${album.id}&f=${f.id}&t=${t}`,
    })),
  });
}
