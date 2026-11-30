import { get, put } from '@vercel/blob';
import { createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

const DB_PATH = 'dados/albuns.json';

export const json = (data, status = 200, extra = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...extra },
  });

export const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

function segredo() {
  const s = process.env.ADMIN_PASSWORD;
  if (!s || s.length < 8) throw new Error('ADMIN_PASSWORD não configurada');
  return s;
}

const b64 = (s) => Buffer.from(s).toString('base64url');

export function assinar(payload, minutos) {
  const corpo = b64(JSON.stringify({ ...payload, exp: Date.now() + minutos * 60000 }));
  const sig = createHmac('sha256', segredo()).update(corpo).digest('base64url');
  return corpo + '.' + sig;
}

export function verificar(token) {
  try {
    if (!token) return null;
    const [corpo, sig] = token.split('.');
    const esperado = createHmac('sha256', segredo()).update(corpo).digest('base64url');
    const a = Buffer.from(sig || '');
    const b = Buffer.from(esperado);
    if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
    const p = JSON.parse(Buffer.from(corpo, 'base64url').toString());
    if (!p.exp || p.exp < Date.now()) return null;
    return p;
  } catch {
    return null;
  }
}

export function cookie(request, nome) {
  const c = request.headers.get('cookie') || '';
  const m = c.split(/;\s*/).find((x) => x.startsWith(nome + '='));
  return m ? decodeURIComponent(m.slice(nome.length + 1)) : null;
}

export const ehAdmin = (request) => verificar(cookie(request, 'lume_admin'))?.a === '*';

export function hashCodigo(codigo, salt = randomBytes(8).toString('hex')) {
  return { salt, hash: scryptSync(codigo.trim().toLowerCase(), salt, 32).toString('hex') };
}

export function codigoConfere(codigo, album) {
  const { hash } = hashCodigo(String(codigo || ''), album.salt);
  const a = Buffer.from(hash);
  const b = Buffer.from(album.hash);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function lerDb() {
  const r = await get(DB_PATH, { access: 'private', useCache: false });
  if (!r || r.statusCode !== 200) return { albuns: [] };
  const txt = await new Response(r.stream).text();
  try {
    return JSON.parse(txt);
  } catch {
    return { albuns: [] };
  }
}

export async function salvarDb(db) {
  await put(DB_PATH, JSON.stringify(db), {
    access: 'private',
    allowOverwrite: true,
    addRandomSuffix: false,
    contentType: 'application/json',
  });
}

export const novoId = (n = 6) => randomBytes(n).toString('hex');

export function tipoDe(contentType = '', nome = '') {
  if (contentType.startsWith('video/') || /\.(mp4|mov|m4v|webm)$/i.test(nome)) return 'video';
  return 'foto';
}

// Entrega um arquivo privado em stream (com suporte a Range quando possível)
export async function entregar(request, path, { cache = 'private, max-age=3600' } = {}) {
  const range = request.headers.get('range');
  const r = await get(path, { access: 'private', headers: range ? { range } : undefined });
  if (!r || !r.stream) return new Response('Não encontrado', { status: 404 });
  const MIME = { mp4: 'video/mp4', m4v: 'video/mp4', mov: 'video/mp4', webm: 'video/webm', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };
  const ext = (path.split('.').pop() || '').toLowerCase();
  const tipo = MIME[ext] || r.blob.contentType || 'application/octet-stream';
  const h = new Headers({
    'Content-Type': tipo,
    'X-Content-Type-Options': 'nosniff',
    'Cache-Control': cache,
    'Accept-Ranges': 'bytes',
  });
  for (const k of ['content-range', 'content-length']) {
    const v = r.headers?.get?.(k);
    if (v) h.set(k, v);
  }
  if (!h.has('content-length') && r.blob.size && !range) h.set('Content-Length', String(r.blob.size));
  const status = range && h.has('content-range') ? 206 : 200;
  return new Response(r.stream, { status, headers: h });
}
