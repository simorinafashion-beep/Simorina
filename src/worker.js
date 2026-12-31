// SIMORINA FASHION — Cloudflare Worker: শেয়ার প্রিভিউ, সাইটম্যাপ ও পেজ রাউটিং
import { api, media } from './api.js';
const DB = 'https://mpftrnycvwoqooxuhbil.supabase.co';
const KEY = 'sb_publishable_Ndza8y9YaFsGokvq8vlJjA_VpnoDKcp'; // পাবলিক key
const OLD_SITE = 'https://happy-web-blush-two.vercel.app';     // index.html-এর meta ট্যাগে থাকা ঠিকানা

let D1; // fetch শুরুতে বসে
async function rows(query) {
  const table = query.split('?')[0], id = query.match(/id=eq\.([^&]+)/)?.[1];
  if (!['products', 'blog_posts', 'hero_banners'].includes(table)) return [];
  const where = [], args = [];
  if (id) { where.push('id=?'); args.push(decodeURIComponent(id)); }
  if (table === 'blog_posts') where.push('is_published=1');
  if (table === 'hero_banners') where.push('is_active=1');
  try {
    const { results } = await D1.prepare(`SELECT * FROM ${table}${where.length ? ' WHERE ' + where.join(' AND ') : ''}${table === 'hero_banners' ? ' ORDER BY sort_order' : ''}`).bind(...args).all();
    return results.map(r => (r.images ? { ...r, images: JSON.parse(r.images) } : r));
  } catch (e) { console.error(e); return []; }
}
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const validId = id => /^[\w-]{1,80}$/.test(id || '');

async function page(env, origin, type, id) {
  let html = await (await env.ASSETS.fetch(`${origin}/`)).text();
  html = html.replaceAll(OLD_SITE, origin);
  if (validId(id)) {
    const blog = type === 'blog';
    const [item] = await rows(blog
      ? `blog_posts?id=eq.${id}&select=title,body,image_url`
      : `products?id=eq.${id}&select=title,work,fabric,price,sale_price,images`);
    if (item) {
      const image = blog ? item.image_url : item.images?.[0];
      const version = String(image || '').split('/').pop().slice(0, 40);
      const meta = {
        'og:title': `${item.title} — SIMORINA FASHION`,
        'og:description': (blog ? item.body : `৳${item.sale_price ?? item.price} · ${[item.fabric, item.work].filter(Boolean).join(' · ')}`).slice(0, 160),
        'og:url': `${origin}/${type}/${id}`,
        ...(image && { 'og:image': `${origin}/api/og?type=${type}&id=${id}&v=${encodeURIComponent(version)}` })
      };
      for (const [key, value] of Object.entries(meta)) {
        html = html.replace(new RegExp(`(<meta property="${key}" content=")[^"]*(")`), (_, a, b) => a + esc(value) + b);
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
      ? (await rows(`blog_posts?id=eq.${id}&select=image_url`))[0]?.image_url
      : (await rows(`products?id=eq.${id}&select=images`))[0]?.images?.[0];
  } else {
    image = (await rows('hero_banners?is_active=eq.true&select=image_url&order=sort_order&limit=1'))[0]?.image_url;
  }
  const target = new URL(image || 'assets/images/brand/logo.png', `${url.origin}/`);
  const load = () => (target.origin === url.origin ? env.ASSETS.fetch(target) : fetch(target, { signal: AbortSignal.timeout(6000) }));
  try {
    const got = await load();
    if (!got.ok) throw new Error(`image ${got.status}`);
    const out = await env.IMAGES.input(got.body)
      .transform({ width: 1200, height: 1200, fit: 'scale-down' })
      .output({ format: 'image/jpeg', quality: 75 });
    const res = new Response(out.response().body, { headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'public, max-age=86400' } });
    return res;
  } catch (e) {
    console.error(e);
    return Response.redirect(target.href, 302);
  }
}

async function sitemap(origin) {
  const [products, posts] = await Promise.all([rows('products?select=id'), rows('blog_posts?select=id&is_published=eq.true')]);
  const paths = ['/', '/product/', '/blog',
    ...['new', 'ready', 'unstitched', 'party', 'kids'].map(k => `/category/${k}`),
    ...products.map(p => `/product/${encodeURIComponent(p.id)}`),
    ...posts.map(p => `/blog/${encodeURIComponent(p.id)}`)];
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${paths.map(p => `  <url><loc>${origin}${p}</loc></url>`).join('\n')}\n</urlset>\n`,
    { headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url), path = url.pathname;
    if (path === '/robots.txt') return new Response(`User-agent: *\nAllow: /\n\nSitemap: ${url.origin}/sitemap.xml\n`);
    if (path === '/sitemap.xml') return sitemap(url.origin);
    D1 = env.DB;
    if (path === '/api/og') return ogImage(env, url);
    if (path.startsWith('/api/')) return api(request, env, url);
    if (path.startsWith('/media/')) return media(env, url);
    const item = path.match(/^\/(product|blog)\/([^/]+)\/?$/);
    if (item) return page(env, url.origin, item[1], item[2]);
    if (/^\/$|^\/(product|blog|review|account|privacy)\/?$|^\/category\/[^/]+\/?$/.test(path)) return page(env, url.origin);
    const missing = await env.ASSETS.fetch(`${url.origin}/404`);
    return new Response(missing.body, { status: 404, headers: missing.headers });
  }
};
