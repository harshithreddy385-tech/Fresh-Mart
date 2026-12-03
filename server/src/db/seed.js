import bcrypt from 'bcryptjs';
import { pathToFileURL } from 'url';
import config from '../config/index.js';
import { closeDb, initDb, query } from './index.js';

const CATEGORIES = [
  {
    name: 'Food',
    slug: 'food',
    description: 'Ready-to-eat meals, snacks, bakery & gourmet bites',
    icon: 'UtensilsCrossed',
    image_url: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=600&q=80',
    sort_order: 1,
  },
  {
    name: 'Groceries',
    slug: 'groceries',
    description: 'Fresh produce, grains, dairy, oils & pantry staples',
    icon: 'ShoppingBasket',
    image_url: 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=600&q=80',
    sort_order: 2,
  },
  {
    name: 'Household',
    slug: 'household',
    description: 'Kitchen storage, bedding, organizers & daily home essentials',
    icon: 'Home',
    image_url: 'https://images.unsplash.com/photo-1556911220-bff31c812dba?auto=format&fit=crop&w=600&q=80',
    sort_order: 3,
  },
  {
    name: 'Cleaning',
    slug: 'cleaning',
    description: 'Detergents, surface sprays, mops & hygiene supplies',
    icon: 'Sparkles',
    image_url: 'https://images.unsplash.com/photo-1585421514738-01798e348b17?auto=format&fit=crop&w=600&q=80',
    sort_order: 4,
  },
  {
    name: 'Gadgets',
    slug: 'gadgets',
    description: 'Smartwatches, earbuds, powerbanks & everyday tech accessories',
    icon: 'Watch',
    image_url: 'https://images.unsplash.com/photo-1546868871-7041f2a55e12?auto=format&fit=crop&w=600&q=80',
    sort_order: 5,
  },
  {
    name: 'Clothing',
    slug: 'clothing',
    description: 'Everyday tees, hoodies, activewear & cozy essentials',
    icon: 'Shirt',
    image_url: 'https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&w=600&q=80',
    sort_order: 6,
  },
  {
    name: 'Electronics',
    slug: 'electronics',
    description: 'Speakers, lamps, hubs, chargers & home electronics',
    icon: 'Cpu',
    image_url: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=600&q=80',
    sort_order: 7,
  },
  {
    name: 'Personal Care',
    slug: 'personal-care',
    description: 'Skincare, haircare, grooming & wellness essentials',
    icon: 'HeartHandshake',
    image_url: 'https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=600&q=80',
    sort_order: 8,
  },
  {
    name: 'Beverages',
    slug: 'beverages',
    description: 'Artisanal coffee, green tea, cold-pressed juices & drinks',
    icon: 'Coffee',
    image_url: 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=600&q=80',
    sort_order: 9,
  },
  {
    name: 'Stationery',
    slug: 'stationery',
    description: 'Notebooks, pens, desk organizers & work-from-home supplies',
    icon: 'PenTool',
    image_url: 'https://images.unsplash.com/photo-1456735190827-d1262f71b8a3?auto=format&fit=crop&w=600&q=80',
    sort_order: 10,
  },
];

