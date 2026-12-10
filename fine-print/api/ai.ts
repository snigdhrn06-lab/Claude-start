// Vercel serverless function: POST { task, payload } → { available, text? , error? }; GET → { available }.
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { handleAI } from './_handler.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const raw = typeof req.body === 'string' ? req.body : req.body ? JSON.stringify(req.body) : '';
  const session = String(req.headers['x-session-id'] ?? '').slice(0, 64);
  const ip = String(req.headers['x-forwarded-for'] ?? req.socket?.remoteAddress ?? 'anon').split(',')[0].trim();
  const userKey = typeof req.headers['x-user-key'] === 'string' ? req.headers['x-user-key'] : undefined;
  const out = await handleAI(req.method ?? 'GET', raw, session || ip, process.env, Date.now(), userKey);
  res.setHeader('Cache-Control', 'no-store');
  res.status(out.status).json(out.body);
}
