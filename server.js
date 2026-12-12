import path from 'node:path';
import express from 'express';
import { createHandler } from './functions/handler.js';

const PORT = Number(process.env.PORT) || 3000;
const PUBLIC_DIR = path.resolve('public');

// In-memory Firestore mock so project submissions work without external database credentials.
const store = new Map();
const mockDb = {
  collection: (name) => ({
    doc: (id) => ({ path: `${name}/${id}` }),
  }),
  runTransaction: (fn) =>
    fn({
      get: async (ref) => ({
        exists: store.has(ref.path),
        data: () => store.get(ref.path),
      }),
      set: (ref, value) => {
        store.set(ref.path, value);
      },
    }),
};

const app = express();
app.set('trust proxy', true);

app.use(
  '/api/submit',
  express.json({
    limit: '45kb',
    verify: (req, _res, buf) => {
      req.rawBody = buf;
    },
  }),
);

app.all('/api/submit', async (req, res, next) => {
  try {
    const origin = req.get('origin');
    const host = req.get('x-forwarded-host') || req.get('host');
    const isSameHost =
      origin &&
      host &&
      (origin === `https://${host}` || origin === `http://${host}`);

    const allowedOrigins = [
      'https://ai.dominikphotofficial.lt',
      'http://localhost:3000',
      'http://127.0.0.1:3000',
      ...(isSameHost ? [origin] : []),
    ];

    const handler = createHandler({
      db: mockDb,
      salt: () => process.env.RATE_SALT || 'ai-studio-dev-rate-salt',
      allowedOrigins,
      mailCollection: process.env.MAIL_COLLECTION || 'mail',
      notifyTo: process.env.NOTIFY_TO || 'ai@dominikphotofficial.lt',
    });

    await handler(req, res);
  } catch (err) {
    next(err);
  }
});

app.use(express.static(PUBLIC_DIR, { extensions: ['html'] }));

app.use((_req, res) => {
  res.status(404).sendFile(path.join(PUBLIC_DIR, '404.html'));
});

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: 'server' });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`AI Development server listening on http://0.0.0.0:${PORT}`);
});
