// Vercel serverless function: POST { kind: 'daily', date, plan } with a Supabase session token.
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { handleVerify } from './_verify.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const raw = typeof req.body === 'string' ? req.body : req.body ? JSON.stringify(req.body) : '';
  const ip = String(req.headers['x-forwarded-for'] ?? req.socket?.remoteAddress ?? 'anon').split(',')[0].trim();
  const out = await handleVerify(req.method ?? 'GET', raw, String(req.headers.authorization ?? ''), ip, process.env);
  res.setHeader('Cache-Control', 'no-store');
  res.status(out.status).json(out.body);
}
