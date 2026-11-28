// Issues short-lived tokens so the browser can upload straight to Vercel Blob
// (bypasses the 4.5 MB function body limit).
import { handleUpload } from '@vercel/blob/client';
import { authed } from './_lib.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  const body = req.body;
  // Token requests come from the browser (cookie). The completion callback comes from Vercel
  // and is verified by the SDK's signature check, so only gate the first kind.
  if (body?.type === 'blob.generate-client-token' && !authed(req)) {
    return res.status(401).json({ error: 'auth' });
  }
  try {
    const json = await handleUpload({
      body, request: req,
      onBeforeGenerateToken: async () => ({
        addRandomSuffix: true,
        maximumSizeInBytes: 100 * 1024 * 1024,
      }),
      onUploadCompleted: async () => {},
    });
    res.status(200).json(json);
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
}
