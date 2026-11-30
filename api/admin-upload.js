import { json, ehAdmin, novoId, linkDeEnvio, mimePorNome } from './_lib.js';

// Gera um link temporário para o painel enviar o arquivo direto ao Cloudflare R2 (só admin)
export async function POST(request) {
  if (!ehAdmin(request)) return json({ erro: 'Não autorizado' }, 401);
  let b = {};
  try { b = await request.json(); } catch {}
  const limpo = String(b.nome || 'arquivo').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9._-]+/g, '-').slice(-80);
  const id = String(b.album || '').replace(/[^a-f0-9]/gi, '');
  if (!id) return json({ erro: 'Álbum inválido' }, 400);
  const tipo = mimePorNome(limpo) !== 'application/octet-stream' ? mimePorNome(limpo) : (b.tipo || 'application/octet-stream');
  const path = `albuns/${id}/${novoId(5)}-${limpo}`;
  try {
    return json({ url: await linkDeEnvio(path, tipo), path, tipo });
  } catch (e) {
    return json({ erro: e.message }, 500);
  }
}
