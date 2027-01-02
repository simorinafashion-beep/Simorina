// SIMORINA FASHION — Cloudflare Worker: শেয়ার প্রিভিউ, সাইটম্যাপ ও পেজ রাউটিং
import { api, media } from './api.js';
import { safeJsonParse } from './stock.js';

const CATEGORY_TITLES = {
  all: 'All Products — SIMORINA FASHION',
  new: 'New Arrivals — SIMORINA FASHION',
  ready: 'Ready to Wear — SIMORINA FASHION',
  unstitched: 'Unstitched — SIMORINA FASHION',
  party: 'Party Wear — SIMORINA FASHION',
  kids: "Kids' Wear — SIMORINA FASHION"
};

const normalizeMediaUrl = u => (typeof u === 'string'
  ? u.replace(/^https?:\/\/(?:www\.)?simorina\.com(\/media\/)/i, '$1')
  : u);

async function rows(db, table, id) {
  if (!['products', 'blog_posts', 'hero_banners'].includes(table)) return [];
  const where = [], args = [];
  if (id) { where.push('id=?'); args.push(id); }
  if (table === 'blog_posts') where.push('is_published=1');
  if (table === 'hero_banners') where.push('is_active=1');
  try {
    const sql = `SELECT * FROM ${table}${where.length ? ' WHERE ' + where.join(' AND ') : ''}${table === 'hero_banners' ? ' ORDER BY sort_order' : ''}`;
    const { results } = await db.prepare(sql).bind(...args).all();
    return results.map(r => (r.images ? { ...r, images: safeJsonParse(r.images, []) } : r));
  } catch (e) {
    console.error(JSON.stringify({ message: 'worker rows query failed', table, error: e?.message || String(e) }));
    return [];
  }
}

const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const validId = id => /^[\w-]{1,80}$/.test(id || '');

function safeDecode(raw) {
  try { return decodeURIComponent(raw); } catch { return null; }
}

function replaceMeta(html, key, value) {
  return html.replace(new RegExp(`(<meta property="${key}" content=")[^"]*(")`), (_, a, b) => a + esc(value) + b);
}

async function page(env, origin, type, id, categoryKey) {
  let html = await (await env.ASSETS.fetch(`${origin}/`)).text();
  html = html.replaceAll('https://happy-web-blush-two.vercel.app', origin);
  html = replaceMeta(html, 'og:url', `${origin}/${type ? (id ? `${type}/${id}` : `${type}/`) : (categoryKey ? `category/${categoryKey}` : '')}`);
  html = replaceMeta(html, 'og:image', `${origin}/api/og`);

  if (categoryKey && Object.hasOwn(CATEGORY_TITLES, categoryKey)) {
    const title = CATEGORY_TITLES[categoryKey];
    html = html.replace(/<title>[^<]*<\/title>/, () => `<title>${esc(title)}</title>`);
    html = replaceMeta(html, 'og:title', title);
  } else if (type === 'product' && !id) {
    html = html.replace(/<title>[^<]*<\/title>/, () => `<title>${esc(CATEGORY_TITLES.all)}</title>`);
    html = replaceMeta(html, 'og:title', CATEGORY_TITLES.all);
  } else if (type === 'blog' && !id) {
    const title = 'Blog — SIMORINA FASHION';
    html = html.replace(/<title>[^<]*<\/title>/, () => `<title>${esc(title)}</title>`);
    html = replaceMeta(html, 'og:title', title);
  } else if (validId(id)) {
    const blog = type === 'blog';
    const [item] = await rows(env.DB, blog ? 'blog_posts' : 'products', id);
    if (item) {
      const image = blog ? item.image_url : item.images?.[0];
      const version = String(image || '').split('/').pop().slice(0, 40);
      const meta = {
        'og:title': `${item.title} — SIMORINA FASHION`,
        'og:description': (blog ? item.body : [`৳${item.sale_price ?? item.price}`, item.fabric, item.work].filter(Boolean).join(' · ')).slice(0, 160),
        'og:url': `${origin}/${type}/${id}`,
        ...(image && { 'og:image': `${origin}/api/og?type=${type}&id=${encodeURIComponent(id)}&v=${encodeURIComponent(version)}` })
      };
      for (const [key, value] of Object.entries(meta)) {
        html = replaceMeta(html, key, value);
      }
      html = html.replace(/<title>[^<]*<\/title>/, () => `<title>${esc(meta['og:title'])}</title>`);
    }
  }
  return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=0, must-revalidate' } });
}

