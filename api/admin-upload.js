import { json, ehAdmin, novoId, linkDeEnvio, mimePorNome, usoBytes, LIMITE_BYTES } from './_lib.js';

// Gera um link temporário para o painel enviar o arquivo direto ao Cloudflare R2 (só admin)
export async function POST(request) {
  if (!ehAdmin(request)) return json({ erro: 'Não autorizado' }, 401);
  let b = {};
  try { b = await request.json(); } catch {}
  const limpo = String(b.nome || 'arquivo').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9._-]+/g, '-').slice(-80);
  const portfolio = b.pasta === 'portfolio';
  const id = String(b.album || '').replace(/[^a-f0-9]/gi, '');
  if (!portfolio && !id) return json({ erro: 'Álbum inválido' }, 400);
  const tipo = mimePorNome(limpo) !== 'application/octet-stream' ? mimePorNome(limpo) : (b.tipo || 'application/octet-stream');
  const path = portfolio ? `portfolio/${novoId(5)}-${limpo}` : `albuns/${id}/${novoId(5)}-${limpo}`;
  try {
    const usado = await usoBytes();
    const novo = Number(b.tamanho) || 0;
    if (usado + novo > LIMITE_BYTES()) {
      const gb = (x) => (x / 1024 ** 3).toFixed(2).replace('.', ',');
      return json({ erro: `Limite de armazenamento atingido: usando ${gb(usado)} GB de ${gb(LIMITE_BYTES())} GB. Apague arquivos antigos ou aumente o limite (R2_LIMITE_GB na Vercel) para enviar mais.` }, 403);
    }
    return json({ url: await linkDeEnvio(path, tipo), path, tipo });
  } catch (e) {
    return json({ erro: e.message }, 500);
  }
}
