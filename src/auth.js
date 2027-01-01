// কাস্টমার অ্যাকাউন্ট (অ্যাডমিন থেকে আলাদা কুকি)
import { hash, sha, random, safeEqual, cleanupAuthTables } from './admin.js';
import { safeJsonParse } from './stock.js';

const json = (data, status = 200, headers = {}) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store', ...headers } });
const fail = (error, status = 400) => json({ error }, status);
const one = (env, sql, ...a) => env.DB.prepare(sql).bind(...a).first();
const run = (env, sql, ...a) => env.DB.prepare(sql).bind(...a).run();
const cookie = (value, age) => ({ 'Set-Cookie': `customer=${value}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${age}` });
const tokenOf = request => (request.headers.get('Cookie') || '').match(/(?:^|; )customer=([0-9a-f]{64})/)?.[1];
const shape = u => ({ id: u.id, email: u.email, user_metadata: { full_name: u.full_name, phone: u.phone || '', address: u.address } });

export async function customer(request, env) {
  const token = tokenOf(request);
  return token ? one(env, `SELECT u.* FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>datetime('now') AND u.is_admin=0`, await sha(token)) : null;
}

export async function auth(request, env, url, ctx) {
  const path = url.pathname.slice('/api/auth/'.length), method = request.method;
  if (method !== 'GET' && request.headers.get('Origin') !== url.origin) return fail('forbidden', 403);
  const b = method === 'POST' ? await request.json().catch(() => ({})) : {};
  const token = tokenOf(request);

  if (path === 'signup' || path === 'login') {
    if (ctx) ctx.waitUntil(cleanupAuthTables(env));
    const ip = 'c:' + (request.headers.get('CF-Connecting-IP') || '');
    if ((await one(env, `SELECT count(*) n FROM login_attempts WHERE ip=? AND at>datetime('now','-15 minutes')`, ip)).n >= 15) return fail('অনেকবার চেষ্টা হয়েছে, ১৫ মিনিট পরে আসুন', 429);
    await run(env, 'INSERT INTO login_attempts (ip) VALUES (?)', ip);
    const email = String(b.email || '').trim().toLowerCase(), password = String(b.password || '');
    if (!email.includes('@') || email.length > 120 || password.length > 200) return fail('সঠিক তথ্য দিন');
    let user = await one(env, 'SELECT * FROM users WHERE email=?', email);
    if (path === 'signup') {
      if (password.length < 8) return fail('পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের দিন');
      if (user) return fail('এই নম্বর বা ইমেইলে অ্যাকাউন্ট আছে, লগইন করুন');
      try {
        user = await one(env, 'INSERT INTO users (email,password_hash,full_name) VALUES (?,?,?) RETURNING *', email, await hash(password), String(b.full_name || '').trim().slice(0, 80));
      } catch (e) {
        if (/UNIQUE/i.test(e?.message || '')) return fail('এই নম্বর বা ইমেইলে অ্যাকাউন্ট আছে, লগইন করুন');
        throw e;
      }
      if (b.phone) await run(env, 'UPDATE OR IGNORE users SET phone=? WHERE id=?', String(b.phone).slice(0, 20), user.id);
      user = await one(env, 'SELECT * FROM users WHERE id=?', user.id);
    } else {
      const salt = user?.password_hash?.split(':')[0];
      if (!user || user.is_admin || !salt || !(await safeEqual(await hash(password, salt), user.password_hash))) {
        return fail('নম্বর/ইমেইল বা পাসওয়ার্ড ভুল', 401);
      }
    }
    const fresh = random();
    await run(env, `INSERT INTO sessions (token_hash,user_id,expires_at) VALUES (?,?,datetime('now','+30 days'))`, await sha(fresh), user.id);
    return json({ user: shape(user) }, 200, cookie(fresh, 2592000));
  }

  const user = await customer(request, env);
  if (path === 'me') return json({ user: user ? shape(user) : null });
  if (path === 'logout') { if (token) await run(env, 'DELETE FROM sessions WHERE token_hash=?', await sha(token)); return json({ ok: true }, 200, cookie('', 0)); }
  if (!user) return fail('লগইন করুন', 401);
  if (path === 'update' && method === 'POST') {
    if (b.password) {
      if (String(b.password).length < 8) return fail('পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের দিন');
      await run(env, 'UPDATE users SET password_hash=? WHERE id=?', await hash(String(b.password)), user.id);
    } else {
      const text = (v, n) => String(v || '').trim().slice(0, n);
      await run(env, 'UPDATE users SET full_name=?, address=? WHERE id=?', text(b.full_name, 80), text(b.address, 400), user.id);
      await run(env, 'UPDATE OR IGNORE users SET phone=? WHERE id=?', text(b.phone, 20) || null, user.id);
    }
    return json({ user: shape(await one(env, 'SELECT * FROM users WHERE id=?', user.id)) });
  }
  if (path === 'orders') {
    const { results } = await env.DB.prepare('SELECT * FROM orders WHERE user_id=? ORDER BY created_at DESC LIMIT 50').bind(user.id).all();
    return json(results.map(o => ({ ...o, items: safeJsonParse(o.items, []) })));
  }
  return fail('not found', 404);
}
