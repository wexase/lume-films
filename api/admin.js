import {
  json, lerDb, salvarDb, ehAdmin, assinar, esperar, hashCodigo, novoId, tipoDe, apagarArquivos, configurarCors, usoBytes, LIMITE_BYTES, lerPf, salvarPf,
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

    case 'pf-listar':
      return json({ db: await lerPf() });

    case 'pf-salvar': {
      const REPO = /^(fotos|videos)\/[A-Za-z0-9._-]+$/;
      const R2K = /^portfolio\/[A-Za-z0-9._-]+$/;
      const txt = (v, n) => String(v ?? '').trim().slice(0, n);
      const itens = [];
      for (const x of Array.isArray(b.itens) ? b.itens.slice(0, 500) : []) {
        const origem = x.origem === 'r2' ? 'r2' : 'repo';
        const ok = (k) => (origem === 'r2' ? R2K : REPO).test(String(k || ''));
        if (!ok(x.arquivo)) continue;
        const video = x.tipo === 'video';
        itens.push({
          id: /^[a-z0-9-]{4,40}$/.test(x.id || '') ? x.id : novoId(4),
          tipo: video ? 'video' : 'foto',
          cat: video ? '' : txt(x.cat, 30).toLowerCase(),
          etiqueta: txt(x.etiqueta, 30), titulo: txt(x.titulo, 80),
          origem, arquivo: x.arquivo, capa: video && ok(x.capa) ? x.capa : '',
        });
      }
      const antes = await lerPf();
      const chaves = (lista) => lista.filter((i) => i.origem === 'r2').flatMap((i) => [i.arquivo, i.capa]).filter(Boolean);
      const manter = new Set(chaves(itens));
      const orfas = antes ? chaves(antes.itens).filter((k) => !manter.has(k)) : [];
      await salvarPf({ itens, inicial: Math.min(60, Math.max(3, Number(b.inicial) || 12)), atualizado: Date.now() });
      await apagarArquivos(orfas);
      return json({ ok: true, total: itens.length });
    }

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
