import {
  json, lerDb, salvarDb, ehAdmin, assinar, esperar, hashCodigo, novoId, tipoDe, apagarArquivos, configurarCors, usoBytes, LIMITE_BYTES,
} from './_lib.js';
import { timingSafeEqual } from 'node:crypto';

const COOKIE = (v, max) =>
  `lume_admin=${v}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${max}`;

function senhaCerta(s) {
  const a = Buffer.from(String(s || ''));
  const b = Buffer.from(process.env.ADMIN_PASSWORD || '');
  return b.length >= 8 && a.length === b.length && timingSafeEqual(a, b);
}

const visao = (a) => ({
  id: a.id, nome: a.nome, capa: !!a.capa, criado: a.criado,
  arquivos: a.arquivos.map((f) => ({ id: f.id, tipo: f.tipo, titulo: f.titulo })),
});

export async function POST(request) {
  let b = {};
  try { b = await request.json(); } catch {}

  if (b.acao === 'login') {
    if (!senhaCerta(b.senha)) { await esperar(1500); return json({ erro: 'Senha incorreta.' }, 401); }
    return json({ ok: true }, 200, { 'Set-Cookie': COOKIE(assinar({ a: '*' }, 720), 43200) });
  }
  if (b.acao === 'sair') return json({ ok: true }, 200, { 'Set-Cookie': COOKIE('', 0) });

  if (!ehAdmin(request)) return json({ erro: 'Não autorizado' }, 401);
  const db = await lerDb();
  const achar = () => db.albuns.find((x) => x.id === b.id);

  switch (b.acao) {
    case 'configurar':
      await configurarCors();
      return json({ ok: true });

    case 'uso':
      return json({ bytes: await usoBytes(), limite: LIMITE_BYTES() });

    case 'listar':
      return json({ albuns: db.albuns.map(visao).sort((x, y) => (y.criado || 0) - (x.criado || 0)) });

    case 'criar': {
      const nome = String(b.nome || '').trim();
      const codigo = String(b.codigo || '').trim();
      if (!nome) return json({ erro: 'Dê um nome ao álbum.' }, 400);
      if (codigo.length < 4) return json({ erro: 'O código precisa ter pelo menos 4 caracteres.' }, 400);
      const a = { id: novoId(4), nome, ...hashCodigo(codigo), capa: null, criado: Date.now(), arquivos: [] };
      db.albuns.push(a);
      await salvarDb(db);
      return json({ album: visao(a) });
    }

    case 'editar': {
      const a = achar();
      if (!a) return json({ erro: 'Álbum não encontrado.' }, 404);
      if (b.nome != null && String(b.nome).trim()) a.nome = String(b.nome).trim();
      if (b.codigo) {
        if (String(b.codigo).trim().length < 4) return json({ erro: 'Código muito curto.' }, 400);
        Object.assign(a, hashCodigo(String(b.codigo).trim()));
      }
      await salvarDb(db);
      return json({ album: visao(a) });
    }

    case 'add-arquivos': {
      const a = achar();
      if (!a) return json({ erro: 'Álbum não encontrado.' }, 404);
      for (const f of b.arquivos || []) {
        if (!String(f.path || '').startsWith('albuns/')) continue;
        a.arquivos.push({
          id: novoId(4), path: f.path, tipo: tipoDe(f.contentType, f.titulo),
          titulo: String(f.titulo || 'arquivo').slice(0, 120),
        });
      }
      await salvarDb(db);
      return json({ album: visao(a) });
    }

    case 'definir-capa': {
      const a = achar();
      if (!a) return json({ erro: 'Álbum não encontrado.' }, 404);
      if (b.path) {
        if (!String(b.path).startsWith('albuns/')) return json({ erro: 'Caminho inválido.' }, 400);
        if (a.capa && a.capa !== b.path && !a.arquivos.some((f) => f.path === a.capa)) await apagarArquivos([a.capa]);
        a.capa = b.path;
      } else if (b.arquivo) {
        const f = a.arquivos.find((x) => x.id === b.arquivo);
        if (!f || f.tipo !== 'foto') return json({ erro: 'Escolha uma foto.' }, 400);
        a.capa = f.path;
      }
      await salvarDb(db);
      return json({ album: visao(a) });
    }

    case 'remover-arquivo': {
      const a = achar();
      if (!a) return json({ erro: 'Álbum não encontrado.' }, 404);
      const f = a.arquivos.find((x) => x.id === b.arquivo);
      if (!f) return json({ erro: 'Arquivo não encontrado.' }, 404);
      a.arquivos = a.arquivos.filter((x) => x !== f);
      if (a.capa === f.path) a.capa = null;
      await salvarDb(db);
      await apagarArquivos([f.path]);
      return json({ album: visao(a) });
    }

    case 'apagar-album': {
      const a = achar();
      if (!a) return json({ erro: 'Álbum não encontrado.' }, 404);
      db.albuns = db.albuns.filter((x) => x !== a);
      await salvarDb(db);
      const caminhos = a.arquivos.map((f) => f.path);
      if (a.capa && !caminhos.includes(a.capa)) caminhos.push(a.capa);
      await apagarArquivos(caminhos);
      return json({ ok: true });
    }
  }
  return json({ erro: 'Ação desconhecida.' }, 400);
}
