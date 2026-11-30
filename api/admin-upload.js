import { handleUpload } from '@vercel/blob/client';
import { json, ehAdmin } from './_lib.js';

// Gera o "passe" para o painel enviar arquivos direto ao armazenamento (só admin)
export async function POST(request) {
  if (!ehAdmin(request)) return json({ erro: 'Não autorizado' }, 401);
  const body = await request.json();
  try {
    const r = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname) => {
        if (!pathname.startsWith('albuns/')) throw new Error('Caminho inválido');
        return {
        allowedContentTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'video/mp4', 'video/quicktime', 'video/webm'],
        maximumSizeInBytes: 2 * 1024 * 1024 * 1024,
        addRandomSuffix: true,
        };
      },
      onUploadCompleted: async () => {},
    });
    return json(r);
  } catch (e) {
    return json({ erro: e.message }, 400);
  }
}
