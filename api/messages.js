import crypto from 'node:crypto';
import { del } from '@vercel/blob';
import { redis, MSGS, deny } from './_lib.js';

export default async function handler(req, res) {
  if (deny(req, res)) return;

  if (req.method === 'GET') {
    const all = (await redis.hgetall(MSGS)) || {};
    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).json(Object.values(all).sort((a, b) => a.ts - b.ts));
  }

  if (req.method === 'POST') {
    const b = req.body || {};
    const text = typeof b.text === 'string' ? b.text.slice(0, 100000) : '';
    const attachments = (Array.isArray(b.attachments) ? b.attachments : [])
      .filter((a) => a && typeof a.path === 'string' && a.path.length < 500)
      .slice(0, 20)
      .map((a) => ({
        path: a.path,
        name: String(a.name || 'file').slice(0, 200),
        type: String(a.type || 'application/octet-stream').slice(0, 100),
        size: Number(a.size) || 0,
      }));
    if (!text.trim() && !attachments.length) return res.status(400).json({ error: 'empty' });
    const msg = { id: crypto.randomBytes(8).toString('hex'), text, attachments, ts: Date.now() };
    await redis.hset(MSGS, { [msg.id]: msg });
    return res.status(201).json(msg);
  }

  if (req.method === 'DELETE') {
    const id = String(req.query.id || '');
    const msg = await redis.hget(MSGS, id);
    if (!msg) return res.status(404).json({ error: 'not found' });
    await redis.hdel(MSGS, id);
    if (msg.attachments?.length) await del(msg.attachments.map((a) => a.path)).catch(() => {});
    return res.status(200).json({ ok: true });
  }

  res.status(405).json({ error: 'method' });
}
