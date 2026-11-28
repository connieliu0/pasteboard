import crypto from 'node:crypto';
import { Redis } from '@upstash/redis';

export const PASSWORD = process.env.PASSWORD || '';
export const redis = new Redis({
  url: process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL,
  token: process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN,
});
export const MSGS = 'pasteboard:messages'; // hash: id -> message

export const TOKEN = crypto.createHash('sha256').update('pasteboard:' + PASSWORD).digest('hex');

export function authed(req) {
  if (!PASSWORD) return true;
  const m = /(?:^|;\s*)pb=([a-f0-9]+)/.exec(req.headers.cookie || '');
  return !!m && m[1].length === TOKEN.length &&
    crypto.timingSafeEqual(Buffer.from(m[1]), Buffer.from(TOKEN));
}

// Returns true (and ends the response) if the request is NOT allowed.
export function deny(req, res) {
  if (authed(req)) return false;
  res.status(401).json({ error: 'auth' });
  return true;
}
