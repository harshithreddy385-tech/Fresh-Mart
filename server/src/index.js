import config from './config/index.js';
import { initDb } from './db/index.js';
import { seedIfEmpty } from './db/seed.js';
import { createApp } from './app.js';

async function start() {
  await initDb();
  await seedIfEmpty();
  const app = createApp();
  app.listen(config.port, () => {
    console.log(`[Server] FreshMart API running on http://localhost:${config.port}`);
  });
}

start().catch((err) => {
  console.error('[Server] Failed to start:', err);
  process.exit(1);
});
