import { admin } from './admin.js';
import { auth, customer } from './auth.js';
import { safeJsonParse, checkStockAvailable, ensureStockTakenColumn } from './stock.js';

// ব্যাকএন্ড API (D1 + R2): প্রোডাক্ট, ব্যানার, সেটিংস, কুপন, অর্ডার
const json = (data, status = 200) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
const fail = (error, status = 400) => json({ error }, status);
const all = async (env, sql, ...args) => (await env.DB.prepare(sql).bind(...args).all()).results;
const one = (env, sql, ...args) => env.DB.prepare(sql).bind(...args).first();

const normalizeMediaUrl = u => (typeof u === 'string'
  ? u.replace(/^https?:\/\/(?:www\.)?simorina\.com(\/media\/)/i, '$1')
  : u);

const product = p => ({
  ...p,
  categories: safeJsonParse(p.categories, []),
  colors: safeJsonParse(p.colors, []),
  sizes: p.stitching === 'both' ? [...new Set([...safeJsonParse(p.sizes, []), 'Unstitched'])] : safeJsonParse(p.sizes, []),
  images: safeJsonParse(p.images, []).map(normalizeMediaUrl),
  in_stock: !!p.in_stock
});

// লগইন ছাড়া ট্র্যাকিং: কোড ও ফোন দুটোই মিলতে হবে; নাম-ঠিকানা ফেরত যায় না
async function trackOrder(request, env) {
  const key = 't:' + (request.headers.get('CF-Connecting-IP') || '');
  if ((await one(env, `SELECT count(*) n FROM login_attempts WHERE ip=? AND at>datetime('now','-15 minutes')`, key)).n >= 20) return fail('অনেকবার চেষ্টা হয়েছে, ১৫ মিনিট পরে আসুন', 429);
  await env.DB.prepare('INSERT INTO login_attempts (ip) VALUES (?)').bind(key).run();
  const b = await request.json().catch(() => ({}));
  const code = String(b.code || '').toUpperCase().replace(/[^0-9A-Z]/g, '').replace(/^ORD/, '');
  const order = await one(env, `SELECT order_code,status,total,created_at FROM orders WHERE upper(order_code)=? AND phone=? ORDER BY created_at DESC LIMIT 1`, '#ORD-' + code, String(b.phone || ''));
  return order ? json(order) : fail('এই কোড ও নম্বরে কোনো অর্ডার পাওয়া যায়নি', 404);
}

async function settings(env) {
  const row = await one(env, 'SELECT data FROM site_settings WHERE id=1');
  return row ? safeJsonParse(row.data, {}) : {};
}

// পপ-আপ অফার: চালু থাকলে ও আজ (ঢাকা) তারিখের ভেতরে হলে
async function liveOffer(env) {
  const o = (await settings(env)).settings?.offer;
  const today = new Date(Date.now() + 6 * 3600e3).toISOString().slice(0, 10);
  return o?.on && o.start <= today && today <= o.end ? o : null;
}
// ডাটাবেসের দাম বদলায় না, শুধু দেখানো ও অর্ডারের দাম; দুই ছাড় যোগ হয় না
function withOffer(p, o) {
  const pct = !o ? 0 : o.pick > 0 && o.ids?.includes(p.id) ? o.pick : o.all > 0 ? o.all : 0;
  return pct ? { ...p, sale_price: Math.round(p.price * (100 - Math.min(pct, 90)) / 100), offer: pct } : p;
}

async function discountFor(env, code, subtotal) {
  if ((await liveOffer(env))?.all > 0) return null;
  const c = await one(env, `SELECT * FROM coupons WHERE code=? AND active=1 AND min_order<=?
    AND (expiry_date IS NULL OR expiry_date>=date('now','+6 hours'))
    AND (max_uses IS NULL OR used_count<max_uses)`, code, subtotal);
  if (!c) return null;
  return Math.min(subtotal, Math.floor(c.discount_type === 'percent' ? subtotal * c.discount_value / 100 : c.discount_value));
}

const text = (v, min, max) => typeof v === 'string' && v.trim().length >= min && v.trim().length <= max ? v.trim() : null;
const newCode = () => '#ORD-' + Array.from(crypto.getRandomValues(new Uint8Array(4)), n => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[n % 32]).join('');