// শেয়ার প্রিভিউর ছবি: ছোট JPEG বানায়; না পারলে আসল ছবিটাই দেয়
async function ogImage(env, url) {
  const type = url.searchParams.get('type'), id = url.searchParams.get('id');
  let image;
  if (validId(id)) {
    image = type === 'blog'
      ? (await rows(env.DB, 'blog_posts', id))[0]?.image_url
      : (await rows(env.DB, 'products', id))[0]?.images?.[0];
  } else {
    image = (await rows(env.DB, 'hero_banners'))[0]?.image_url;
  }
  const target = new URL(normalizeMediaUrl(image) || 'assets/images/brand/logo.png', `${url.origin}/`);
  const sameSite = target.origin === url.origin
    || target.hostname === `www.${url.hostname}`
    || `www.${target.hostname}` === url.hostname;
  const load = () => (sameSite && target.pathname.startsWith('/media/')
    ? media(env, target)
    : target.origin === url.origin
      ? env.ASSETS.fetch(target)
      : fetch(target, { signal: AbortSignal.timeout(6000) }));
  try {
    const got = await load();
    if (!got.ok) throw new Error(`image ${got.status}`);
    const out = await env.IMAGES.input(got.body)
      .transform({ width: 1200, height: 1200, fit: 'scale-down' })
      .output({ format: 'image/jpeg', quality: 75 });
    return new Response(out.response().body, { headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'public, max-age=86400' } });
  } catch (e) {
    console.error(JSON.stringify({ message: 'ogImage transform failed', target: target.href, error: e?.message || String(e) }));
    return Response.redirect(target.href, 302);
  }
}

async function sitemap(db, origin) {
  const [products, posts] = await Promise.all([rows(db, 'products'), rows(db, 'blog_posts')]);
  const paths = ['/', '/product/', '/blog',
    ...['new', 'ready', 'unstitched', 'party', 'kids'].map(k => `/category/${k}`),
    ...products.map(p => `/product/${encodeURIComponent(p.id)}`),
    ...posts.map(p => `/blog/${encodeURIComponent(p.id)}`)];
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${paths.map(p => `  <url><loc>${origin}${p}</loc></url>`).join('\n')}\n</urlset>\n`,
    { headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } });
}

export default {
  async fetch(request, env, ctx) {
    try {
      const url = new URL(request.url), path = url.pathname;
      // www.simorina.com → simorina.com (কার্ট, লগইন ও SEO এক ঠিকানায় রাখার জন্য)
      // /media/* আগের ছবির লিংকগুলোর জন্য সরাসরি সার্ভ হয় যাতে বাড়তি রিডাইরেক্ট না লাগে
      if (url.hostname === 'www.simorina.com' && !path.startsWith('/media/')) {
        url.hostname = 'simorina.com';
        url.protocol = 'https:';
        const status = request.method === 'GET' || request.method === 'HEAD' ? 301 : 308;
        return Response.redirect(url.toString(), status);
      }
      if (/^\/(admin(\.html|\/)?|index\.html)$/.test(path)) return env.ASSETS.fetch(request);
      if (path === '/robots.txt') return new Response(`User-agent: *\nAllow: /\n\nSitemap: ${url.origin}/sitemap.xml\n`);
      if (path === '/sitemap.xml') return sitemap(env.DB, url.origin);
      if (path === '/api/og') return ogImage(env, url);
      if (path.startsWith('/api/')) return api(request, env, url, ctx);
      if (path.startsWith('/media/')) return media(env, url);
      const item = path.match(/^\/(product|blog)\/([^/]+)\/?$/);
      if (item) {
        const decoded = safeDecode(item[2]);
        if (decoded === null) return new Response('Bad Request', { status: 400 });
        return page(env, url.origin, item[1], decoded);
      }
      const cat = path.match(/^\/category\/([a-z]+)\/?$/);
      if (cat && Object.hasOwn(CATEGORY_TITLES, cat[1])) return page(env, url.origin, null, null, cat[1]);
      if (/^\/(product|blog)\/?$/.test(path)) return page(env, url.origin, path.replace(/\//g, ''));
      if (/^\/$|^\/(review|account|privacy)\/?$|^\/category\/[^/]+\/?$/.test(path)) return page(env, url.origin);
      const missing = await env.ASSETS.fetch(`${url.origin}/404`);
      return new Response(missing.body, { status: 404, headers: missing.headers });
    } catch (e) {
      console.error(JSON.stringify({ message: 'unhandled worker error', path: request.url, error: e?.message || String(e) }));
      return Response.json({ error: 'Internal server error' }, { status: 500 });
    }
  }
};
