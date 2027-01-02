// অ্যাডমিন ব্যাকএন্ড: লগইন, প্রোডাক্ট, ছবি, অর্ডার
import { safeJsonParse, SOLD_STATUSES, ensureStockTakenColumn, moveStock, reconcileOrderUpdate, reconcileOrderDelete } from './stock.js';

const json = (data, status = 200, headers = {}) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store', ...headers } });
const fail = (error, status = 400) => json({ error }, status);
const hex = buf => Array.from(new Uint8Array(buf), b => b.toString(16).padStart(2, '0')).join('');
export const random = () => hex(crypto.getRandomValues(new Uint8Array(32)));
export const sha = async s => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
const run = (env, sql, ...a) => env.DB.prepare(sql).bind(...a).run();
const one = (env, sql, ...a) => env.DB.prepare(sql).bind(...a).first();
const all = async (env, sql, ...a) => (await env.DB.prepare(sql).bind(...a).all()).results;

export async function safeEqual(a, b) {
  const enc = new TextEncoder();
  const [ha, hb] = await Promise.all([
    crypto.subtle.digest('SHA-256', enc.encode(String(a ?? ''))),
    crypto.subtle.digest('SHA-256', enc.encode(String(b ?? '')))
  ]);
  return crypto.subtle.timingSafeEqual(ha, hb);
}

export async function hash(password, salt = random()) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(salt), iterations: 100000 }, key, 256);
  return `${salt}:${hex(bits)}`;
}

export async function cleanupAuthTables(env) {
  try {
    await run(env, `DELETE FROM sessions WHERE expires_at <= datetime('now')`);
    await run(env, `DELETE FROM login_attempts WHERE at <= datetime('now', '-1 day')`);
  } catch (e) {
    console.error(JSON.stringify({ message: 'auth cleanup failed', error: e?.message || String(e) }));
  }
}

function validImageBytes(buf, type) {
  const b = new Uint8Array(buf);
  if (b.length < 12) return false;
  if (type === 'image/jpeg') return b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
  if (type === 'image/png') return b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47;
  if (type === 'image/webp') {
    return b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46
      && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50;
  }
  return false;
}

async function startSession(env, userId) {
  const token = random();
  await run(env, `INSERT INTO sessions (token_hash,user_id,expires_at) VALUES (?,?,datetime('now','+7 days'))`, await sha(token), userId);
  return json({ ok: true }, 200, { 'Set-Cookie': `session=${token}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=604800` });
}

function productValues(b) {
  const list = v => (Array.isArray(v) ? v : []).map(x => String(x).trim()).filter(Boolean).slice(0, 20);
  const title = String(b.title || '').trim(), price = Number(b.price);
  const sale = b.sale_price ? Number(b.sale_price) : null;
  const images = list(b.images), colors = list(b.colors), sizes = list(b.sizes);
  if (!title || !Number.isInteger(price) || price <= 0 || !images.length || !colors.length || !sizes.length) return null;
  if (sale !== null && !(Number.isInteger(sale) && sale > 0 && sale < price)) return null;
  return [title.slice(0, 150), price, sale, JSON.stringify(list(b.categories)), JSON.stringify(colors), JSON.stringify(sizes), JSON.stringify(images), b.in_stock ? 1 : 0];
}

