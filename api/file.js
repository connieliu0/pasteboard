// Streams a private blob to the browser, behind the password cookie.
import { Readable } from 'node:stream';
import { get } from '@vercel/blob';
import { deny } from './_lib.js';

export default async function handler(req, res) {
  if (deny(req, res)) return;
  const path = String(req.query.path || '');
  const name = String(req.query.name || 'file');
  if (!path) return res.status(400).json({ error: 'path' });
  const r = await get(path, { access: 'private' }).catch(() => null);
  if (!r || r.statusCode !== 200) return res.status(404).json({ error: 'not found' });
  const type = r.blob.contentType || 'application/octet-stream';
  // Only render safe types inline; everything else downloads (prevents stored XSS).
  const inline = /^(image\/(png|jpe?g|gif|webp|avif)|video\/|audio\/|application\/pdf)/.test(type);
  res.setHeader('Content-Type', inline ? type : 'application/octet-stream');
  res.setHeader('Content-Disposition', `${inline ? 'inline' : 'attachment'}; filename*=UTF-8''${encodeURIComponent(name)}`);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'private, max-age=31536000, immutable');
  Readable.fromWeb(r.stream).pipe(res);
}