const PRODUCTS = [
  {
    category: 'food',
    name: 'Artisan Sourdough & Herb Croissant Box',
    slug: 'artisan-sourdough-croissant-box',
    sku: 'FD-1001',
    description: 'Freshly baked French butter croissants and rosemary sourdough rolls, packed warm for same-day delivery.',
    price: 299,
    compare_at_price: 360,
    stock: 35,
    unit: 'Pack of 4',
    brand: 'OvenCraft',
    images: ['https://images.unsplash.com/photo-1555507036-ab1f4038808a?auto=format&fit=crop&w=700&q=80'],
    specs: { ShelfLife: '3 days', Dietary: 'Vegetarian', Origin: 'Local Bakery' },
    tags: ['fresh', 'bakery', 'breakfast'],
    is_featured: true,
  },
  {
    category: 'food',
    name: 'Gourmet Roasted Almonds & Trail Mix',
    slug: 'gourmet-roasted-almonds-trail-mix',
    sku: 'FD-1002',
    description: 'Crunchy California almonds, cashews, pumpkin seeds, and cranberries lightly seasoned with sea salt.',
    price: 349,
    compare_at_price: 420,
    stock: 48,
    unit: '400 g Jar',
    brand: 'NutriCrunch',
    images: ['https://images.unsplash.com/photo-1599599810769-bcde5a160d32?auto=format&fit=crop&w=700&q=80'],
    specs: { Protein: '21g / 100g', Packaging: 'Airtight Jar' },
    tags: ['snacks', 'healthy', 'protein'],
    is_featured: false,
  },
  {
    category: 'groceries',
    name: 'Organic Cold-Pressed Extra Virgin Olive Oil',
    slug: 'organic-extra-virgin-olive-oil',
    sku: 'GR-2001',
    description: 'First cold-pressed Mediterranean olive oil rich in antioxidants for salads, roasting, and daily cooking.',
    price: 749,
    compare_at_price: 899,
    stock: 28,
    unit: '750 ml Bottle',
    brand: 'TerraVerde',
    images: ['https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?auto=format&fit=crop&w=700&q=80'],
    specs: { Acidity: '< 0.4%', Certification: 'USDA Organic' },
    tags: ['organic', 'cooking', 'pantry'],
    is_featured: true,
  },
  {
    category: 'groceries',
    name: 'Aged Himalayan Basmati Rice',
    slug: 'aged-himalayan-basmati-rice',
    sku: 'GR-2002',
    description: 'Extra-long grain aromatic basmati rice aged for 24 months for fluffy, non-sticky perfection.',
    price: 540,
    compare_at_price: 620,
    stock: 60,
    unit: '5 kg Bag',
    brand: 'RoyalHarvest',
    images: ['https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=700&q=80'],
    specs: { GrainLength: '8.3 mm', Aging: '24 Months' },
    tags: ['staples', 'rice', 'bulk'],
    is_featured: false,
  },
  {
    category: 'groceries',
    name: 'Farm-Fresh Hass Avocados (Pack of 3)',
    slug: 'farm-fresh-hass-avocados',
    sku: 'GR-2003',
    description: 'Creamy, ripe-ready Hass avocados handpicked and cushioned for zero-bruise delivery.',
    price: 279,
    compare_at_price: 330,
    stock: 22,
    unit: '3 pcs',
    brand: 'GreenValley',
    images: ['https://images.unsplash.com/photo-1523049673857-eb18f1d7b578?auto=format&fit=crop&w=700&q=80'],
    specs: { Ripeness: 'Ready in 1-2 days', Storage: 'Cool & Dry' },
    tags: ['produce', 'fresh', 'fruit'],
    is_featured: true,
  },
  {
    category: 'household',
    name: 'Borosilicate Glass Meal Prep Containers (Set of 5)',
    slug: 'borosilicate-glass-meal-prep-containers',
    sku: 'HH-3001',
    description: 'Leak-proof, microwave-safe and freezer-safe glass containers with snap-lock silicone lids.',
    price: 1199,
    compare_at_price: 1499,
    stock: 19,
    unit: 'Set of 5',
    brand: 'NeatNest',
    images: ['https://images.unsplash.com/photo-1584568694244-14fbdf83bd30?auto=format&fit=crop&w=700&q=80'],
    specs: { Material: 'Borosilicate Glass', Capacity: '500ml - 1200ml' },
    tags: ['kitchen', 'storage', 'eco'],
    is_featured: true,
  },
  {
    category: 'household',
    name: 'Bamboo Bedside Organizer & Charging Tray',
    slug: 'bamboo-bedside-organizer-tray',
    sku: 'HH-3002',
    description: 'Natural sustainably sourced bamboo valet tray for keys, glasses, phone, and watch.',
    price: 699,
    compare_at_price: 850,
    stock: 8,
    unit: '1 pc',
    brand: 'EcoCraft',
    images: ['https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=700&q=80'],
    specs: { Material: '100% Bamboo', Dimensions: '28 x 18 cm' },
    tags: ['home', 'organizer', 'bamboo'],
    is_featured: false,
  },
  {
    category: 'cleaning',
    name: 'Plant-Based Multi-Surface Lavender Cleaner',
    slug: 'plant-based-multi-surface-cleaner',
    sku: 'CL-4001',
    description: 'Non-toxic, pet-safe botanical cleaner that cuts grease and leaves a calming lavender scent.',
    price: 249,
    compare_at_price: 299,
    stock: 52,
    unit: '750 ml Spray',
    brand: 'PureSpark',
    images: ['https://images.unsplash.com/photo-1583947215259-38e31be8751f?auto=format&fit=crop&w=700&q=80'],
    specs: { Formula: 'Biodegradable', SafeFor: 'Granite, Wood, Glass' },
    tags: ['eco', 'cleaning', 'lavender'],
    is_featured: false,
  },
  {
    category: 'cleaning',
    name: '360° Microfiber Spin Mop & Bucket System',
    slug: 'microfiber-spin-mop-bucket-system',
    sku: 'CL-4002',
    description: 'Stainless steel wringer basket with 2 ultra-absorbent microfiber mop heads and telescopic handle.',
    price: 1399,
    compare_at_price: 1799,
    stock: 14,
    unit: '1 Set',
    brand: 'CleanSweep',
    images: ['https://images.unsplash.com/photo-1563453392212-326f5e854473?auto=format&fit=crop&w=700&q=80'],
    specs: { Handle: 'Adjustable Steel', Refills: '2 Heads Included' },
    tags: ['mop', 'floor', 'home'],
    is_featured: true,
  },
  {
    category: 'gadgets',
    name: 'PulseFit Pro AMOLED Smartwatch',
    slug: 'pulsefit-pro-amoled-smartwatch',
    sku: 'GD-5001',
    description: '1.43" AMOLED display, SpO2 & heart rate tracking, Bluetooth calling, and 10-day battery life.',
    price: 2999,
    compare_at_price: 3999,
    stock: 16,
    unit: '1 Unit',
    brand: 'PulseTech',
    images: ['https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=700&q=80'],
    specs: { Display: '1.43" AMOLED', WaterResistance: 'IP68', Battery: '10 Days' },
    tags: ['smartwatch', 'fitness', 'wearable'],
    is_featured: true,
  },
  {
    category: 'gadgets',
    name: 'MagCharge 20000mAh 65W PD Power Bank',
    slug: 'magcharge-20000mah-65w-power-bank',
    sku: 'GD-5002',
    description: 'Fast-charging laptop & phone power bank with dual USB-C PD ports and digital LED battery readout.',
    price: 2199,
    compare_at_price: 2699,
    stock: 9,
    unit: '1 Unit',
    brand: 'VoltEdge',
    images: ['https://images.unsplash.com/photo-1609091839311-d5365f9ff1c5?auto=format&fit=crop&w=700&q=80'],
    specs: { Capacity: '20000 mAh', Output: '65W USB-C PD' },
    tags: ['powerbank', 'charging', 'travel'],
    is_featured: false,
  },
  {
    category: 'clothing',
    name: 'Supima Cotton Relaxed Crewneck Tee',
    slug: 'supima-cotton-relaxed-crewneck-tee',
    sku: 'CT-6001',
    description: 'Ultra-soft 220 GSM combed Supima cotton t-shirt with breathable weave and pre-shrunk fit.',
    price: 699,
    compare_at_price: 999,
    stock: 42,
    unit: 'Size M / L',
    brand: 'Loom & Co',
    images: ['https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=700&q=80'],
    specs: { Fabric: '100% Supima Cotton', Weight: '220 GSM' },
    tags: ['apparel', 'cotton', 'basics'],
    is_featured: true,
  },
  {
    category: 'clothing',
    name: 'CloudFleece Zip-Up Everyday Hoodie',
    slug: 'cloudfleece-zip-up-everyday-hoodie',
    sku: 'CT-6002',
    description: 'Cozy brushed-fleece hoodie with ribbed cuffs, kangaroo pockets, and durable YKK zipper.',
    price: 1499,
    compare_at_price: 1999,
    stock: 25,
    unit: 'Unisex',
    brand: 'Loom & Co',
    images: ['https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=700&q=80'],
    specs: { Material: '80% Cotton / 20% Poly', Fit: 'Relaxed' },
    tags: ['hoodie', 'winter', 'casual'],
    is_featured: false,
  },
  {
    category: 'electronics',
    name: 'StudioAir ANC Wireless Headphones',
    slug: 'studioair-anc-wireless-headphones',
    sku: 'EL-7001',
    description: 'Active Noise Cancelling over-ear headphones with 40mm drivers, 45-hour playtime, and USB-C fast charge.',
    price: 3499,
    compare_at_price: 4999,
    stock: 18,
    unit: '1 Unit',
    brand: 'SonicWave',
    images: ['https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=700&q=80'],
    specs: { ANC: 'Hybrid -38dB', Battery: '45 Hours', Bluetooth: '5.3' },
    tags: ['audio', 'headphones', 'wireless'],
    is_featured: true,
  },
  {
    category: 'electronics',
    name: 'Lumina Touch LED Desk Lamp with Wireless Charger',
    slug: 'lumina-touch-led-desk-lamp',
    sku: 'EL-7002',
    description: 'Eye-care dimmable LED desk lamp with 5 color temperatures and built-in 15W Qi wireless charging pad.',
    price: 1599,
    compare_at_price: 2100,
    stock: 7,
    unit: '1 Unit',
    brand: 'LuminaHome',
    images: ['https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=700&q=80'],
    specs: { Power: '12W LED + 15W Qi', Modes: '5 Color Temps' },
    tags: ['lamp', 'desk', 'led'],
    is_featured: false,
  },
  {
    category: 'personal-care',
    name: 'Botanical Vitamin C & Hyaluronic Glow Serum',
    slug: 'botanical-vitamin-c-glow-serum',
    sku: 'PC-8001',
    description: 'Dermatologist-tested 15% Vitamin C + Hyaluronic Acid serum for radiant, hydrated skin.',
    price: 599,
    compare_at_price: 799,
    stock: 38,
    unit: '30 ml Dropper',
    brand: 'AuraSkin',
    images: ['https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&w=700&q=80'],
    specs: { Actives: '15% Vit C + HA', CrueltyFree: 'Yes' },
    tags: ['skincare', 'serum', 'vegan'],
    is_featured: true,
  },
  {
    category: 'personal-care',
    name: 'Bamboo Charcoal & Tea Tree Body Wash',
    slug: 'bamboo-charcoal-tea-tree-body-wash',
    sku: 'PC-8002',
    description: 'Deep-cleansing sulfate-free shower gel infused with activated charcoal and Australian tea tree oil.',
    price: 329,
    compare_at_price: 399,
    stock: 44,
    unit: '500 ml Pump',
    brand: 'AuraSkin',
    images: ['https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=700&q=80'],
    specs: { ParabenFree: 'Yes', Volume: '500 ml' },
    tags: ['bath', 'grooming', 'natural'],
    is_featured: false,
  },
  {
    category: 'beverages',
    name: 'Single-Origin Arabica Medium Roast Coffee',
    slug: 'single-origin-arabica-coffee',
    sku: 'BV-9001',
    description: 'Whole-bean Chikmagalur Arabica coffee with tasting notes of dark chocolate and toasted hazelnut.',
    price: 479,
    compare_at_price: 550,
    stock: 30,
    unit: '250 g Pouch',
    brand: 'RoastTheory',
    images: ['https://images.unsplash.com/photo-1559056199-641a0ac8b55e?auto=format&fit=crop&w=700&q=80'],
    specs: { Roast: 'Medium', Grind: 'Whole Bean / Pour Over' },
    tags: ['coffee', 'arabica', 'morning'],
    is_featured: true,
  },
  {
    category: 'stationery',
    name: 'Hardcover Dotted A5 Grid Journal & Brass Pen',
    slug: 'hardcover-dotted-a5-journal-set',
    sku: 'ST-1001',
    description: '120 GSM bleed-proof ivory paper notebook paired with a weighted matte-black rollerball pen.',
    price: 449,
    compare_at_price: 599,
    stock: 33,
    unit: '2-Piece Set',
    brand: 'PaperCraft',
    images: ['https://images.unsplash.com/photo-1531346878377-a5be20888e57?auto=format&fit=crop&w=700&q=80'],
    specs: { Pages: '192 Dotted', PaperWeight: '120 GSM' },
    tags: ['notebook', 'office', 'gift'],
    is_featured: false,
  },
];

