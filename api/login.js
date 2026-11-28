import { PASSWORD, TOKEN } from './_lib.js';

export default function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  const { password } = req.body || {};
  if (PASSWORD && password !== PASSWORD) return res.status(401).json({ error: 'wrong password' });
  const secure = process.env.VERCEL ? '; Secure' : '';
  res.setHeader('Set-Cookie', `pb=${TOKEN}; HttpOnly; SameSite=Lax; Path=/; Max-Age=31536000${secure}`);
  res.status(200).json({ ok: true });
}
