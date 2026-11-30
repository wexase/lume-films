import { json, lerDb, codigoConfere, assinar, verificar, esperar } from './_lib.js';

// Cliente informa o código do álbum -> recebe um acesso de 90 dias (ou reabre com o acesso salvo)
export async function POST(request) {
  let corpo = {};
  try { corpo = await request.json(); } catch {}
  const db = await lerDb();
  const album = db.albuns.find((x) => x.id === corpo.id);
  const tk = verificar(corpo.token);
  const viaToken = !!album && tk && tk.a === album.id;
  if (!album || (!viaToken && !codigoConfere(corpo.codigo, album))) {
    await esperar(1200); // freia tentativas de adivinhar
    return json({ erro: 'Código incorreto.' }, 401);
  }
  const t = viaToken ? corpo.token : assinar({ a: album.id }, 60 * 24 * 90);
  return json({
    token: t,
    nome: album.nome,
    itens: album.arquivos.map((f) => ({
      tipo: f.tipo,
      titulo: f.titulo,
      url: `/api/file?a=${album.id}&f=${f.id}&t=${t}`,
    })),
  });
}
