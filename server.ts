import http from 'http';
import express, { type Request } from 'express';
import path from 'path';
import { serverEnv, isOriginAllowed, logServerEnvDiagnostics } from './apps/server/config/env.ts';
import { apiRouter } from './apps/server/routes/apiRouter.ts';
import { adminRouter } from './apps/server/admin/adminRouter.ts';
import { initPubSub } from './apps/server/services/pubsub.ts';
import { attachWebSocketGateway } from './apps/server/sockets/realtimeGateway.ts';

declare module 'http' {
  interface IncomingMessage {
    rawBody?: Buffer;
  }
}

const PORT = serverEnv.port;
const isProduction = serverEnv.isProduction;

async function bootstrap() {
  logServerEnvDiagnostics();
  const pubsub = await initPubSub();

  const app = express();
  app.set('trust proxy', 1);

  // Baseline security headers (omit X-Frame-Options because AI Studio preview runs in iframe)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // Strict origin allowlist CORS (never wildcard * on authenticated API routes)
  app.use('/api', (req, res, next) => {
    const origin = req.headers.origin;
    if (origin && isOriginAllowed(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Credentials', 'true');
      res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type, Idempotency-Key, X-Firebase-AppCheck, X-Hugei-Signature, X-Request-Id');
      res.setHeader('Access-Control-Expose-Headers', 'X-Request-Id, X-RateLimit-Tier, X-RateLimit-Limit, X-RateLimit-Remaining, Retry-After');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
    } else if (origin && !isOriginAllowed(origin)) {
      res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Origin not allowed by CORS policy' } });
      return;
    }
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  app.use(
    express.json({
      limit: '2mb',
      verify: (req: Request, _res, buf) => {
        if (buf?.length) {
          req.rawBody = Buffer.from(buf);
        }
      },
    })
  );

  // Mount server-only Admin API under both /api/admin/v1 and /server/admin/v1 spec alias
  app.use('/api/admin/v1', adminRouter);
  app.use('/server/admin/v1', adminRouter);

  // Mount server-only API & SSE routes under /api
  app.use('/api', apiRouter);

  // JSON 404 for unknown API paths
  app.use('/api/*', (_req, res) => {
    res.status(404).json({ error: { code: 'NOT_FOUND', message: 'API route not found' } });
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir, { maxAge: '1d' }));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const httpServer = http.createServer(app);
  attachWebSocketGateway(httpServer);

  const shutdown = async () => {
    await pubsub.close();
    httpServer.close(() => process.exit(0));
  };
  process.on('SIGTERM', () => void shutdown());
  process.on('SIGINT', () => void shutdown());

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`hugei server listening on http://localhost:${PORT} (pubsub: ${pubsub.mode}, ws: /ws)`);
  });
}

bootstrap().catch((err) => {
  console.error('Failed to start hugei server:', err);
  process.exit(1);
});
