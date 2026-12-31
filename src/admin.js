// অ্যাডমিন ব্যাকএন্ড: লগইন, প্রোডাক্ট, ছবি, অর্ডার
const json = (data, status = 200, headers = {}) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store', ...headers } });
const fail = (error, status = 400) => json({ error }, status);
const hex = buf => Array.from(new Uint8Array(buf), b => b.toString(16).padStart(2, '0')).join('');
export const random = () => hex(crypto.getRandomValues(new Uint8Array(32)));
export const sha = async s => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
const run = (env, sql, ...a) => env.DB.prepare(sql).bind(...a).run();
const one = (env, sql, ...a) => env.DB.prepare(sql).bind(...a).first();
const all = async (env, sql, ...a) => (await env.DB.prepare(sql).bind(...a).all()).results;

export async function hash(password, salt = random()) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(salt), iterations: 100000 }, key, 256);
  return `${salt}:${hex(bits)}`;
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

export async function admin(request, env, url) {
  const path = url.pathname.slice('/api/admin/'.length), method = request.method;
  if (method !== 'GET' && request.headers.get('Origin') !== url.origin) return fail('forbidden', 403);
  const body = () => request.json().catch(() => ({}));

  if (method === 'POST' && (path === 'setup' || path === 'login')) {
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
    if (!user || await hash(password, user.password_hash.split(':')[0]) !== user.password_hash) return fail('ইমেইল বা পাসওয়ার্ড ভুল', 401);
    return startSession(env, user.id);
  }

  const token = (request.headers.get('Cookie') || '').match(/(?:^|; )session=([0-9a-f]{64})/)?.[1];
  const me = token && await one(env, `SELECT u.id, u.email FROM sessions s JOIN users u ON u.id=s.user_id
    WHERE s.token_hash=? AND s.expires_at>datetime('now') AND u.is_admin=1`, await sha(token));
  if (!me) return fail('লগইন করুন', 401);

  const [kind, id] = path.split('/');
  if (kind === 'me') return json({ user: me });
  if (kind === 'db' && method === 'POST') return query(env, await body(), me);
  if (kind === 'logout' && method === 'POST') { await run(env, 'DELETE FROM sessions WHERE token_hash=?', await sha(token)); return json({ ok: true }); }
  if (kind === 'upload' && method === 'POST') {
    const type = request.headers.get('Content-Type');
    const ext = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }[type];
    const data = ext && await request.arrayBuffer();
    if (!data || data.byteLength > 5e6) return fail('JPG, PNG বা WebP ছবি দিন (সর্বোচ্চ ৫ MB)');
    const key = `${random().slice(0, 24)}.${ext}`;
    await env.MEDIA.put(key, data, { httpMetadata: { contentType: type } });
    return json({ url: `/media/${key}` });
  }
  if (kind === 'products') {
    if (method === 'DELETE') { await run(env, 'DELETE FROM products WHERE id=?', id); return json({ ok: true }); }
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
    await run(env, 'INSERT INTO site_settings (id,data) VALUES (1,?) ON CONFLICT(id) DO UPDATE SET data=excluded.data', JSON.stringify({ settings: { feeInside: inside, feeOutside: outside } }));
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
    try {
      if (method === 'POST' && kind !== 'reviews') await run(env, `INSERT INTO ${kind} (${cols}) VALUES (${cols.map(() => '?')})`, ...cols.map(c => b[c]));
      else if (method === 'PUT') await run(env, `UPDATE ${kind} SET ${cols.map(c => c + '=?')} WHERE id=?`, ...cols.map(c => b[c]), id);
      else return fail('not found', 404);
    } catch (e) { console.error(e); return fail('সেভ হয়নি, ঘরগুলো দেখুন'); }
    return json({ ok: true });
  }
  if (kind === 'orders') {
    if (method === 'GET') return json(await all(env, 'SELECT * FROM orders ORDER BY created_at DESC LIMIT 200'));
    if (method === 'PUT') {
      const { status } = await body();
      if (!['Pending', 'Confirmed', 'Shipped', 'Delivered', 'Cancelled'].includes(status)) return fail('invalid status');
      await run(env, 'UPDATE orders SET status=? WHERE id=?', status, id);
      return json({ ok: true });
    }
  }
  return fail('not found', 404);
}