const COUPONS = [
  {
    code: 'WELCOME10',
    description: '10% off up to ₹250 on orders above ₹299',
    discount_type: 'percent',
    discount_value: 10,
    min_order_amount: 299,
    max_discount: 250,
  },
  {
    code: 'FRESH50',
    description: 'Flat ₹50 off on orders above ₹499',
    discount_type: 'fixed',
    discount_value: 50,
    min_order_amount: 499,
    max_discount: null,
  },
  {
    code: 'GADGET15',
    description: '15% off up to ₹600 on orders above ₹1500',
    discount_type: 'percent',
    discount_value: 15,
    min_order_amount: 1500,
    max_discount: 600,
  },
];

const BANNERS = [
  {
    title: 'Fresh Groceries & Daily Essentials in 30 Mins',
    subtitle: 'Handpicked produce, pantry staples, and household care delivered right to your door.',
    badge: 'Express Delivery',
    cta_text: 'Shop Groceries',
    cta_link: '/shop?category=groceries',
    image_url: 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1000&q=80',
    bg_gradient: 'from-emerald-600 via-teal-600 to-cyan-700',
    sort_order: 1,
  },
  {
    title: 'Smart Gadgets & Audio Upgrade Sale',
    subtitle: 'Save up to 30% on ANC headphones, AMOLED smartwatches, and fast PD power banks.',
    badge: 'Tech Deals',
    cta_text: 'Explore Electronics',
    cta_link: '/shop?category=electronics',
    image_url: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=1000&q=80',
    bg_gradient: 'from-indigo-600 via-violet-600 to-purple-700',
    sort_order: 2,
  },
  {
    title: 'Clean Home, Green Planet',
    subtitle: 'Plant-based cleaning sprays, glass meal prep kits, and sustainable household goods.',
    badge: 'Eco Collection',
    cta_text: 'Shop Household',
    cta_link: '/shop?category=household',
    image_url: 'https://images.unsplash.com/photo-1556911220-bff31c812dba?auto=format&fit=crop&w=1000&q=80',
    bg_gradient: 'from-amber-500 via-orange-600 to-rose-600',
    sort_order: 3,
  },
];

