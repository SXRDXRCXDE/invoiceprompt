import type { IncomingMessage, ServerResponse } from 'node:http';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

function readRequestBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on('data', (chunk: Buffer) => chunks.push(chunk));
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

function apiProxyDevPlugin(geminiApiKey: string | undefined): Plugin {
  return {
    name: 'prompttoinvoice-api-dev-proxy',
    configureServer(server) {
      server.middlewares.use('/api/generate-invoice', async (req: IncomingMessage, res: ServerResponse) => {
        if (req.method !== 'POST') {
          res.statusCode = 405;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: 'Method not allowed. Use POST.', code: 'METHOD_NOT_ALLOWED' }));
          return;
        }

        try {
          const rawBody = await readRequestBody(req);
          let parsedBody: unknown = {};
          if (rawBody.trim().length > 0) {
            try {
              parsedBody = JSON.parse(rawBody);
            } catch {
              res.statusCode = 400;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ error: 'Invalid JSON request body.', code: 'INVALID_REQUEST' }));
              return;
            }
          }

          const mod = await server.ssrLoadModule('/api/generate-invoice.ts');
          const result = await mod.handleGenerateInvoiceRequest(parsedBody, geminiApiKey);
          res.statusCode = result.status;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify(result.body));
        } catch (err) {
          const message = err instanceof Error ? err.message : 'Unexpected server error';
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: message, code: 'INTERNAL_ERROR' }));
        }
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  // Loaded server-side only; never forwarded into Vite's client define/env bundle
  const serverEnv = loadEnv(mode, process.cwd(), '');

  return {
    plugins: [react(), tailwindcss(), apiProxyDevPlugin(serverEnv.GEMINI_API_KEY)],
  };
});