const TABLES = { products: 'id', orders: 'id', order_meta: 'order_id', order_returns: 'order_id', product_private: 'product_id',
  hero_banners: 'id', coupons: 'id', blog_posts: 'id', reviews: 'id', site_settings: 'id', activity_logs: 'id' };
const JSON_COLS = ['categories', 'colors', 'sizes', 'images', 'items', 'data'];
const BOOL_COLS = ['in_stock', 'is_active', 'is_published', 'is_approved', 'active', 'manual'];
const decode = row => { for (const k in row) {
  if (JSON_COLS.includes(k) && row[k] !== null) row[k] = JSON.parse(row[k]);
  else if (BOOL_COLS.includes(k)) row[k] = !!row[k];
} return row; };
const encode = v => (typeof v === 'boolean' ? Number(v) : v !== null && typeof v === 'object' ? JSON.stringify(v) : v);

// পুরোনো প্যানেলের সব পড়া/লেখা (শুধু লগইন করা অ্যাডমিন, নির্দিষ্ট টেবিল ও কলাম)
async function query(env, q, me) {
  if (!Object.hasOwn(TABLES, q.table) || (q.table === 'activity_logs' && q.action !== 'select')) return fail('not allowed', 403);
  const cols = (await all(env, `PRAGMA table_info(${q.table})`)).map(c => c.name);
  const col = c => { if (!cols.includes(c)) throw new Error('unknown column ' + c); return c; };
  try {
    const args = [];
    const where = () => (q.filters.length ? ' WHERE ' + q.filters.map(([c, v]) => (args.push(encode(v)), col(c) + '=?')).join(' AND ') : '');
    let rows = [];
    if (q.action === 'select') {
      const filter = where(), order = q.order.map(([c, asc]) => col(c) + (asc ? '' : ' DESC'));
      rows = await all(env, `SELECT * FROM ${q.table}${filter}${order.length ? ' ORDER BY ' + order : ''} LIMIT ${Math.min(Number(q.limit) || 2000, 2000)}`, ...args);
    } else if (q.action === 'insert' || q.action === 'upsert') {
      for (const item of [q.values].flat()) {
        const keys = Object.keys(item).map(col), key = TABLES[q.table];
        const update = keys.filter(k => k !== key).map(k => `${k}=excluded.${k}`);
        const conflict = q.action === 'upsert' ? ` ON CONFLICT(${key}) DO ${update.length ? 'UPDATE SET ' + update : 'NOTHING'}` : '';
        rows.push(...await all(env, `INSERT INTO ${q.table} (${keys}) VALUES (${keys.map(() => '?')})${conflict} RETURNING *`, ...keys.map(k => encode(item[k]))));
      }
    } else {
      if (!q.filters.length) return fail('filter required');
      if (q.action === 'update') {
        const keys = Object.keys(q.values).map(col), values = keys.map(k => encode(q.values[k]));
        const filter = where();
        rows = await all(env, `UPDATE ${q.table} SET ${keys.map(k => k + '=?')}${filter} RETURNING *`, ...values, ...args);
      } else if (q.action === 'delete') { const filter = where(); rows = await all(env, `DELETE FROM ${q.table}${filter} RETURNING *`, ...args); }
      else return fail('unknown action');
    }
    if (q.action !== 'select') await run(env, 'INSERT INTO activity_logs (actor,action,table_name,item) VALUES (?,?,?,?)', me.email || '', q.action.toUpperCase(), q.table,
      String(rows[0]?.title || rows[0]?.order_code || rows[0]?.code || rows[0]?.headline || ''));
    return json(rows.map(decode));
  } catch (e) { console.error(e); return fail(/UNIQUE.*sku/.test(e.message) ? 'এই SKU (প্রোডাক্ট কোড) অন্য প্রোডাক্টে আছে' : e.message); }
}
