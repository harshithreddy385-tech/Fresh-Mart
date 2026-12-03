import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import config from './config/index.js';
import authRoutes from './routes/auth.js';
import storeRoutes from './routes/store.js';
import cartRoutes from './routes/cart.js';
import wishlistRoutes from './routes/wishlist.js';
import addressRoutes from './routes/addresses.js';
import couponRoutes from './routes/coupons.js';
import orderRoutes from './routes/orders.js';
import notificationRoutes from './routes/notifications.js';
import adminRoutes from './routes/admin.js';

export function createApp() {
  const app = express();

  app.use(helmet({ crossOriginResourcePolicy: false }));
  app.use(
    cors({
      origin: config.clientUrl === '*' ? true : [config.clientUrl, 'http://localhost:5173', 'http://127.0.0.1:5173'],
      credentials: true,
    })
  );
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'freshmart-api', timestamp: new Date().toISOString() });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/store', storeRoutes);
  app.use('/api/cart', cartRoutes);
  app.use('/api/wishlist', wishlistRoutes);
  app.use('/api/addresses', addressRoutes);
  app.use('/api/coupons', couponRoutes);
  app.use('/api/orders', orderRoutes);
  app.use('/api/notifications', notificationRoutes);
  app.use('/api/admin', adminRoutes);

  app.use((err, _req, res, _next) => {
    console.error('[API Error]', err);
    if (err.code === '23505') {
      return res.status(409).json({ error: 'Duplicate record already exists' });
    }
    res.status(err.status || 500).json({ error: err.message || 'Internal server error' });
  });

  return app;
}

export default createApp;