async function placeOrder(request, env) {
  const b = await request.json().catch(() => null);
  if (!b) return fail('invalid request');
  const name = text(b.customer_name, 2, 80), address = text(b.address, 8, 400), phone = text(b.phone, 11, 11);
  if (!name || !address || !/^01[3-9]\d{8}$/.test(phone || '')) return fail('invalid customer details');
  if (!['inside', 'outside'].includes(b.delivery_area)) return fail('invalid delivery area');
  if (!Array.isArray(b.items) || b.items.length < 1 || b.items.length > 30) return fail('invalid items');

  const recent = await one(env, `SELECT count(*) n FROM orders WHERE phone=? AND manual=0
    AND created_at>strftime('%Y-%m-%dT%H:%M:%fZ','now','-1 hour')`, phone);
  if (recent.n >= 3) return fail('too many orders', 429);

  const items = [];
  let subtotal = 0, couponBase = 0;
  const offer = await liveOffer(env);
  for (const item of b.items) {
    const row = await one(env, 'SELECT * FROM products WHERE id=? AND in_stock=1', String(item?.product_id || ''));
    if (!row) return fail('product unavailable');
    const p = withOffer(product(row), offer), qty = item.qty;
    if (!Number.isInteger(qty) || qty < 1 || qty > 20 || !p.sizes.includes(item.size) || !p.colors.includes(item.color)) return fail('invalid item');
    const price = p.sale_price ?? p.price;
    subtotal += price * qty;
    if (!p.offer) couponBase += price * qty;
    items.push({ product_id: p.id, sku: p.sku, name: p.title, size: item.size, color: item.color, qty, price });
  }

  // স্টক সংখ্যা দেওয়া থাকলে অর্ডার নেওয়ার আগেই পর্যাপ্ত স্টক চেক করা হয়
  const stockCheck = await checkStockAvailable(env.DB, items);
  if (!stockCheck.ok) return fail('product unavailable');

  const s = (await settings(env)).settings || {};
  const delivery = Number(s.freeOver) > 0 && subtotal >= Number(s.freeOver) ? 0 : Number(b.delivery_area === 'inside' ? s.feeInside ?? 80 : s.feeOutside ?? 150);
  const coupon = String(b.coupon_code || '').trim().toUpperCase() || null;
  let discount = 0;
  if (coupon) {
    discount = couponBase ? await discountFor(env, coupon, couponBase) : null;
    if (discount === null) return fail('invalid coupon');
    const used = await env.DB.prepare('UPDATE coupons SET used_count=used_count+1 WHERE code=? AND (max_uses IS NULL OR used_count<max_uses)').bind(coupon).run();
    if (!used.meta.changes) return fail('invalid coupon');
  }
  const hasStockCol = await ensureStockTakenColumn(env);
  const total = subtotal - discount + delivery;
  const userId = (await customer(request, env))?.id ?? null;
  let lastError = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    const order_code = newCode();
    try {
      const sql = hasStockCol
        ? `INSERT INTO orders (order_code,customer_name,phone,address,delivery_area,items,subtotal,delivery_charge,total,coupon_code,discount,user_id,stock_taken) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,0)`
        : `INSERT INTO orders (order_code,customer_name,phone,address,delivery_area,items,subtotal,delivery_charge,total,coupon_code,discount,user_id) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`;
      await env.DB.prepare(sql).bind(order_code, name, phone, address, b.delivery_area, JSON.stringify(items), subtotal, delivery, total, coupon, discount, userId).run();
      return json({ order_code, subtotal, delivery_charge: delivery, discount, total }, 201);
    } catch (e) {
      lastError = e;
      if (!/UNIQUE.*order_code/i.test(e?.message || '')) break;
    }
  }
  if (coupon) await env.DB.prepare('UPDATE coupons SET used_count=MAX(used_count-1,0) WHERE code=?').bind(coupon).run();
  console.error(JSON.stringify({ message: 'placeOrder failed', error: lastError?.message || String(lastError) }));
  return fail('order failed, try again', 500);
}

export async function api(request, env, url, ctx) {
  const route = `${request.method} ${url.pathname}`;
  if (url.pathname.startsWith('/api/auth/')) return auth(request, env, url, ctx);
  if (url.pathname.startsWith('/api/admin/')) return admin(request, env, url, ctx);
  if (route === 'GET /api/products') {
    const offer = await liveOffer(env);
    return json((await all(env, 'SELECT * FROM products ORDER BY created_at DESC')).map(r => withOffer(product(r), offer)));
  }
  if (route === 'GET /api/banners') return json((await all(env, 'SELECT * FROM hero_banners WHERE is_active=1 ORDER BY sort_order, created_at DESC')).map(b => ({ ...b, image_url: normalizeMediaUrl(b.image_url) })));
  if (route === 'GET /api/settings') return json({ ...(await settings(env)), offer: await liveOffer(env) });
  if (route === 'POST /api/coupon') {
    const b = await request.json().catch(() => ({}));
    return json({ discount: await discountFor(env, String(b?.code || '').trim().toUpperCase(), Number(b?.subtotal) || 0) });
  }
  if (route === 'GET /api/blog') return json((await all(env, 'SELECT * FROM blog_posts WHERE is_published=1 ORDER BY created_at DESC LIMIT 50')).map(b => ({ ...b, image_url: normalizeMediaUrl(b.image_url) })));
  if (route === 'GET /api/reviews') return json(await all(env, 'SELECT * FROM reviews WHERE is_approved=1 ORDER BY created_at DESC LIMIT 20'));
  if (route === 'POST /api/reviews') {
    const b = await request.json().catch(() => ({}));
    const name = text(b?.name, 2, 80), comment = text(b?.comment, 5, 1000);
    if (!name || !comment || !Number.isInteger(b.rating) || b.rating < 1 || b.rating > 5) return fail('invalid review');
    if ((await one(env, 'SELECT count(*) n FROM reviews WHERE is_approved=0')).n >= 100) return fail('try later', 429);
    await env.DB.prepare('INSERT INTO reviews (name,role,rating,comment,product_id) VALUES (?,?,?,?,(SELECT id FROM products WHERE id=?))')
      .bind(name, String(b.role || '').slice(0, 80), b.rating, comment, b.product_id || null).run();
    return json({ ok: true }, 201);
  }
  if (route === 'POST /api/orders') return placeOrder(request, env);
  if (route === 'POST /api/track') return trackOrder(request, env);
  return fail('not found', 404);
}

export async function media(env, url) {
  let key;
  try {
    key = decodeURIComponent(url.pathname.slice('/media/'.length));
  } catch {
    return new Response('Bad Request', { status: 400 });
  }
  if (!key || key.includes('..') || key.includes('/') || key.includes('\\')) {
    return new Response('Not found', { status: 404 });
  }
  const file = await env.MEDIA.get(key);
  if (!file) return new Response('Not found', { status: 404 });
  return new Response(file.body, { headers: { 'Content-Type': file.httpMetadata?.contentType || 'application/octet-stream', 'Cache-Control': 'public, max-age=31536000' } });
}
