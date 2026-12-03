import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

export const config = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  databaseUrl: process.env.DATABASE_URL || '',
  pgDataDir: process.env.PG_DATA_DIR || path.resolve(__dirname, '../../data/pgdata'),
  jwt: {
    secret: process.env.JWT_SECRET || '',
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  },
  bootstrapAdmin: {
    email: process.env.ADMIN_EMAIL || '',
    password: process.env.ADMIN_PASSWORD || '',
  },
  razorpay: {
    keyId: process.env.RAZORPAY_KEY_ID || '',
    keySecret: process.env.RAZORPAY_KEY_SECRET || '',
    isLiveKey:
      Boolean(process.env.RAZORPAY_KEY_ID) &&
      !process.env.RAZORPAY_KEY_ID.includes('samplekey'),
  },
  storeDefaults: {
    store_name: process.env.STORE_NAME || 'FreshMart General Store',
    tagline: 'Everything you need, delivered in minutes.',
    logo_url: '',
    primary_color: '#10b981',
    accent_color: '#f59e0b',
    currency: process.env.DEFAULT_CURRENCY || 'INR',
    currency_symbol: '₹',
    delivery_fee: Number(process.env.DEFAULT_DELIVERY_FEE) || 40,
    free_delivery_threshold: Number(process.env.FREE_DELIVERY_THRESHOLD) || 499,
    tax_rate: 0.05,
    upi_vpa: process.env.UPI_VPA || 'freshmart.test@upi',
    hero_title: 'Daily Essentials & Smart Gadgets Delivered Fast',
    hero_subtitle:
      'From farm-fresh groceries and household staples to electronics and personal care — curated quality at your doorstep.',
    announcement_text: 'Free delivery on orders above ₹499 | Use WELCOME10 for 10% off',
    low_stock_threshold: 10,
  },
};

export default config;
