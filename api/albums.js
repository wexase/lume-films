import { json, lerDb } from './_lib.js';

// Lista pública: só nome e capa (nunca os arquivos nem o código)
export async function GET() {
  const db = await lerDb();
  const lista = db.albuns
    .map((a) => ({ id: a.id, nome: a.nome, capa: !!a.capa, total: a.arquivos.length, criado: a.criado }))
    .sort((x, y) => (y.criado || 0) - (x.criado || 0));
  return json({ albuns: lista }, 200, { 'Cache-Control': 'no-store' });
}