function validateRecord(table, values, isUpdate) {
  const has = k => Object.hasOwn(values, k) && values[k] !== undefined;
  if (table === 'products') {
    if (has('title') && !String(values.title || '').trim()) return 'প্রোডাক্টের নাম দিন';
    if (has('price') && !(Number(values.price) > 0)) return 'সঠিক দাম দিন';
    if (has('sale_price') && values.sale_price !== null && values.sale_price !== '') {
      const s = Number(values.sale_price);
      if (!(s > 0)) return 'সেল প্রাইস সঠিক নয়';
      if (has('price') && s >= Number(values.price)) return 'সেল প্রাইস অবশ্যই দামের চেয়ে কম হতে হবে';
    }
    if (has('gender') && !['women', 'kids'].includes(values.gender)) return 'সঠিক জেন্ডার দিন';
    if (has('stitching') && !['unstitched', 'stitched', 'both'].includes(values.stitching)) return 'সঠিক স্টিচিং ধরন দিন';
    if (!isUpdate && (!Array.isArray(values.images) || !values.images.length)) return 'অন্তত একটি ছবি দিন';
  }
  if (table === 'coupons') {
    if (has('code')) {
      const c = String(values.code || '').trim().toUpperCase();
      if (c.length < 3 || c.length > 30) return 'কুপন কোড ৩–৩০ অক্ষরের হতে হবে';
      values.code = c;
    }
    if (has('discount_type') && !['percent', 'fixed'].includes(values.discount_type)) return 'সঠিক ছাড়ের ধরন দিন';
    if (has('discount_value') && !(Number(values.discount_value) > 0)) return 'ছাড়ের পরিমাণ সঠিক নয়';
    if (has('discount_type') && values.discount_type === 'percent' && has('discount_value') && Number(values.discount_value) > 100) return 'শতকরা ছাড় ১০০%-এর বেশি হতে পারবে না';
    if (has('min_order') && Number(values.min_order) < 0) return 'সর্বনিম্ন অর্ডার ঋণাত্মক হতে পারবে না';
  }
  if (table === 'orders') {
    if (has('status') && !['Pending', 'Confirmed', 'Shipped', 'Delivered', 'Cancelled'].includes(values.status)) return 'অর্ডারের স্ট্যাটাস সঠিক নয়';
    if (has('delivery_area') && !['inside', 'outside'].includes(values.delivery_area)) return 'ডেলিভারি এরিয়া সঠিক নয়';
  }
  if (table === 'product_private') {
    if (has('cost_price') && values.cost_price !== null && Number(values.cost_price) < 0) return 'ক্রয় মূল্য ঋণাত্মক হতে পারবে না';
    if (has('stock_qty') && values.stock_qty !== null && (!Number.isInteger(Number(values.stock_qty)) || Number(values.stock_qty) < 0)) return 'স্টক সংখ্যা সঠিক নয়';
  }
  if (table === 'order_returns') {
    if (has('refund') && Number(values.refund) < 0) return 'রিফান্ড টাকা ঋণাত্মক হতে পারবে না';
  }
  if (table === 'hero_banners') {
    if (has('image_url') && !/^(\/media\/|https:\/\/|assets\/)/.test(String(values.image_url || ''))) return 'ব্যানার ছবির লিংক সঠিক নয়';
  }
  if (table === 'reviews') {
    if (has('rating') && (!Number.isInteger(Number(values.rating)) || Number(values.rating) < 1 || Number(values.rating) > 5)) return 'রেটিং ১–৫ হতে হবে';
  }
  return null;
}

const VALID_MEDIA_KEY = /^[0-9a-zA-Z._-]{1,120}$/;

