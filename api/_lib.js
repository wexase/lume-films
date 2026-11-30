import {
  S3Client, ListObjectsV2Command, GetObjectCommand, PutObjectCommand, DeleteObjectCommand, DeleteObjectsCommand, PutBucketCorsCommand,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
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

let _s3;
const BUCKET = () => process.env.R2_BUCKET;
export function s3() {
  if (_s3) return _s3;
  const { R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET } = process.env;
  if (!R2_ACCOUNT_ID || !R2_ACCESS_KEY_ID || !R2_SECRET_ACCESS_KEY || !R2_BUCKET) throw new Error('Armazenamento R2 não configurado');
  _s3 = new S3Client({
    region: 'auto',
    endpoint: `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
    credentials: { accessKeyId: R2_ACCESS_KEY_ID, secretAccessKey: R2_SECRET_ACCESS_KEY },
    requestChecksumCalculation: 'WHEN_REQUIRED',
    responseChecksumValidation: 'WHEN_REQUIRED',
  });
  return _s3;
}

export async function lerDb() {
  try {
    const r = await s3().send(new GetObjectCommand({ Bucket: BUCKET(), Key: DB_PATH }));
    return JSON.parse(await r.Body.transformToString());
  } catch (e) {
    if (e?.name === 'NoSuchKey' || e?.$metadata?.httpStatusCode === 404) return { albuns: [] };
    throw e;
  }
}

export async function salvarDb(db) {
  await s3().send(new PutObjectCommand({
    Bucket: BUCKET(), Key: DB_PATH, Body: JSON.stringify(db), ContentType: 'application/json',
  }));
}

export async function apagarArquivos(caminhos) {
  const lista = [...new Set(caminhos.filter(Boolean))];
  for (let i = 0; i < lista.length; i += 500) {
    await s3().send(new DeleteObjectsCommand({
      Bucket: BUCKET(), Delete: { Objects: lista.slice(i, i + 500).map((Key) => ({ Key })), Quiet: true },
    })).catch(() => {});
  }
}

export const novoId = (n = 6) => randomBytes(n).toString('hex');

export function tipoDe(contentType = '', nome = '') {
  if (contentType.startsWith('video/') || /\.(mp4|mov|m4v|webm)$/i.test(nome)) return 'video';
  return 'foto';
}

const MIME = { mp4: 'video/mp4', m4v: 'video/mp4', mov: 'video/mp4', webm: 'video/webm', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', heic: 'image/heic' };
export const mimePorNome = (n = '') => MIME[(n.split('.').pop() || '').toLowerCase()] || 'application/octet-stream';

// Redireciona para um link temporário do R2 (o navegador baixa direto de lá: rápido, com avanço de vídeo)
export async function entregar(request, path, { baixar = false, nome = '', cache = 'private, max-age=600' } = {}) {
  const params = { Bucket: BUCKET(), Key: path, ResponseContentType: mimePorNome(path) };
  if (baixar) params.ResponseContentDisposition = `attachment; filename*=UTF-8''${encodeURIComponent(nome || 'arquivo')}`;
  const url = await getSignedUrl(s3(), new GetObjectCommand(params), { expiresIn: 3600 });
  return new Response(null, { status: 302, headers: { Location: url, 'Cache-Control': cache } });
}

export async function linkDeEnvio(path, contentType) {
  return getSignedUrl(s3(), new PutObjectCommand({ Bucket: BUCKET(), Key: path, ContentType: contentType }), { expiresIn: 7200 });
}

// Libera o painel/navegador a enviar e baixar direto do bucket (idempotente)
export async function configurarCors() {
  await s3().send(new PutBucketCorsCommand({
    Bucket: BUCKET(),
    CORSConfiguration: { CORSRules: [{
      AllowedOrigins: ['*'], AllowedMethods: ['GET', 'PUT', 'HEAD'], AllowedHeaders: ['*'], ExposeHeaders: ['ETag', 'Content-Length'], MaxAgeSeconds: 86400,
    }] },
  }));
}

// Soma o espaço usado pelos álbuns (para o medidor e para travar uploads acima do limite)
export const LIMITE_BYTES = () => Math.round((Number(process.env.R2_LIMITE_GB) || 9) * 1024 ** 3);
export async function usoBytes() {
  let total = 0, token;
  do {
    const r = await s3().send(new ListObjectsV2Command({ Bucket: BUCKET(), ContinuationToken: token }));
    for (const o of r.Contents || []) total += o.Size || 0;
    token = r.IsTruncated ? r.NextContinuationToken : undefined;
  } while (token);
  return total;
}

// ---- Portfólio editável pelo painel ----
const PF_PATH = 'dados/portfolio.json';
export async function lerPf() {
  try {
    const r = await s3().send(new GetObjectCommand({ Bucket: BUCKET(), Key: PF_PATH }));
    return JSON.parse(await r.Body.transformToString());
  } catch (e) {
    if (e?.name === 'NoSuchKey' || e?.$metadata?.httpStatusCode === 404) return null;
    throw e;
  }
}
export async function salvarPf(db) {
  await s3().send(new PutObjectCommand({ Bucket: BUCKET(), Key: PF_PATH, Body: JSON.stringify(db), ContentType: 'application/json' }));
}