export async function seedIfEmpty() {
  const existingUsers = await query('SELECT COUNT(*)::int AS count FROM users');

  // Reconcile old local databases once. Password changes made after this
  // migration then remain intact across later restarts.
  const adminEmail = config.bootstrapAdmin.email.trim().toLowerCase();
  const adminPassword = config.bootstrapAdmin.password;
  if (adminEmail && adminPassword) {
    const migration = `bootstrap_admin_${adminEmail}`;
    const { rows: migrationRows } = await query(
      'SELECT migration FROM app_migrations WHERE migration = $1',
      [migration]
    );
    if (!migrationRows.length) {
      const adminHash = await bcrypt.hash(adminPassword, 10);
      await query(
        `INSERT INTO users (name, email, password_hash, phone, role)
         VALUES ($1, $2, $3, $4, 'admin')
         ON CONFLICT (email) DO UPDATE SET
           name = EXCLUDED.name,
           password_hash = EXCLUDED.password_hash,
           role = 'admin',
           is_active = TRUE,
           updated_at = NOW()`,
        ['Admin User', adminEmail, adminHash, '+91 98765 00001']
      );
      await query('INSERT INTO app_migrations (migration) VALUES ($1)', [migration]);
    }
  }

  if (existingUsers.rows[0].count > 0) {
    return;
  }

  console.log('[Seed] Seeding FreshMart database...');

  // Settings
  for (const [key, value] of Object.entries(config.storeDefaults)) {
    await query(
      `INSERT INTO store_settings (key, value) VALUES ($1, $2)
       ON CONFLICT (key) DO NOTHING`,
      [key, JSON.stringify(value)]
    );
  }

  // Users
  const userHash = await bcrypt.hash('User@123', 10);

  const userRes = await query(
    `INSERT INTO users (name, email, password_hash, phone, role)
     VALUES ($1, $2, $3, $4, 'user') RETURNING id`,
    ['Aarav Sharma', 'user@freshmart.local', userHash, '+91 98765 43210']
  );
  const userId = userRes.rows[0].id;

  // Address for demo user
  await query(
    `INSERT INTO addresses (user_id, label, recipient_name, phone, street, city, state, postal_code, country, is_default)
     VALUES ($1, 'Home', 'Aarav Sharma', '+91 98765 43210', '42 Indiranagar 100ft Road, Apt 4B', 'Bengaluru', 'Karnataka', '560038', 'India', TRUE)`,
    [userId]
  );

  // Categories
  const categoryMap = new Map();
  for (const cat of CATEGORIES) {
    const res = await query(
      `INSERT INTO categories (name, slug, description, icon, image_url, sort_order)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING id, slug`,
      [cat.name, cat.slug, cat.description, cat.icon, cat.image_url, cat.sort_order]
    );
    categoryMap.set(res.rows[0].slug, res.rows[0].id);
  }

  // Products
  const productIds = [];
  for (const prod of PRODUCTS) {
    const catId = categoryMap.get(prod.category) || null;
    const res = await query(
      `INSERT INTO products (
        category_id, name, slug, sku, description, price, compare_at_price,
        stock, unit, brand, images, specs, tags, rating_avg, rating_count, is_featured
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13, 4.7, 1, $14)
      RETURNING id, name, price, images`,
      [
        catId,
        prod.name,
        prod.slug,
        prod.sku,
        prod.description,
        prod.price,
        prod.compare_at_price,
        prod.stock,
        prod.unit,
        prod.brand,
        JSON.stringify(prod.images),
        JSON.stringify(prod.specs),
        JSON.stringify(prod.tags),
        prod.is_featured,
      ]
    );
    productIds.push(res.rows[0]);

    // Add initial review
    await query(
      `INSERT INTO reviews (product_id, user_id, rating, title, comment)
       VALUES ($1, $2, 5, 'Great quality!', 'Super fast delivery and exactly as described.')`,
      [res.rows[0].id, userId]
    );
  }

  // Coupons & Banners
  for (const c of COUPONS) {
    await query(
      `INSERT INTO coupons (code, description, discount_type, discount_value, min_order_amount, max_discount)
       VALUES ($1,$2,$3,$4,$5,$6)`,
      [c.code, c.description, c.discount_type, c.discount_value, c.min_order_amount, c.max_discount]
    );
  }

  for (const b of BANNERS) {
    await query(
      `INSERT INTO banners (title, subtitle, badge, cta_text, cta_link, image_url, bg_gradient, sort_order)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
      [b.title, b.subtitle, b.badge, b.cta_text, b.cta_link, b.image_url, b.bg_gradient, b.sort_order]
    );
  }

  // Sample historical orders for Analytics & Order History
  const sampleAddr = {
    label: 'Home',
    recipient_name: 'Aarav Sharma',
    phone: '+91 98765 43210',
    street: '42 Indiranagar 100ft Road, Apt 4B',
    city: 'Bengaluru',
    state: 'Karnataka',
    postal_code: '560038',
    country: 'India',
  };

  const sampleOrders = [
    {
      num: 'FM-100201-A1',
      daysAgo: 3,
      prod: productIds[0],
      qty: 2,
      method: 'razorpay_test',
      payStatus: 'paid',
      ordStatus: 'delivered',
    },
    {
      num: 'FM-100202-B2',
      daysAgo: 1,
      prod: productIds[9],
      qty: 1,
      method: 'upi_test',
      payStatus: 'paid',
      ordStatus: 'out_for_delivery',
    },
    {
      num: 'FM-100203-C3',
      daysAgo: 0,
      prod: productIds[2],
      qty: 1,
      method: 'cod',
      payStatus: 'pending',
      ordStatus: 'confirmed',
    },
  ];

  for (const so of sampleOrders) {
    const subtotal = Number(so.prod.price) * so.qty;
    const deliveryFee = subtotal >= 499 ? 0 : 40;
    const tax = Number((subtotal * 0.05).toFixed(2));
    const total = Number((subtotal + deliveryFee + tax).toFixed(2));
    const ordRes = await query(
      `INSERT INTO orders (
        order_number, user_id, shipping_address, subtotal, discount_amount,
        delivery_fee, tax_amount, total_amount, payment_method, payment_status,
        order_status, tracking_history, created_at
      ) VALUES ($1,$2,$3,$4,0,$5,$6,$7,$8,$9,$10,$11, NOW() - ($12 || ' days')::interval)
      RETURNING id`,
      [
        so.num,
        userId,
        JSON.stringify(sampleAddr),
        subtotal,
        deliveryFee,
        tax,
        total,
        so.method,
        so.payStatus,
        so.ordStatus,
        JSON.stringify([
          {
            status: 'placed',
            title: 'Order Placed',
            description: 'Order received by FreshMart.',
            timestamp: new Date().toISOString(),
          },
          {
            status: so.ordStatus,
            title: `Order ${so.ordStatus.replace(/_/g, ' ')}`,
            description: 'Updated by fulfillment center.',
            timestamp: new Date().toISOString(),
          },
        ]),
        String(so.daysAgo),
      ]
    );
    await query(
      `INSERT INTO order_items (order_id, product_id, product_name, product_image, unit_price, quantity, total_price)
       VALUES ($1,$2,$3,$4,$5,$6,$7)`,
      [
        ordRes.rows[0].id,
        so.prod.id,
        so.prod.name,
        Array.isArray(so.prod.images) && so.prod.images[0] ? so.prod.images[0] : '',
        Number(so.prod.price),
        so.qty,
        subtotal,
      ]
    );
  }

  await query(
    `INSERT INTO notifications (user_id, title, message, type, link)
     VALUES ($1, 'Welcome to FreshMart!', 'Your demo account is ready. Try WELCOME10 at checkout.', 'promo', '/shop')`,
    [userId]
  );

  console.log('[Seed] Seed complete.');
}

const isDirectRun = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isDirectRun) {
  initDb()
    .then(() => seedIfEmpty())
    .then(() => closeDb())
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('[Seed] Error:', err);
      process.exit(1);
    });
}