async function deleteUnusedMedia(env, rawKeys) {
  const keys = [...new Set((Array.isArray(rawKeys) ? rawKeys : []).map(k => String(k || '').trim()).filter(k => VALID_MEDIA_KEY.test(k) && !k.includes('..')))];
  if (!keys.length) return { deleted: [] };
  const [prods, banners, blogs] = await Promise.all([
    all(env, 'SELECT images FROM products'),
    all(env, 'SELECT image_url FROM hero_banners'),
    all(env, 'SELECT image_url FROM blog_posts')
  ]);
  const used = new Set();
  const track = url => {
    const m = /\/media\/([^?#]+)/.exec(String(url || ''));
    if (m) { try { used.add(decodeURIComponent(m[1])); } catch {} }
  };
  for (const p of prods) for (const u of safeJsonParse(p.images, [])) track(u);
  for (const b of banners) track(b.image_url);
  for (const b of blogs) track(b.image_url);

  const deleted = [];
  for (const key of keys) {
    if (used.has(key)) continue;
    await env.MEDIA.delete(key);
    deleted.push(key);
  }
  return { deleted };
}

export async function admin(request, env, url, ctx) {
  const path = url.pathname.slice('/api/admin/'.length), method = request.method;
  if (method !== 'GET' && request.headers.get('Origin') !== url.origin) return fail('forbidden', 403);
  const body = () => request.json().catch(() => ({}));

  if (method === 'POST' && (path === 'setup' || path === 'login')) {
    if (ctx) ctx.waitUntil(cleanupAuthTables(env));
    const ip = request.headers.get('CF-Connecting-IP') || '';
    const tries = await one(env, `SELECT count(*) n FROM login_attempts WHERE ip=? AND at>datetime('now','-15 minutes')`, ip);
    if (tries.n >= 8) return fail('অনেকবার চেষ্টা হয়েছে, ১৫ মিনিট পরে আসুন', 429);
    await run(env, 'INSERT INTO login_attempts (ip) VALUES (?)', ip);
    const b = await body();
    const email = String(b.email || '').trim().toLowerCase(), password = String(b.password || '');
    if (!email.includes('@') || password.length < 10) return fail('ইমেইল ও কমপক্ষে ১০ অক্ষরের পাসওয়ার্ড দিন');
    if (path === 'setup') {
      const used = await run(env, 'DELETE FROM setup_codes WHERE code_hash=?', await sha(String(b.code || '').trim()));
      if (!used.meta.changes) return fail('সেটআপ কোড ভুল বা ব্যবহৃত');
      const user = await one(env, 'INSERT INTO users (email,password_hash,is_admin) VALUES (?,?,1) RETURNING id', email, await hash(password));
      return startSession(env, user.id);
    }
    const user = await one(env, 'SELECT id,password_hash FROM users WHERE email=? AND is_admin=1', email);
    const salt = user?.password_hash?.split(':')[0];
    if (!user || !salt || !(await safeEqual(await hash(password, salt), user.password_hash))) {
      return fail('ইমেইল বা পাসওয়ার্ড ভুল', 401);
    }
    return startSession(env, user.id);
  }

  const token = (request.headers.get('Cookie') || '').match(/(?:^|; )session=([0-9a-f]{64})/)?.[1];
  const me = token && await one(env, `SELECT u.id, u.email FROM sessions s JOIN users u ON u.id=s.user_id
    WHERE s.token_hash=? AND s.expires_at>datetime('now') AND u.is_admin=1`, await sha(token));
  if (!me) return fail('লগইন করুন', 401);

  const [kind, id] = path.split('/');
  if (kind === 'me') return json({ user: me });
  if (kind === 'password' && method === 'POST') {
    const b = await body(), current = String(b.current || ''), next = String(b.password || '');
    if (next.length < 10 || next.length > 200) return fail('নতুন পাসওয়ার্ড কমপক্ষে ১০ অক্ষরের দিন');
    // ১৫ মিনিটে ৫ বারের বেশি ভুল হলে আটকে যায়
    const key = 'pw:' + me.id;
    if ((await one(env, `SELECT count(*) n FROM login_attempts WHERE ip=? AND at>datetime('now','-15 minutes')`, key)).n >= 5) return fail('অনেকবার ভুল হয়েছে, পরে চেষ্টা করুন', 429);
    const row = await one(env, 'SELECT password_hash FROM users WHERE id=?', me.id);
    const salt = row?.password_hash?.split(':')[0];
    if (!salt || !(await safeEqual(await hash(current, salt), row.password_hash))) {
      await run(env, 'INSERT INTO login_attempts (ip) VALUES (?)', key);
      return fail('বর্তমান পাসওয়ার্ড ভুল', 403);
    }
    await run(env, 'UPDATE users SET password_hash=? WHERE id=?', await hash(next), me.id);
    await run(env, 'DELETE FROM sessions WHERE user_id=? AND token_hash<>?', me.id, await sha(token));
    await run(env, 'DELETE FROM login_attempts WHERE ip=?', key);
    await run(env, 'INSERT INTO activity_logs (actor,action,table_name,item) VALUES (?,?,?,?)', me.email, 'UPDATE', 'users', 'admin password changed');
    return json({ ok: true });
  }
  if (kind === 'users') {
    await env.DB.prepare('CREATE TABLE IF NOT EXISTS google_users (sub TEXT PRIMARY KEY, user_id TEXT NOT NULL)').run();
    const { results } = await env.DB.prepare(`SELECT id, email, full_name, phone, created_at, EXISTS(SELECT 1 FROM google_users g WHERE g.user_id=users.id) AS google
      FROM users WHERE is_admin=0 ORDER BY created_at DESC`).all();
    return json({ users: results });
  }
  if (kind === 'registered') {
    const { results } = await env.DB.prepare('SELECT email FROM users WHERE is_admin=0').all();
    return json({ phones: results.map(u => u.email.split('@')[0]).filter(p => /^01\d{9}$/.test(p)) });
  }
  if (kind === 'reset-password' && method === 'POST') {
    const phone = String((await body()).phone || '').replace(/\D/g, '').slice(-11);
    if (!/^01[3-9]\d{8}$/.test(phone)) return fail('সঠিক মোবাইল নম্বর নেই');
    // শুধু লগইন আইডি দিয়ে মেলানো হয়; প্রোফাইলের ফোন যে কেউ বদলাতে পারে
    const user = await one(env, 'SELECT id FROM users WHERE email=? AND is_admin=0', phone + '@phone.happy-web-blush-two.vercel.app');
    if (!user) return fail('এই নম্বরে কোনো অ্যাকাউন্ট নেই', 404);
    const password = random().slice(0, 10);
    await run(env, 'UPDATE users SET password_hash=? WHERE id=?', await hash(password), user.id);
    await run(env, 'DELETE FROM sessions WHERE user_id=?', user.id);
    await run(env, 'INSERT INTO activity_logs (actor,action,table_name,item) VALUES (?,?,?,?)', me.email, 'update', 'users', 'password reset ' + phone);
    return json({ password });
  }
  if (kind === 'db' && method === 'POST') return query(env, await body(), me);
  if (kind === 'logout' && method === 'POST') { await run(env, 'DELETE FROM sessions WHERE token_hash=?', await sha(token)); return json({ ok: true }); }
  if (kind === 'media' && id === 'delete' && method === 'POST') {
    const b = await body();
    return json(await deleteUnusedMedia(env, b.keys));
  }
  if (kind === 'upload' && method === 'POST') {
    const type = request.headers.get('Content-Type');
    const ext = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }[type];
    const len = Number(request.headers.get('Content-Length') || 0);
    if (!ext || len > 5e6) return fail('JPG, PNG বা WebP ছবি দিন (সর্বোচ্চ ৫ MB)');
    const data = await request.arrayBuffer();
    if (!data.byteLength || data.byteLength > 5e6 || !validImageBytes(data, type)) {
      return fail('সঠিক JPG, PNG বা WebP ছবি দিন (সর্বোচ্চ ৫ MB)');
    }
    const key = `${random().slice(0, 24)}.${ext}`;
    await env.MEDIA.put(key, data, { httpMetadata: { contentType: type } });
    return json({ url: `/media/${key}` });
  }
  if (kind === 'products') {
    if (method === 'DELETE') {
      const old = await one(env, 'SELECT images FROM products WHERE id=?', id);
      await run(env, 'DELETE FROM products WHERE id=?', id);
      if (old) {
        const keys = safeJsonParse(old.images, []).map(u => /\/media\/([^?#]+)/.exec(u)?.[1]).filter(Boolean);
        if (keys.length) await deleteUnusedMedia(env, keys);
      }
      return json({ ok: true });
    }
    if (method === 'POST' || method === 'PUT') {
      const v = productValues(await body());
      if (!v) return fail('নাম, দাম, রং, সাইজ ও ছবি ঠিকভাবে দিন');
      if (method === 'POST') await run(env, 'INSERT INTO products (title,price,sale_price,categories,colors,sizes,images,in_stock) VALUES (?,?,?,?,?,?,?,?)', ...v);
      else await run(env, 'UPDATE products SET title=?,price=?,sale_price=?,categories=?,colors=?,sizes=?,images=?,in_stock=? WHERE id=?', ...v, id);
      return json({ ok: true });
    }
  }
  if (kind === 'settings' && method === 'PUT') {
    const b = await body(), inside = Number(b.feeInside), outside = Number(b.feeOutside);
    if (!(inside >= 0 && outside >= 0)) return fail('চার্জ ঠিকভাবে দিন');
    const existingRow = await one(env, 'SELECT data FROM site_settings WHERE id=1');
    const existing = existingRow ? safeJsonParse(existingRow.data, {}) : {};
    const merged = {
      ...existing,
      settings: { ...(existing.settings || {}), feeInside: inside, feeOutside: outside }
    };
    await run(env, 'INSERT INTO site_settings (id,data) VALUES (1,?) ON CONFLICT(id) DO UPDATE SET data=excluded.data', JSON.stringify(merged));
    return json({ ok: true });
  }
  const tables = { coupons: ['code', 'discount_type', 'discount_value', 'min_order', 'max_uses', 'expiry_date', 'active'],
    hero_banners: ['headline', 'subheadline', 'image_url', 'is_active', 'sort_order'],
    blog_posts: ['title', 'body', 'image_url', 'is_published'], reviews: ['is_approved'] };
  if (Object.hasOwn(tables, kind)) {
    if (method === 'GET') return json(await all(env, `SELECT * FROM ${kind} ORDER BY created_at DESC LIMIT 200`));
    if (method === 'DELETE') { await run(env, `DELETE FROM ${kind} WHERE id=?`, id); return json({ ok: true }); }
    const b = await body(), cols = tables[kind].filter(c => b[c] !== undefined && b[c] !== '');
    if (b.code) b.code = String(b.code).trim().toUpperCase();
    if (!cols.length) return fail('তথ্য দিন');
    const vErr = validateRecord(kind, b, method === 'PUT');
    if (vErr) return fail(vErr);
    try {
      if (method === 'POST' && kind !== 'reviews') await run(env, `INSERT INTO ${kind} (${cols}) VALUES (${cols.map(() => '?')})`, ...cols.map(c => b[c]));
      else if (method === 'PUT') await run(env, `UPDATE ${kind} SET ${cols.map(c => c + '=?')} WHERE id=?`, ...cols.map(c => b[c]), id);
      else return fail('not found', 404);
    } catch (e) { console.error(JSON.stringify({ message: 'admin table write failed', kind, error: e?.message || String(e) })); return fail('সেভ হয়নি, ঘরগুলো দেখুন'); }
    return json({ ok: true });
  }
  if (kind === 'orders') {
    if (method === 'GET') return json(await all(env, 'SELECT * FROM orders ORDER BY created_at DESC LIMIT 200'));
    if (method === 'PUT') {
      const { status } = await body();
      if (!['Pending', 'Confirmed', 'Shipped', 'Delivered', 'Cancelled'].includes(status)) return fail('invalid status');
      const old = await one(env, 'SELECT * FROM orders WHERE id=?', id);
      if (!old) return fail('order not found', 404);
      const rec = await reconcileOrderUpdate(env, old, status, undefined);
      if (!rec.ok) return fail(rec.error);
      const hasCol = await ensureStockTakenColumn(env);
      if (hasCol) await run(env, 'UPDATE orders SET status=?, stock_taken=? WHERE id=?', status, rec.stock_taken, id);
      else await run(env, 'UPDATE orders SET status=? WHERE id=?', status, id);
      return json({ ok: true });
    }
  }
  return fail('not found', 404);
}

const TABLES = { products: 'id', orders: 'id', order_meta: 'order_id', order_returns: 'order_id', product_private: 'product_id',
  hero_banners: 'id', coupons: 'id', blog_posts: 'id', reviews: 'id', site_settings: 'id', activity_logs: 'id' };
const JSON_COLS = ['categories', 'colors', 'sizes', 'images', 'items', 'data'];
const BOOL_COLS = ['in_stock', 'is_active', 'is_published', 'is_approved', 'active', 'manual', 'stock_taken'];
const decode = row => {
  for (const k in row) {
    if (JSON_COLS.includes(k) && row[k] !== null) row[k] = safeJsonParse(row[k], row[k]);
    else if (BOOL_COLS.includes(k)) row[k] = !!row[k];
  }
  return row;
};
const encode = v => (typeof v === 'boolean' ? Number(v) : v !== null && typeof v === 'object' ? JSON.stringify(v) : v);

// অ্যাডমিন প্যানেলের সব পড়া/লেখা (শুধু লগইন করা অ্যাডমিন, নির্দিষ্ট টেবিল ও কলাম)
async function query(env, q, me) {
  if (!q || !Object.hasOwn(TABLES, q.table) || (q.table === 'activity_logs' && q.action !== 'select')) return fail('not allowed', 403);
  const filters = Array.isArray(q.filters) ? q.filters : [];
  const orders = Array.isArray(q.order) ? q.order : [];
  if (q.table === 'activity_logs') {
    // সেটিংসে দিন ঠিক করা থাকলে তার চেয়ে পুরোনো লগ মুছে ফেলা হয় (0 = মোছা হয় না)
    const row = await one(env, 'SELECT data FROM site_settings WHERE id=1');
    const days = Math.floor(Number(safeJsonParse(row?.data, {})?.settings?.logDays) || 0);
    if (days > 0) await run(env, `DELETE FROM activity_logs WHERE created_at < strftime('%Y-%m-%dT%H:%M:%fZ','now', ?)`, `-${days} days`);
  }
  const cols = (await all(env, `PRAGMA table_info(${q.table})`)).map(c => c.name);
  const col = c => { if (!cols.includes(c)) throw new Error('unknown column ' + c); return c; };
  try {
    const args = [];
    const where = () => (filters.length ? ' WHERE ' + filters.map(([c, v]) => (args.push(encode(v)), col(c) + '=?')).join(' AND ') : '');
    let rows = [];
    if (q.action === 'select') {
      const filter = where(), order = orders.map(([c, asc]) => col(c) + (asc ? '' : ' DESC'));
      const limit = Math.max(1, Math.min(Math.floor(Number(q.limit) || 2000), 2000));
      rows = await all(env, `SELECT * FROM ${q.table}${filter}${order.length ? ' ORDER BY ' + order : ''} LIMIT ${limit}`, ...args);
    } else if (q.action === 'insert' || q.action === 'upsert') {
      const items = [q.values].flat().filter(Boolean);
      const hasStockCol = q.table === 'orders' ? await ensureStockTakenColumn(env) : false;
      for (const item of items) {
        const vErr = validateRecord(q.table, item, false);
        if (vErr) return fail(vErr);
        let tookStock = false;
        if (q.table === 'orders' && SOLD_STATUSES.has(item.status || 'Pending')) {
          const mv = await moveStock(env.DB, item.items, -1);
          if (!mv.ok) return fail(mv.error);
          tookStock = true;
          if (hasStockCol) item.stock_taken = 1;
        }
        const liveCols = hasStockCol && !cols.includes('stock_taken') ? [...cols, 'stock_taken'] : cols;
        const safeCol = c => { if (!liveCols.includes(c)) throw new Error('unknown column ' + c); return c; };
        const keys = Object.keys(item).map(safeCol), key = TABLES[q.table];
        const update = keys.filter(k => k !== key).map(k => `${k}=excluded.${k}`);
        const conflict = q.action === 'upsert' ? ` ON CONFLICT(${key}) DO ${update.length ? 'UPDATE SET ' + update : 'NOTHING'}` : '';
        try {
          rows.push(...await all(env, `INSERT INTO ${q.table} (${keys}) VALUES (${keys.map(() => '?')})${conflict} RETURNING *`, ...keys.map(k => encode(item[k]))));
        } catch (insertErr) {
          if (tookStock) await moveStock(env.DB, item.items, 1);
          throw insertErr;
        }
      }
    } else {
      if (!filters.length) return fail('filter required');
      if (q.action === 'update') {
        const vErr = validateRecord(q.table, q.values || {}, true);
        if (vErr) return fail(vErr);
        const filterArgs = [];
        const preWhere = ' WHERE ' + filters.map(([c, v]) => (filterArgs.push(encode(v)), col(c) + '=?')).join(' AND ');
        let hasStockCol = false;
        if (q.table === 'orders') {
          hasStockCol = await ensureStockTakenColumn(env);
          const existing = await all(env, `SELECT * FROM orders${preWhere}`, ...filterArgs);
          for (const old of existing) {
            const nextStatus = q.values.status ?? old.status;
            const rec = await reconcileOrderUpdate(env, old, nextStatus, q.values.items);
            if (!rec.ok) return fail(rec.error);
            if (hasStockCol) q.values.stock_taken = rec.stock_taken;
          }
        }
        const liveCols = hasStockCol && !cols.includes('stock_taken') ? [...cols, 'stock_taken'] : cols;
        const safeCol = c => { if (!liveCols.includes(c)) throw new Error('unknown column ' + c); return c; };
        const keys = Object.keys(q.values).map(safeCol), values = keys.map(k => encode(q.values[k]));
        const filter = where();
        rows = await all(env, `UPDATE ${q.table} SET ${keys.map(k => k + '=?')}${filter} RETURNING *`, ...values, ...args);
      } else if (q.action === 'delete') {
        const filter = where();
        if (q.table === 'orders') {
          const existing = await all(env, `SELECT * FROM orders${filter}`, ...args);
          rows = await all(env, `DELETE FROM orders${filter} RETURNING *`, ...args);
          for (const old of existing) await reconcileOrderDelete(env, old);
        } else {
          rows = await all(env, `DELETE FROM ${q.table}${filter} RETURNING *`, ...args);
        }
      } else return fail('unknown action');
    }
    if (q.action !== 'select') {
      await run(env, 'INSERT INTO activity_logs (actor,action,table_name,item) VALUES (?,?,?,?)',
        me.email || '', q.action.toUpperCase(), q.table,
        String(rows[0]?.title || rows[0]?.order_code || rows[0]?.code || rows[0]?.headline || rows[0]?.product_id || rows[0]?.order_id || ''));
    }
    return json(rows.map(decode));
  } catch (e) {
    console.error(JSON.stringify({ message: 'admin query failed', table: q.table, action: q.action, error: e?.message || String(e) }));
    return fail(/UNIQUE.*sku/i.test(e.message) ? 'এই SKU (প্রোডাক্ট কোড) অন্য প্রোডাক্টে আছে' : e.message);
  }
}
