// Serves /api/ai during `npm run dev` using the same handler as the Vercel function.
import type { Plugin } from 'vite';
import { loadEnv } from 'vite';
import { handleAI } from '../api/_handler.js';

export function aiDevMiddleware(): Plugin {
  return {
    name: 'fine-print-ai-dev',
    configureServer(server) {
      const env = { ...loadEnv('development', process.cwd(), ''), ...process.env };
      server.middlewares.use('/api/ai', (req, res) => {
        let body = '';
        req.on('data', (c) => { body += c; if (body.length > 64 * 1024) req.destroy(); });
        req.on('end', async () => {
          const out = await handleAI(req.method ?? 'GET', body, String(req.headers['x-session-id'] ?? 'dev'), env, Date.now(), req.headers['x-user-key'] as string | undefined);
          res.statusCode = out.status;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify(out.body));
        });
      });
    },
    configurePreviewServer(server) {
      const env = { ...loadEnv('production', process.cwd(), ''), ...process.env };
      server.middlewares.use('/api/ai', (req, res) => {
        let body = '';
        req.on('data', (c) => { body += c; });
        req.on('end', async () => {
          const out = await handleAI(req.method ?? 'GET', body, String(req.headers['x-session-id'] ?? 'preview'), env, Date.now(), req.headers['x-user-key'] as string | undefined);
          res.statusCode = out.status;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify(out.body));
        });
      });
    },
  };
}
