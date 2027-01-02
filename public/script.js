/* =====================================================
   ১. সেটিংস — শুধু এই অংশটা আপনার তথ্য দিয়ে বদলান
   ===================================================== */
const CONFIG = {
  whatsapp: '8801922261868',          // আপনার WhatsApp নম্বর: 880 দিয়ে, + ছাড়া
  phone: '01922261868',
  email: 'info@simorina.com',
  address: 'ঢাকা, বাংলাদেশ',
  facebook: '',  // আপনার পেজের লিংক
  instagram: '',
  tiktok: '',                         // লিংক দিলে ফুটারে আইকন দেখাবে
  youtube: '',
  messenger: '',                      // যেমন https://m.me/আপনার-পেজ — খালি থাকলে নীল বাটন facebook লিংকে যাবে
  // Supabase → Project Settings → API থেকে। খালি থাকলে নিচের ডেমো প্রোডাক্ট দেখাবে।
  // এখানে শুধু "anon / publishable" key দিন, কখনো service_role / secret key নয়।
  supabaseUrl: '',
  supabaseAnonKey: ''
};

const DELIVERY = { inside: { label: 'ঢাকার ভেতরে', fee: 80 }, outside: { label: 'ঢাকার বাইরে', fee: 150 } };

const POLICIES = {
  return: ['রিটার্ন পলিসি', 'পণ্য হাতে পাওয়ার সময় চেক করে নিন। ভুল বা ত্রুটিপূর্ণ পণ্য পেলে ৩ দিনের মধ্যে WhatsApp-এ জানান। ব্যবহার করা বা ধোয়া পণ্য ফেরত নেওয়া হয় না।'],
  delivery: ['ডেলিভারি পলিসি', 'ঢাকার ভেতরে ডেলিভারি চার্জ ৳৮০, ঢাকার বাইরে ৳১৫০। সাধারণত ঢাকায় ১–৩ দিন এবং ঢাকার বাইরে ৩–৫ দিন সময় লাগে।'],
  about: ['About us', 'SIMORINA FASHION — ঢাকা থেকে লেডিস থ্রি-পিস। এমব্রয়ডারি, প্রিন্ট আর পার্টি ওয়্যার, সারা বাংলাদেশে ডেলিভারি।'],
  faq: ['FAQs', '<b>কীভাবে অর্ডার করব?</b><br>প্রোডাক্ট কার্টে যোগ করে নাম, ফোন ও ঠিকানা দিন, তারপর WhatsApp-এ মেসেজটি Send করুন।<br><br><b>ডেলিভারি চার্জ কত?</b><br>ঢাকার ভেতরে ৳৮০, বাইরে ৳১৫০।<br><br><b>কত দিনে পাব?</b><br>সাধারণত ঢাকায় ১–৩ দিন, ঢাকার বাইরে ৩–৫ দিন।<br><br><b>পেমেন্ট কীভাবে করব?</b><br>অনলাইন পেমেন্ট আপাতত বন্ধ। বিস্তারিত WhatsApp-এ জেনে নিন।'],
  track: ['Track order', 'অর্ডার কোড ও মোবাইল নম্বর দিয়ে অর্ডারের অবস্থা দেখুন।'],
  contact: ['Contact us', 'WhatsApp-এ মেসেজ করুন অথবা কল করুন।'],
  privacy: ['Privacy policy', 'অর্ডার করার সময় দেওয়া আপনার নাম, ফোন নম্বর ও ঠিকানা আমাদের ডেটাবেসে (Cloudflare) সংরক্ষণ করা হয় এবং WhatsApp মেসেজে যুক্ত হয়। অর্ডার নিশ্চিত ও ডেলিভারি করতে এগুলো ব্যবহার করা হয়। অ্যাকাউন্ট খুললে আপনার নাম, ইমেইল, ফোন, ঠিকানা ও অর্ডারের ইতিহাস রাখা হয়; Google বা Facebook দিয়ে লগইন করলে তাদের থেকে শুধু নাম, ইমেইল ও প্রোফাইল ছবির লিংক আসে। রিভিউ দিলে আপনার নাম, পেশা, রেটিং ও মন্তব্য অনুমোদনের পর সাইটে সবাই দেখতে পাবেন। আপনার তথ্য মুছতে চাইলে আমাদের জানান।'],
  cookie: ['Cookie policy', 'আপনার কার্ট মনে রাখতে ব্রাউজারের লোকাল স্টোরেজ ব্যবহার করা হয়। সাইটে বিজ্ঞাপন ট্র্যাকার নেই। ফন্ট ও প্রয়োজনীয় লাইব্রেরি Google Fonts এবং jsDelivr থেকে লোড হয়।']
};

const CATEGORIES = { all: 'All', new: 'New', ready: 'Ready to Wear', unstitched: 'Unstitched', party: 'Party Wear', kids: "Kids' Wear" };
const SIZES = ['Unstitched', 'S', 'M', 'L', 'XL'];
const STITCHED_SIZES = SIZES.filter(s => s !== 'Unstitched');

/* =====================================================
   ২. ডেমো প্রোডাক্ট — দাম, ফেব্রিক ঠিক করে নিন
   ===================================================== */
const img = (name, n) => Array.from({ length: n }, (_, i) => `assets/images/products/${name}-${i + 1}.jpg`);
const DEMO = [
  { id: 'simorina-grey', title: 'গ্রে পেইজলি এমব্রয়ডারি থ্রি-পিস', price: 2850, sale_price: 2450, fabric: 'Lawn', work: 'গলা ও বুকে রঙিন সুতার এমব্রয়ডারি ও সিকোয়েন্স, প্রিন্টেড ওড়না', categories: ['new', 'unstitched'], colors: ['Grey'], sizes: ['Unstitched'], images: img('grey', 3), in_stock: true },
  { id: 'simorina-pink', title: 'রানি পিংক সিকোয়েন্স পার্টি থ্রি-পিস', price: 4500, sale_price: 3950, fabric: 'Silk blend', work: 'গোল্ডেন সিকোয়েন্স জাল নকশা, কাজ করা অর্গানজা ওড়না', categories: ['new', 'unstitched', 'party'], colors: ['Pink'], sizes: ['Unstitched'], images: img('pink', 4), in_stock: true },
  { id: 'simorina-purple', title: 'রয়্যাল পার্পল অর্গানজা থ্রি-পিস', price: 5200, sale_price: null, fabric: 'Organza', work: 'ইয়োক ও হাতায় গোল্ডেন-নেভি এমব্রয়ডারি', categories: ['unstitched', 'party'], colors: ['Purple'], sizes: ['Unstitched'], images: img('purple', 4), in_stock: true }
];

/* ---------- helpers ---------- */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const tk = n => '৳' + Number(n).toLocaleString('en-IN');
const finalPrice = p => p.sale_price ?? p.price;
const priceHTML = p => `<span class="price"><b>${tk(finalPrice(p))}</b>${p.sale_price != null && p.sale_price < p.price ? `<s>${tk(p.price)}</s>` : ''}</span>`;
/* Ready to Wear = Stitched, Unstitched = Unstitched */
const STITCH = { unstitched: 'Unstitched', stitched: 'Stitched', both: 'Stitched / Unstitched' };
const typeOf = p => STITCH[p.stitching] || (p.categories.includes('unstitched') ? 'Unstitched' : p.categories.includes('ready') ? 'Stitched' : '');
/* গ্যালারির ছবিতে শুধু New; স্টক শেষ হলে আলাদা ট্যাগ */
const newBadge = p => p.in_stock && p.categories.includes('new') ? '<span class="type-badge">New</span>' : '';
const list = v => String(v).split(',').map(s => s.trim()).filter(Boolean);
const store = {
  get() { try { return JSON.parse(localStorage.getItem('simorina-cart')) || []; } catch { return []; } },
  set(v) { try { localStorage.setItem('simorina-cart', JSON.stringify(v)); } catch {} }
};
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg; t.hidden = false;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => (t.hidden = true), 3000);
}

let db = null, products = [], cart = store.get();
const view = { category: 'all', q: '' };

const getJSON = async path => {
  const res = await fetch(path, { signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`${path} ${res.status}`);
  return res.json();
};

/* ---------- Supabase (CDN থেকে, কোনো build লাগে না) ---------- */
function loadSupabase() {
  if (!CONFIG.supabaseUrl || !CONFIG.supabaseAnonKey) return Promise.resolve(null);
  return new Promise(resolve => {
    const s = document.createElement('script');
    s.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2';
    s.onload = () => resolve(window.supabase.createClient(CONFIG.supabaseUrl, CONFIG.supabaseAnonKey, { auth: { flowType: 'pkce' } }));
    s.onerror = () => resolve(null);
    document.head.append(s);
  });
}

/* কাস্টমার অ্যাকাউন্ট: Cloudflare ব্যাকএন্ড */
const authCall = async (path, body) => {
  try {
    const r = await fetch('/api/auth/' + path, body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {});
    const data = await r.json();
    return r.ok ? { data, error: null } : { data: {}, error: { message: data.error } };
  } catch (e) { return { data: {}, error: { message: e.message } }; }
};
const withSession = r => ({ data: { user: r.data.user, session: r.data.user ? { user: r.data.user } : null }, error: r.error });
const accountDb = {
  auth: {
    onAuthStateChange() {},
    getSession: async () => withSession(await authCall('me')),
    signUp: async c => withSession(await authCall('signup', { email: c.email, password: c.password, ...c.options.data })),
    signInWithPassword: async c => withSession(await authCall('login', c)),
    signOut: () => authCall('logout', {}),
    updateUser: async c => { const r = await authCall('update', c.data || c); return { data: { user: r.data.user }, error: r.error }; }
  },
  from: () => { const q = { select: () => q, eq: () => q, order: () => q, limit: async () => { const r = await authCall('orders'); return { data: r.error ? null : r.data, error: r.error }; } }; return q; }
};

async function loadProducts() {
  try { return await getJSON('/api/products'); }
  catch (e) { console.error(e); return []; }
}

/* ---------- listing ---------- */
function renderTabs() {
  $('#nav').innerHTML = Object.entries(CATEGORIES).map(([k, v]) => `<button data-cat="${k}" class="${view.category === k ? 'on' : ''}">${v}</button>`).join('');
}

const clearSearch = () => { view.q = $('#search').value = ''; };
const pathCategory = () => {
  const key = location.pathname.match(/^\/category\/([a-z]+)\/?$/)?.[1];
  return Object.hasOwn(CATEGORIES, key || '') ? key : 'all';
};

function showCategory(category) {
  clearSearch();
  resetFilters();
  go(category === 'all' ? '/' : `/category/${category}`);
  if (category !== 'all') $('#products').scrollIntoView();
}

/* হোমপেজের সেকশন: [ক্যাটাগরি, ছোট লেখা, বড় লেখা, ব্যাকগ্রাউন্ড] */
const SECTIONS = [
  ['new', 'Fresh in Store', 'New Arrivals', '#fbf6f4'],
  ['ready', 'Stitched & Ready', 'Stitched', '#f3f6f9'],
  ['unstitched', 'Cut to Your Measure', 'Unstitched', '#f9f6ee'],
  ['kids', 'Ready to Wear', 'Kids Wear', '#fbf6f4']
];

/* মাউস নিলে দ্বিতীয় ছবি; ছবিটা হোভার করার আগে নামে না */
const altImage = p => p.images[1] ? ` data-alt="${esc(p.images[1])}"` : '';
document.addEventListener('pointerover', e => {
  const box = e.pointerType === 'mouse' && e.target.closest('button')?.querySelector('[data-alt]');
  const target = box || (e.pointerType === 'mouse' && e.target.closest('[data-alt]'));
  if (!target || target.querySelector('.alt-img')) return;
  const image = Object.assign(new Image(), { className: 'alt-img', alt: '', draggable: false });
  image.onload = () => requestAnimationFrame(() => target.classList.add('swap'));
  image.onerror = () => image.remove();
  image.src = target.dataset.alt;
  target.append(image);
});

const miniCard = p => `
  <button class="mini" data-open="${esc(p.id)}">
    <span class="mini-pic"${altImage(p)}>
      <img src="${esc(p.images[0])}" alt="" loading="lazy">
      ${!p.in_stock ? '<span class="type-badge">Stock Out</span>' : newBadge(p)}
    </span>
    <span class="mini-name">${esc(p.title)}</span>
    ${priceHTML(p)}
  </button>`;

function renderSections() {
  $('#sections').innerHTML = SECTIONS.map(([key, eyebrow, title, bg]) => {
    const items = products.filter(p => p.categories.includes(key)).slice(0, 12);
    if (!items.length) return ''; // খালি সেকশন দেখায় না
    return `<section class="sec" style="background:${bg}"><div class="wrap">
      <p class="sec-eyebrow">${eyebrow}</p>
      <h2 class="sec-title">${title}</h2>
      <div class="sec-bar">
        <button data-cat="${key}">View all ›</button>
        <button class="arrow" data-slide="-1" aria-label="আগেরগুলো">‹</button>
        <button class="arrow" data-slide="1" aria-label="পরেরগুলো">›</button>
      </div>
      <div class="sec-row${items.length < 2 ? ' single' : ''}"><div class="sec-track">${items.map(miniCard).join('')}</div></div>
    </div></section>`;
  }).join('');
  $$('.sec-row', $('#sections')).forEach(carousel);
}

/* অবিরাম ঘোরা স্লাইডার: প্রথম কার্ড শেষে, শেষ কার্ড শুরুতে চলে যায়; মাউস বা আঙুলে টেনেও একটা করে সরে */
function carousel(row) {
  const track = row.firstElementChild;
  let busy = false, startX = null, drag = null, dragged = false;
  const open = () => { // দুই পাশে একটা করে কপি, যাতে সরানোর সময় ফাঁকা না দেখায়
    const first = track.firstElementChild, last = track.lastElementChild;
    const step = first.offsetWidth + parseFloat(getComputedStyle(track).columnGap || 0);
    const before = last.cloneNode(true), after = first.cloneNode(true);
    track.prepend(before); track.append(after);
    track.style.transform = `translateX(${-step}px)`;
    return { step, before, after, dx: 0 };
  };
  const close = async (d, dir) => {
    busy = true;
    const from = -d.step + d.dx, to = -d.step * (1 + dir);
    const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
    await track.animate([{ transform: `translateX(${from}px)` }, { transform: `translateX(${to}px)` }],
      { duration: still ? 0 : 350, easing: 'ease', fill: 'forwards' }).finished.catch(() => {});
    d.before.remove(); d.after.remove();
    if (dir > 0) track.append(track.firstElementChild);
    if (dir < 0) track.prepend(track.lastElementChild);
    track.getAnimations().forEach(a => a.cancel());
    track.style.transform = '';
    busy = false;
  };
  row.slide = dir => { if (!busy && !drag && track.children.length > 1) close(open(), dir); };
  row.onpointerdown = e => { dragged = false; if (!busy && e.button === 0 && track.children.length > 1) startX = e.clientX; };
  row.onpointermove = e => {
    if (startX === null) return;
    const dx = e.clientX - startX;
    if (!drag) {
      if (Math.abs(dx) < 8) return;
      drag = open(); dragged = true;
      row.setPointerCapture(e.pointerId);
    }
    drag.dx = Math.max(-drag.step, Math.min(drag.step, dx));
    track.style.transform = `translateX(${drag.dx - drag.step}px)`;
  };
  const release = e => {
    startX = null;
    if (!drag) return;
    const d = drag;
    drag = null;
    close(d, e.type === 'pointercancel' || Math.abs(d.dx) < 40 ? 0 : d.dx < 0 ? 1 : -1);
  };
  row.onpointerup = row.onpointercancel = release;
  row.onpointerleave = e => { if (!drag) startX = null; };
  row.ondragstart = e => e.preventDefault();
  /* টানার পর যেন প্রোডাক্ট খুলে না যায় */
  row.addEventListener('click', e => { if (dragged) { e.preventDefault(); e.stopPropagation(); dragged = false; } }, true);
}

/* হোমে সেকশন, আর ক্যাটাগরি/সার্চ/"/product/" হলে পুরো তালিকা */
function layout() {
  const single = onProductPath() && !!productId(), other = onBlogPath() || onAccountPath();
  const home = !onProductPath() && !other && view.category === 'all' && !view.q.trim();
  $('#sections').hidden = !home;
  $('#community').hidden = !home;
  $('#products').hidden = single || home || other;
}

/* ---------- বাম পাশের ফিল্টার ---------- */
const filters = { stock: false, sale: false, min: '', max: '', sort: '' };
const resetFilters = () => { Object.assign(filters, { stock: false, sale: false, min: '', max: '', sort: '' }); $('#sort').value = ''; };
const onSale = p => p.sale_price != null && p.sale_price < p.price;
const PRICE_MAX = 5000;

function renderFilters() {
  const box = (name, label) => `<label><input type="checkbox" data-f="${name}" ${filters[name] ? 'checked' : ''}>${label}</label>`;
  const links = Object.entries(CATEGORIES).map(([k, v]) =>
    `<a href="${k === 'all' ? '/product/' : `/category/${k}`}" data-nav class="${view.category === k ? 'on' : ''}">${k === 'all' ? 'All products' : v}</a>`).join('');
  $('#filters').innerHTML = `
    <div class="f-box"><h3>Availability</h3>${box('stock', 'In stock')}${box('sale', 'On discount')}</div>
    <div class="f-box"><h3>Category</h3>${links}</div>
    <div class="f-box"><h3>Price (৳)</h3>
      <p class="range-label" id="rangeLabel"></p>
      <div class="range">
        <i id="rangeFill"></i>
        <input type="range" id="rangeMin" min="0" max="${PRICE_MAX}" step="100" value="${filters.min || 0}" aria-label="সর্বনিম্ন দাম">
        <input type="range" id="rangeMax" min="0" max="${PRICE_MAX}" step="100" value="${filters.max || PRICE_MAX}" aria-label="সর্বোচ্চ দাম">
      </div>
    </div>`;
  $$('[data-f]', $('#filters')).forEach(c => (c.onchange = () => { filters[c.dataset.f] = c.checked; renderGrid(); }));
  const low = $('#rangeMin'), high = $('#rangeMax');
  const paint = () => {
    const a = Number(low.value), b = Number(high.value);
    $('#rangeLabel').textContent = `${tk(a)} – ${tk(b)}${b === PRICE_MAX ? '+' : ''}`;
    Object.assign($('#rangeFill').style, { left: `${a / PRICE_MAX * 100}%`, right: `${100 - b / PRICE_MAX * 100}%` });
  };
  [low, high].forEach(input => {
    input.oninput = () => { // দুই হাতল যেন একটা আরেকটাকে পার না হয়
      if (Number(low.value) > Number(high.value)) input.value = input === low ? high.value : low.value;
      paint();
    };
    input.onchange = () => {
      filters.min = Number(low.value) ? low.value : '';
      filters.max = Number(high.value) < PRICE_MAX ? high.value : ''; // শেষ মাথায় থাকলে কোনো সীমা নেই
      renderGrid();
      $(`#${input.id}`).focus({ preventScroll: true });
    };
  });
  paint();
}
$('#sort').onchange = e => { filters.sort = e.target.value; renderGrid(); };

function renderGrid() {
  const q = view.q.trim().toLowerCase();
  const items = products.filter(p =>
    (view.category === 'all' || p.categories.includes(view.category)) &&
    (!q || [p.title, p.fabric, p.work, ...p.colors].join(' ').toLowerCase().includes(q)) &&
    (!filters.stock || p.in_stock) && (!filters.sale || onSale(p)) &&
    (filters.min === '' || finalPrice(p) >= Number(filters.min)) &&
    (filters.max === '' || finalPrice(p) <= Number(filters.max)));
  if (filters.sort) items.sort((a, b) => (finalPrice(a) - finalPrice(b)) * (filters.sort === 'low' ? 1 : -1));
  renderFilters();
  $('#listTitle').textContent = q ? 'Search' : view.category === 'all' ? 'All Products' : CATEGORIES[view.category];
  layout();

  $('#grid').innerHTML = items.map((p, idx) => `
    <article class="card">
      <button class="pic" data-open="${esc(p.id)}" aria-label="${esc(p.title)}"${altImage(p)}>
        <img src="${esc(p.images[0])}" alt="${esc(p.title)}" ${idx < 6 ? `loading="eager" fetchpriority="${idx < 2 ? 'high' : 'auto'}"` : 'loading="lazy"'} decoding="async">
        ${newBadge(p)}
        ${!p.in_stock ? '<span class="tag out">Stock Out</span>' : p.sale_price != null && p.sale_price < p.price ? `<span class="tag">-${Math.round((1 - p.sale_price / p.price) * 100)}%</span>` : ''}
      </button>
      <div class="card-body">
        <h3>${esc(p.title)}</h3>
        ${priceHTML(p)}
        ${!p.in_stock ? '<button class="btn" disabled>Out of Stock</button>'
          : p.sizes.length === 1 && p.colors.length === 1 ? `<button class="btn" data-quick="${esc(p.id)}">Add to Cart</button>`
          : `<button class="btn" data-pick="${esc(p.id)}">Add to Cart</button>`}
      </div>
    </article>`).join('') || '<p class="empty">কোনো প্রোডাক্ট পাওয়া যায়নি।</p>';
}

/* ---------- hero banner ---------- */
const FALLBACK_HERO = {
  eyebrow: '', headline: 'SIMORINA FASHION',
  subheadline: 'Colorful Elegance Always',
  cta_label: 'Shop Now', cta_link: '#products', image_url: 'assets/images/products/pink-3.jpg'
};

/* বড় লেখা ছবির ভেতরেই থাকে; ওপরে শুধু ছোট লেখা আর Shop Now */
const heroHTML = (b, preview, later) => `
  <img class="hero-bg" ${later ? 'data-src' : 'fetchpriority="high" src'}="${esc(b.image_url || FALLBACK_HERO.image_url)}" alt="${esc(b.headline || 'SIMORINA FASHION')}">
  <div class="hero-over">
    ${b.subheadline ? `<p>${esc(b.subheadline)}</p>` : ''}
    <a href="#products" class="shop-now" ${preview ? '' : `data-cta="${esc(b.cta_link)}"`}>${esc(b.cta_label || 'Shop Now')} →</a>
  </div>`;

const MAX_SLIDES = 5, SLIDE_MS = 4000;

const HERO_CACHE = 'simorinaHero';
let heroTimer;

/* Supabase লাইব্রেরির অপেক্ষা না করে সরাসরি REST API থেকে ব্যানার */
async function fetchHero() {
  try { return (await getJSON('/api/banners')).slice(0, MAX_SLIDES); }
  catch (e) { console.error(e); return null; }
}

/* আগের বারের ব্যানার সাথে সাথে দেখায়, বদলে থাকলে পরে নতুনটা বসায় */
/* অ্যাডমিন প্যানেলে ঠিক করা ডেলিভারি চার্জ */
let freeOver = 0;
async function loadFees() {
  const s = (await getJSON('/api/settings').catch(() => ({}))).settings || {};
  const bn = n => String(n).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]);
  freeOver = Number(s.freeOver) > 0 ? Number(s.freeOver) : 0;
  [['inside', 'feeInside'], ['outside', 'feeOutside']].forEach(([area, key]) => {
    const fee = Number(s[key]), old = DELIVERY[area].fee;
    if (s[key] === undefined || !(fee >= 0) || fee === old) return;
    ['delivery', 'faq'].forEach(k => (POLICIES[k][1] = POLICIES[k][1].replace('৳' + bn(old), '৳' + bn(fee))));
    DELIVERY[area].fee = fee;
  });
  if ($('#totals')) $('#totals').innerHTML = totalsHTML();
}

async function loadHero() {
  let shown = null;
  try {
    const cached = JSON.parse(localStorage.getItem(HERO_CACHE));
    if (Array.isArray(cached) && cached.length) { renderHero(cached); shown = JSON.stringify(cached); }
  } catch {}
  const fresh = await fetchHero();
  if (!fresh) { if (!shown) renderHero([FALLBACK_HERO]); return; }
  try {
    if (fresh.length) localStorage.setItem(HERO_CACHE, JSON.stringify(fresh));
    else localStorage.removeItem(HERO_CACHE);
  } catch {}
  if (JSON.stringify(fresh) !== shown) renderHero(fresh.length ? fresh : [FALLBACK_HERO]);
}

function renderHero(banners) {
  const el = $('#hero');
  clearInterval(heroTimer);
  el.ontouchstart = el.ontouchend = null;
  el.removeAttribute('aria-busy');
  el.className = 'wrap slider';
  el.innerHTML = banners.map((b, i) => `<div class="hero slide${i ? '' : ' on'}">${heroHTML(b, false, i > 0)}</div>`).join('') +
    (banners.length > 1 ? `<div class="dots">${banners.map((_, i) => `<button class="${i ? '' : 'on'}" aria-label="ব্যানার ${i + 1}"></button>`).join('')}</div>` : '');
  $$('img', el).forEach(image => (image.onerror = () => { image.onerror = null; image.src = FALLBACK_HERO.image_url; }));
  if (banners.length < 2) return;

  const slides = $$('.slide', el), dots = $$('.dots button', el);
  let current = 0;
  const show = n => {
    const previous = current;
    current = (n + slides.length) % slides.length;
    /* শুধু চলতি ও পরের ছবিটা নামে, সব একসাথে নয় */
    [current, (current + 1) % slides.length].forEach(i => {
      const image = $('img[data-src]', slides[i]);
      if (image) { image.src = image.dataset.src; image.removeAttribute('data-src'); }
    });
    if (current !== previous) {
      const back = n < previous; // পেছনে গেলে বাম থেকে আসে
      slides.forEach(x => x.classList.remove('prev', 'from-left', 'to-right'));
      slides[current].classList.remove('on');
      slides[current].classList.toggle('from-left', back);
      void el.offsetWidth; // শুরুর অবস্থান বসিয়ে তারপর অ্যানিমেশন
      slides[current].classList.remove('from-left');
      slides[previous].classList.add('prev');
      slides[previous].classList.toggle('to-right', back);
    }
    slides.forEach((x, i) => {
      x.classList.toggle('on', i === current);
      /* পালস শুধু বদলে আসা ব্যানারে; পেজ খোলার প্রথম ব্যানারে নয় */
      if (current !== previous) x.classList.toggle('pulse', i === current);
    });
    dots.forEach((x, i) => x.classList.toggle('on', i === current));
    clearInterval(heroTimer);
    heroTimer = setInterval(() => show(current + 1), SLIDE_MS);
  };
  dots.forEach((dot, i) => (dot.onclick = () => show(i)));
  /* মোবাইলে আঙুল দিয়ে ডানে-বামে টানলেও বদলাবে */
  let startX = 0;
  el.ontouchstart = e => (startX = e.touches[0].clientX);
  el.ontouchend = e => {
    const moved = e.changedTouches[0].clientX - startX;
    if (Math.abs(moved) > 50) show(current + (moved < 0 ? 1 : -1));
  };
  show(0);
}

/* "party", "#eid", "Eid Collection", "?category=casual" — সবই ক্যাটাগরি ফিল্টারে যায় */
const slug = v => String(v).toLowerCase().replace(/[^a-z]+/g, '-').replace(/^-|-$/g, '');
function categoryFor(link) {
  let v = String(link || '').trim();
  try { v = decodeURIComponent(v); } catch {}
  v = slug(v.replace(/^.*(#|[?&]cat(egory)?=|\/category\/)/i, ''));
  return Object.keys(CATEGORIES).find(k => k === v || slug(CATEGORIES[k]) === v);
}

function followLink(link) {
  const category = categoryFor(link);
  if (!category && /^https:\/\//i.test(link)) return void (location.href = link);
  if (category && category !== 'all') return showCategory(category);
  showCategory('all');
  $('#sections').scrollIntoView();
}

/* ---------- customer reviews ও blog ---------- */
let reviews = [], posts = [], postsReady = false;
const stars = n => '★'.repeat(n) + `<i>${'★'.repeat(5 - n)}</i>`;
const postDate = d => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

const postCard = x => `
  <a class="post" href="/blog/${esc(x.id)}" data-nav>
    <img src="${esc(x.image_url || 'assets/images/brand/logo.png')}" alt="" loading="lazy">
    <span><b>${esc(x.title)}</b><small>${esc(postDate(x.created_at))}</small><em>Read More</em></span>
  </a>`;

async function loadCommunity() {
  [reviews, posts] = await Promise.all([getJSON('/api/reviews').catch(() => []), getJSON('/api/blog').catch(() => [])]);
  postsReady = true;
  renderCommunity();
  if (onBlogPath()) renderBlogPage();
}

function renderCommunity() {
  $('#community').innerHTML = `
    <section class="sec reviews"><div class="wrap">
      <p class="sec-eyebrow">Customer Reviews</p>
      <h2 class="sec-title">ক্রেতাদের মতামত</h2>
      ${reviews.length ? `<div class="review-row">${reviews.map(r => `
        <article class="review">
          <header><span class="quote">”</span><span class="who"><b>${esc(r.name)}</b><small>${esc(r.role)}</small></span><span class="avatar">${esc([...r.name.trim()][0].toUpperCase())}</span></header>
          <p>${esc(r.comment)}</p>
          <div class="stars">${stars(r.rating)}</div>
        </article>`).join('')}</div>` : '<p class="empty">প্রথম রিভিউটি আপনিই দিন।</p>'}
      <p class="center"><button class="btn" data-review>রিভিউ দিন</button></p>
    </div></section>
    ${posts.length ? `<section class="sec blogs"><div class="wrap">
      <div class="blog-head"><h2>Latest Blogs</h2><a href="/blog" data-nav>VIEW ALL</a></div>
      <div class="post-grid">${posts.slice(0, 4).map(postCard).join('')}</div>
    </div></section>` : ''}`;
}

function renderBlogPage() {
  const page = $('#blogPage'), id = location.pathname.split('/')[2];
  if (!postsReady) { page.innerHTML = '<p class="empty">লোড হচ্ছে...</p>'; return; }
  if (!id) {
    document.title = 'Blog — SIMORINA FASHION';
    page.innerHTML = `<h2 class="sec-title">Blog</h2>` + (posts.length ? `<div class="post-grid">${posts.map(postCard).join('')}</div>` : '<p class="empty">এখনো কোনো ব্লগ প্রকাশ হয়নি।</p>');
    return;
  }
  const x = posts.find(p => String(p.id) === id);
  if (!x) { page.innerHTML = '<p class="empty">লেখাটি পাওয়া যায়নি। <a href="/blog" data-nav>সব ব্লগ দেখুন</a></p>'; return; }
  document.title = `${x.title} — SIMORINA FASHION`;
  page.innerHTML = `<article class="article">
    <p class="crumbs"><a href="/" data-nav>Home</a> › <a href="/blog" data-nav>Blog</a></p>
    <h1>${esc(x.title)}</h1><small>${esc(postDate(x.created_at))}</small>
    ${x.image_url ? `<img src="${esc(x.image_url)}" alt="">` : ''}
    <div class="body">${esc(x.body)}</div>
  </article>`;
}


function openReviewForm(forProduct) {
  openModal(`<h2>রিভিউ দিন</h2>
    <form class="form" id="reviewForm" novalidate>
      <label>আপনার নাম<input type="text" name="name" maxlength="60" autocomplete="name"></label>
      <label>পেশা (ইচ্ছা হলে)<input type="text" name="role" maxlength="60" placeholder="যেমন: শিক্ষিকা"></label>
      <fieldset class="rate"><legend>রেটিং</legend>${[5, 4, 3, 2, 1].map(n => `<input type="radio" name="rating" value="${n}" id="r${n}"><label for="r${n}" aria-label="${n} তারা">★</label>`).join('')}</fieldset>
      <label>আপনার মতামত<textarea name="comment" rows="4" maxlength="600"></textarea></label>
      <input type="text" name="website" class="trap" tabindex="-1" autocomplete="off" aria-hidden="true">
      <small>নাম, পেশা, রেটিং ও মতামত অনুমোদনের পর সাইটে সবাই দেখতে পাবেন।</small>
      <p class="error" id="reviewError" role="alert"></p>
      <button class="btn full">জমা দিন</button>
    </form>`);
  const f = $('#reviewForm');
  f.oninput = () => ($('#reviewError').textContent = '');
  f.onsubmit = async e => {
    e.preventDefault();
    const v = Object.fromEntries(new FormData(f)), button = $('button.btn', f);
    const row = { name: v.name.trim(), role: v.role.trim(), rating: Number(v.rating), comment: v.comment.trim() };
    if (forProduct) row.product_id = forProduct;
    const error = row.name.length < 2 ? 'আপনার নাম লিখুন।' : !row.rating ? 'তারায় চাপ দিয়ে রেটিং দিন।' : row.comment.length < 5 ? 'আপনার মতামত লিখুন।' : '';
    $('#reviewError').textContent = error;
    if (error) return;
    button.disabled = true; button.textContent = 'জমা হচ্ছে...';
    let failed = false;
    if (!v.website) { // website ঘরটি শুধু বট পূরণ করে
      try { failed = !(await fetch('/api/reviews', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(row) })).ok; }
      catch { failed = true; }
    }
    if (failed) {
      button.disabled = false; button.textContent = 'জমা দিন';
      $('#reviewError').textContent = 'জমা হয়নি। একটু পরে আবার চেষ্টা করুন।';
      return;
    }
    f.outerHTML = '<p>ধন্যবাদ! আপনার রিভিউ পেয়েছি, অনুমোদনের পর সাইটে দেখা যাবে।</p>';
  };
}
document.addEventListener('click', e => {
  const reviewButton = e.target.closest('[data-review]');
  if (reviewButton) return openReviewForm(reviewButton.dataset.review);
  const a = e.target.closest('a[data-nav]');
  if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
  e.preventDefault();
  go(a.getAttribute('href'));
});

/* ---------- customer account ---------- */
let user = null, providers = {}, authMode = 'login', recovering = false;
const PROVIDERS = { google: 'Google', facebook: 'Facebook' };

async function startAccount() {
  if (!db?.auth?.onAuthStateChange) return;
  const problem = new URLSearchParams(location.search).get('error_description');
  if (problem) toast(problem);
  db.auth.onAuthStateChange((event, session) => {
    const before = user?.id;
    user = session?.user || null;
    if (event === 'PASSWORD_RECOVERY') recovering = true;
    if (event === 'SIGNED_OUT') form.name = form.phone = form.address = '';
    // টোকেন রিফ্রেশে টাইপ করা ফর্ম যেন মুছে না যায়
    if (onAccountPath() && (before !== user?.id || event === 'PASSWORD_RECOVERY')) setTimeout(renderAccount);
  });
  try {
    if (session.expired()) await db.auth.signOut({ scope: 'local' });
    user = (await db.auth.getSession()).data.session?.user || null;
  } catch (e) { console.error(e); }
  // Google/Facebook বাটন শুধু Supabase কনফিগার করা থাকলেই চেক করে (খালি থাকলে অযথা 404 এড়ায়)
  if (CONFIG.supabaseUrl && CONFIG.supabaseAnonKey) {
    fetch(`${CONFIG.supabaseUrl}/auth/v1/settings?apikey=${CONFIG.supabaseAnonKey}`, { signal: AbortSignal.timeout(6000) })
      .then(r => r.json()).then(s => { providers = s.external || {}; if (onAccountPath() && !user) renderAccount(); }).catch(() => {});
  }
}

/* মোবাইল নম্বরের অ্যাকাউন্ট ভেতরে একটি ঠিকানা হিসেবে রাখা হয় (SMS লাগে না); ডোমেইনটি এই সাইটেরই, মেইল যায় না */
const PHONE_DOMAIN = '@phone.happy-web-blush-two.vercel.app';
const phoneOf = v => {
  const n = String(v).replace(/[০-৯]/g, d => '০১২৩৪৫৬৭৮৯'.indexOf(d)).replace(/[\s-]/g, '').replace(/^\+?88/, '');
  return /^01[3-9]\d{8}$/.test(n) ? n : '';
};
const loginEmail = v => phoneOf(v) ? phoneOf(v) + PHONE_DOMAIN : /^\S+@\S+\.\S+$/.test(v.trim()) ? v.trim().toLowerCase() : '';
const userLabel = u => u.email?.endsWith(PHONE_DOMAIN) ? u.email.slice(0, -PHONE_DOMAIN.length) : u.email;

const authMessage = error => ({
  invalid_credentials: 'মোবাইল/ইমেইল বা পাসওয়ার্ড ভুল।',
  email_not_confirmed: 'আগে ইমেইলে পাঠানো লিংকে চাপ দিয়ে অ্যাকাউন্ট কনফার্ম করুন।',
  user_already_exists: 'এই মোবাইল/ইমেইলে আগে থেকেই অ্যাকাউন্ট আছে। লগইন করুন।',
  weak_password: 'আরও শক্ত পাসওয়ার্ড দিন।',
  email_address_not_authorized: 'এখন অ্যাকাউন্ট খোলা যাচ্ছে না। WhatsApp-এ আমাদের জানান।',
  over_email_send_rate_limit: 'অনেকবার চেষ্টা হয়েছে। কিছুক্ষণ পরে আবার করুন।'
}[error.code] || error.message);

/* "Remember me" বন্ধ থাকলে ব্রাউজার বন্ধ করে ফিরলে লগআউট */
const session = {
  set(remember) { try { localStorage.setItem('simorina-remember', remember ? '1' : '0'); sessionStorage.setItem('simorina-open', '1'); } catch {} },
  expired() { try { return localStorage.getItem('simorina-remember') === '0' && !sessionStorage.getItem('simorina-open'); } catch { return false; } }
};

const helpHTML = () => `<div class="sheet"><a href="${esc($('#waFloat').href)}" target="_blank" rel="noopener">WhatsApp-এ মেসেজ করুন</a><a href="tel:${esc(CONFIG.phone)}">কল করুন: ${esc(CONFIG.phone)}</a></div>
  <button class="link" data-policy="privacy">Privacy policy</button> <button class="link" data-policy="return">Return Policy</button>`;

function renderAccount() {
  const page = $('#accountPage');
  document.title = 'আমার অ্যাকাউন্ট — SIMORINA FASHION';
  if (!db?.auth?.onAuthStateChange) { page.innerHTML = `<div class="panel narrow"><p>এই মুহূর্তে অ্যাকাউন্ট ব্যবহার করা যাচ্ছে না।</p>${helpHTML()}</div>`; return; }
  if (recovering) return renderNewPassword();
  if (user) return renderProfile();

  const signup = authMode === 'signup';
  const social = Object.entries(PROVIDERS).filter(([k]) => providers[k]);
  const eye = '<button type="button" class="eye" aria-label="পাসওয়ার্ড দেখান"><svg viewBox="0 0 24 24"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg></button>';
  const pass = (name, label, extra = '') => `<div class="field"><div class="row"><label for="au-${name}">${label}</label>${extra}</div>
    <div class="pass"><input id="au-${name}" type="password" name="${name}" autocomplete="${signup ? 'new-password' : 'current-password'}">${eye}</div></div>`;
  page.innerHTML = `<div class="auth">
    <h1>${signup ? 'Create your account' : 'Welcome back'}</h1>
    <p class="auth-sub">${signup ? 'Shop faster and track your orders' : 'Sign in to your account'}</p>
    <form class="form" id="authForm" novalidate>
      ${signup ? '<div class="field"><label for="au-name">Full name</label><input id="au-name" type="text" name="name" maxlength="80" autocomplete="name"></div>' : ''}
      <div class="field"><label for="au-id">Mobile number or email</label><input id="au-id" type="text" name="id" autocomplete="username" placeholder="01XXXXXXXXX or you@example.com"></div>
      ${pass('password', 'Password', signup ? '' : '<button type="button" class="forgot" id="forgot">Forgot password?</button>')}
      ${signup ? pass('confirm', 'Confirm password') : '<label class="remember"><input type="checkbox" name="remember" checked> Remember me</label>'}
      <p class="error" id="authError" role="alert"></p>
      <button class="btn-gold">${signup ? 'Create account' : 'Sign in'}</button>
    </form>
    <p class="or">অথবা</p>
    <button type="button" class="btn full social google" id="gLogin">Google দিয়ে চালিয়ে যান</button>
    ${social.map(([k, v]) => `<button class="btn full social ${k}" data-oauth="${k}">${v} দিয়ে চালিয়ে যান</button>`).join('')}
    <p class="auth-switch">${signup ? 'Already have an account?' : 'New customer?'} <button type="button" data-mode="${signup ? 'login' : 'signup'}">${signup ? 'Sign in' : 'Create an account'}</button></p>
    ${helpHTML()}</div>`;

  $$('[data-mode]', page).forEach(b => (b.onclick = () => { authMode = b.dataset.mode; renderAccount(); }));
  $$('.eye', page).forEach(b => (b.onclick = () => {
    const input = b.previousElementSibling;
    input.type = input.type === 'password' ? 'text' : 'password';
  }));
  $('#gLogin').onclick = async () => {
    const say = msg => ($('#authError').textContent = msg);
    if (!window.googleIdToken) return say('একটু পরে আবার চাপুন।');
    try {
      const token = await window.googleIdToken();
      const { data, error } = await authCall('google', { token });
      if (error) return say(error.message);
      session.set(true);
      user = data.user;
      renderAccount();
    } catch (e) {
      if (e.code !== 'auth/popup-closed-by-user') say('Google লগইন হয়নি, আবার চেষ্টা করুন।');
    }
  };
  $$('[data-oauth]', page).forEach(b => (b.onclick = async () => {
    session.set(true);
    const { error } = await db.auth.signInWithOAuth({ provider: b.dataset.oauth, options: { redirectTo: `${location.origin}/account` } });
    if (error) $('#authError').textContent = authMessage(error);
  }));
  const f = $('#authForm'), say = msg => ($('#authError').textContent = msg);
  const values = () => Object.fromEntries(new FormData(f));
  f.onsubmit = async e => {
    e.preventDefault();
    const v = values(), email = loginEmail(v.id), phone = phoneOf(v.id), button = $('.btn-gold', f);
    if (signup && v.name.trim().length < 2) return say('আপনার নাম লিখুন।');
    if (!email) return say('সঠিক মোবাইল নম্বর বা ইমেইল দিন।');
    if (v.password.length < (signup ? 8 : 1)) return say(signup ? 'পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের দিন।' : 'পাসওয়ার্ড দিন।');
    if (signup && v.password !== v.confirm) return say('দুই ঘরের পাসওয়ার্ড মিলছে না।');
    button.disabled = true; say('');
    session.set(signup || !!v.remember);
    const { data, error } = signup
      ? await db.auth.signUp({ email, password: v.password, options: { data: { full_name: v.name.trim(), ...(phone ? { phone } : {}) }, emailRedirectTo: `${location.origin}/account` } })
      : await db.auth.signInWithPassword({ email, password: v.password });
    button.disabled = false;
    if (error) return say(phone && signup && /email/.test(error.code || '') ? 'এখন মোবাইল নম্বর দিয়ে অ্যাকাউন্ট খোলা যাচ্ছে না। ইমেইল দিয়ে খুলুন।' : authMessage(error));
    if (!data.session) {
      if (phone) return say('এখন মোবাইল নম্বর দিয়ে অ্যাকাউন্ট খোলা যাচ্ছে না। ইমেইল দিয়ে খুলুন।');
      f.innerHTML = '<p>আপনার ইমেইলে একটি লিংক পাঠানো হয়েছে। লিংকে চাপ দিয়ে তারপর লগইন করুন।</p>'; return;
    }
    user = data.session.user;
    renderAccount();
  };
  const forgot = $('#forgot');
  if (forgot) forgot.onclick = async () => {
    const id = values().id.trim(), email = loginEmail(id);
    if (!email) return say('আগে উপরে আপনার ইমেইল বা মোবাইল নম্বর লিখুন।');
    return say(`পাসওয়ার্ড বদলাতে ${CONFIG.phone} নম্বরে যোগাযোগ করুন।`);
    if (phoneOf(id)) return say(`মোবাইল অ্যাকাউন্টের পাসওয়ার্ড বদলাতে ${CONFIG.phone} নম্বরে যোগাযোগ করুন।`);
    const { error } = await db.auth.resetPasswordForEmail(email, { redirectTo: `${location.origin}/account` });
    say(error ? authMessage(error) : 'পাসওয়ার্ড বদলানোর লিংক ইমেইলে পাঠানো হয়েছে।');
  };
}

function renderNewPassword() {
  $('#accountPage').innerHTML = `<form class="panel form narrow" id="newPass"><h2>নতুন পাসওয়ার্ড</h2>
    <label>পাসওয়ার্ড (কমপক্ষে ৮ অক্ষর)<input type="password" name="password" minlength="8" required autocomplete="new-password"></label>
    <p class="error" id="passError"></p><button class="btn">সেভ করুন</button></form>`;
  $('#newPass').onsubmit = async e => {
    e.preventDefault();
    const { error } = await db.auth.updateUser({ password: new FormData(e.target).get('password') });
    if (error) { $('#passError').textContent = authMessage(error); return; }
    recovering = false; toast('পাসওয়ার্ড বদলেছে ✓'); renderAccount();
  };
}

async function renderProfile() {
  const page = $('#accountPage'), me = user.user_metadata || {};
  page.innerHTML = `<div class="chips acc-menu" style="justify-content:center;margin-bottom:16px"><button type="button" data-tab="profile">প্রোফাইল</button><button type="button" data-tab="orders" class="on">আমার অর্ডার</button><button type="button" data-tab="pass">পাসওয়ার্ড</button></div>
    <div class="panel narrow" data-pane="profile" hidden><h2>আমার অ্যাকাউন্ট</h2><p>${esc(userLabel(user))}</p>
      <form class="form" id="profileForm">
        <label>নাম<input type="text" name="full_name" maxlength="80" value="${esc(me.full_name || me.name)}"></label>
        <label>মোবাইল<input type="tel" name="phone" maxlength="20" value="${esc(me.phone)}"></label>
        <label>ঠিকানা<textarea name="address" rows="3" maxlength="400">${esc(me.address)}</textarea></label>
        <button class="btn">সেভ করুন</button>
      </form>
      <button class="btn ghost full" id="signOut">লগআউট</button>${helpHTML()}</div>
    <div class="panel narrow" data-pane="orders"><h3>আমার অর্ডার</h3><div id="myOrders">লোড হচ্ছে...</div><div class="row" id="orderPager"></div></div>
    <form class="panel form narrow" data-pane="pass" id="passForm" hidden><h3>পাসওয়ার্ড বদলান</h3><label>নতুন পাসওয়ার্ড (কমপক্ষে ৮ অক্ষর)<input type="password" name="password" minlength="8" required autocomplete="new-password"></label><button class="btn">বদলান</button></form>`;
  $$('[data-tab]', page).forEach(b => (b.onclick = () => {
    $$('[data-tab]', page).forEach(x => x.classList.toggle('on', x === b));
    $$('[data-pane]', page).forEach(x => (x.hidden = x.dataset.pane !== b.dataset.tab));
  }));
  $('#passForm').onsubmit = async e => {
    e.preventDefault();
    const res = await db.auth.updateUser({ password: new FormData(e.target).get('password') });
    if (res.error) return toast(authMessage(res.error));
    e.target.reset(); toast('পাসওয়ার্ড বদলেছে ✓');
  };
  $('#profileForm').onsubmit = async e => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.target));
    const res = await db.auth.updateUser({ data });
    if (res.error) return toast(authMessage(res.error));
    user = res.data.user;
    form.name = data.full_name; form.phone = data.phone; form.address = data.address;
    toast('সেভ হয়েছে ✓');
  };
  $('#signOut').onclick = async () => { await db.auth.signOut(); user = null; form.name = form.phone = form.address = ''; renderAccount(); };
  const { data, error } = await db.from('orders').select('*').eq('user_id', user.id).order('created_at', { ascending: false }).limit(50);
  const box = $('#myOrders');
  if (!box) return;
  if (error) { box.textContent = 'অর্ডার আনা যায়নি।'; return; }
  let n = 0;
  const pages = Math.ceil(data.length / 5);
  const draw = () => {
    box.innerHTML = data.slice(n * 5, n * 5 + 5).map(o => `<div class="my-order">
      <div class="row"><b>${esc(o.order_code)}</b><span>${esc(o.status)}</span></div>
      <small>${esc(postDate(o.created_at))} · ${o.items.map(i => `${esc(i.name)} × ${esc(i.qty)}`).join(', ')}</small>
      <div class="row"><span>মোট</span><b>${tk(o.total)}</b></div>
    </div>`).join('') || '<p>লগইন অবস্থায় করা অর্ডার এখানে দেখা যাবে।</p>';
    $('#orderPager').innerHTML = pages > 1 ? `<button class="btn ghost" data-p="-1" ${n ? '' : 'disabled'}>পূর্ববর্তী</button><span>${n + 1} / ${pages}</span><button class="btn ghost" data-p="1" ${n < pages - 1 ? '' : 'disabled'}>পরবর্তী</button>` : '';
    $$('#orderPager [data-p]').forEach(b => (b.onclick = () => { n += Number(b.dataset.p); draw(); }));
  };
  draw();
}

/* ---------- layers ---------- */
function closeAll() {
  $('#modal').hidden = true;
  $('#drawer').classList.remove('open');
  $('#menuDrawer').classList.remove('open');
  $('#overlay').hidden = true;
  document.body.classList.remove('locked', 'nav-away');
}
function showLayer() { $('#overlay').hidden = false; document.body.classList.add('locked'); }

function openModal(html) {
  const m = $('#modal');
  $('#menuDrawer').classList.remove('open');
  m.innerHTML = `<div class="head"><span></span><button class="close" data-close aria-label="বন্ধ করুন">×</button></div>${html}`;
  m.hidden = false; m.scrollTop = 0; showLayer();
}

/* ---------- share ও related ---------- */
const productURL = id => `${location.origin}/product/${encodeURIComponent(id)}`;

/* ---------- route: /  এবং  /product/<id> ---------- */
const onProductPath = () => /^\/product(\/|$)/.test(location.pathname);
const onBlogPath = () => /^\/blog(\/|$)/.test(location.pathname);
const onAccountPath = () => /^\/account\/?$/.test(location.pathname);
const onSubPath = () => /^\/(product|blog|review|account|privacy)(\/|$)/.test(location.pathname);
const productId = () => { try { return decodeURIComponent(location.pathname.split('/')[2] || ''); } catch { return ''; } };

function route() {
  const page = $('#productPage'), id = productId(), single = onProductPath() && !!id;
  view.category = pathCategory();
  renderTabs(); renderGrid();
  page.hidden = !single;
  $('#accountPage').hidden = !onAccountPath();
  $('#hero').hidden = onProductPath() || onBlogPath() || onAccountPath() || view.category !== 'all'; // ব্যানার শুধু হোমপেজে, গ্যালারি পেজে নয়
  $('#blogPage').hidden = !onBlogPath();
  layout();
  document.title = onProductPath() && !single
    ? 'All Products — SIMORINA FASHION'
    : view.category !== 'all'
      ? `${CATEGORIES[view.category]} — SIMORINA FASHION`
      : 'SIMORINA FASHION — লেডিস থ্রি-পিস';
  if (single) openProduct(id); else page.innerHTML = '';
  if (onBlogPath()) renderBlogPage();
  if (onAccountPath()) renderAccount();
  if (/^\/privacy\/?$/.test(location.pathname)) openPolicy('privacy');
  if (/^\/review\/?$/.test(location.pathname)) openReviewForm();
}
function go(path) {
  closeAll();
  if (location.pathname !== path) history.pushState(null, '', path);
  route();
  window.scrollTo({ top: 0, behavior: 'instant' });
}
/* প্রোডাক্ট পেজ থেকে ক্যাটাগরি/সার্চ ব্যবহার করলে তালিকায় ফেরা */
const leaveProduct = () => { if (onSubPath()) go('/'); };
window.addEventListener('popstate', () => { closeAll(); clearSearch(); route(); });
async function shareProduct(p) {
  const url = productURL(p.id);
  if (navigator.share) {
    try { return await navigator.share({ title: p.title, text: `${p.title} — ${tk(finalPrice(p))}`, url }); }
    catch (e) { if (e.name === 'AbortError') return; }
  }
  try { await navigator.clipboard.writeText(url); toast('প্রোডাক্টের লিংক কপি হয়েছে ✓'); }
  catch { prompt('লিংকটি কপি করুন', url); }
}

/* একই জেন্ডারের (Kids/Women) ও একই ক্যাটাগরির প্রোডাক্ট দেখানো হয় — বড় ও ছোট মিক্স হয় না */
const genderOf = x => x.gender || (x.categories?.includes('kids') ? 'kids' : 'women');
function relatedHTML(p) {
  const g = genderOf(p);
  const score = x => (x.in_stock ? 10 : 0) + x.categories.filter(c => c !== 'new' && p.categories.includes(c)).length;
  return stripHTML('Related Products', products.filter(x => x.id !== p.id && genderOf(x) === g).sort((a, b) => score(b) - score(a)).slice(0, 4));
}
function stripHTML(title, items) {
  if (!items.length) return '';
  return `<section class="related"><h3>${title}</h3><div class="related-grid">${items.map(x => `
    <button data-open="${esc(x.id)}">
      <span class="rel-pic"${altImage(x)}><img src="${esc(x.images[0])}" alt="" loading="lazy"></span>
      <span>${esc(x.title)}</span>
      ${priceHTML(x)}
    </button>`).join('')}</div></section>`;
}

/* আগে দেখা প্রোডাক্ট — শুধু এই ব্রাউজারে থাকে */
const RECENT_KEY = 'sf_recent';
function recentHTML(p) {
  let ids = [];
  try { ids = JSON.parse(localStorage.getItem(RECENT_KEY)) || []; } catch {}
  if (!Array.isArray(ids)) ids = [];
  ids = ids.map(String).filter(id => id !== String(p.id));
  try { localStorage.setItem(RECENT_KEY, JSON.stringify([String(p.id), ...ids].slice(0, 12))); } catch {}
  return stripHTML('Recently Viewed', ids.map(id => products.find(x => String(x.id) === id)).filter(Boolean).slice(0, 4));
}

/* ---------- product detail ---------- */
const SWATCH = { black: '#1f2430', 'কালো': '#1f2430', white: '#fff', 'সাদা': '#fff', red: '#c0262d', 'লাল': '#c0262d', maroon: '#8b2348', 'মেরুন': '#8b2348',
  blue: '#3b5a8a', 'নীল': '#3b5a8a', navy: '#1f2f5c', green: '#4a7157', 'সবুজ': '#4a7157', pink: '#c65f80', 'গোলাপি': '#c65f80', yellow: '#e6b422', 'হলুদ': '#e6b422',
  purple: '#6d4a8c', 'বেগুনি': '#6d4a8c', orange: '#e07b2a', 'কমলা': '#e07b2a', golden: '#b88a3b', gold: '#b88a3b', grey: '#8d8d8d', gray: '#8d8d8d', brown: '#7a5234', beige: '#d9c7a7', cream: '#f1e6cc', olive: '#77743a', teal: '#2a7f7c', peach: '#f2ab8f' };
const dot = name => `<i class="dot" style="background:${SWATCH[String(name).trim().toLowerCase()] || 'conic-gradient(#c65f80,#e6b422,#4a7157,#3b5a8a,#c65f80)'}"></i>`;
function openProduct(id) {
  const page = $('#productPage');
  const p = products.find(x => String(x.id) === id);
  if (!p) { page.innerHTML = '<p class="empty">প্রোডাক্টটি পাওয়া যায়নি। <a href="/" data-nav>সব প্রোডাক্ট দেখুন</a></p>'; return; }
  document.title = `${p.title} — SIMORINA FASHION`;
  // একটি মাত্র অপশন থাকলে আগেই বেছে রাখা হয়, সাইজ কাস্টমারকে বাছতে হবে
  const sel = { size: p.sizes.length === 1 ? p.sizes[0] : '', color: p.colors.length === 1 ? p.colors[0] : '', qty: 1 };
  const chips = (key, values) => `<div class="chips pick-${key}">${values.map(v => `<button type="button" data-${key}="${esc(v)}" class="${sel[key] === v ? 'on' : ''}">${key === 'color' ? dot(v) : ''}${esc(v)}</button>`).join('')}</div>`;
  const ready_sizes = p.sizes.filter(s => s !== 'Unstitched');
  const both = p.sizes.includes('Unstitched') && ready_sizes.length > 0;
  const off = p.sale_price != null && p.sale_price < p.price ? Math.round((1 - p.sale_price / p.price) * 100) : 0;
  const acc = (title, html, open) => `<details class="acc"${open ? ' open' : ''}><summary>${title}</summary>${html}</details>`;
  const facts = [['ধরন', typeOf(p)], ['ফেব্রিক', p.fabric], ['কাজ', p.work], ['রং', p.colors.join(', ')], ['সাইজ', p.sizes.join(', ')]]
    .filter(([, v]) => v).map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('');

  page.innerHTML = `<p class="crumbs"><a href="/" data-nav>Home</a> › ${esc(p.title)}</p><div class="detail">
    <div class="gallery">
      <div class="zoom" id="zoom"><img src="${esc(p.images[0])}" alt="${esc(p.title)}"></div>
      <div class="thumbs">${p.images.map((s, i) => `<button data-thumb="${esc(s)}" class="${i ? '' : 'on'}"><img src="${esc(s)}" alt="ছবি ${i + 1}"></button>`).join('')}</div>
    </div>
    <div class="info">
      <div class="info-top"><p class="type-label">${typeOf(p) || (genderOf(p) === 'kids' ? "Kids' Wear" : 'লেডিস ফ্যাশন')}</p>
        <button type="button" class="share" data-share><svg viewBox="0 0 24 24"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/></svg>Share</button></div>
      <h2>${esc(p.title)}</h2>
      <div class="price-line">${priceHTML(p)}${off ? `<span class="off">−${off}%</span>` : ''}</div>
      <p class="stock ${p.in_stock ? '' : 'none'}">${p.in_stock ? 'স্টকে আছে' : 'স্টক শেষ'}</p>
      ${p.details ? `<p class="long">${esc(p.details)}</p>` : ''}
      <div><p class="pick-label"><b>কালার:</b> <span id="colorName">${esc(sel.color)}</span></p>${chips('color', p.colors)}</div>
      ${both ? `<div><p class="pick-label"><b>টাইপ / Stitching:</b> <span id="typeName">Stitched</span></p><div class="chips type-cards"><button type="button" data-type="Stitched" class="on"><b>Stitched</b><small>রেডি মেইড (সাইজ প্রযোজ্য)</small></button><button type="button" data-type="Unstitched" class=""><b>Unstitched</b><small>আনস্টিচড (Free Size)</small></button></div></div>` : ''}
      <div class="size-qty">
        <div id="sizeBox"><p class="pick-label"><b>সাইজ:</b> <span id="sizeName">${esc(sel.size)}</span></p>${chips('size', p.sizes)}</div>
        <div><p class="pick-label"><b>পরিমাণ</b></p><span class="qty"><button data-q="-1" aria-label="কমান">−</button><span id="q">1</span><button data-q="1" aria-label="বাড়ান">+</button></span></div>
      </div>
      ${p.in_stock && (p.sizes.length > 1 || p.colors.length > 1) ? `<div class="more-box">
        <div class="row"><b>আরো কিনতে চান?</b><small>একাধিক কালার/সাইজ একসাথে যোগ করুন</small></div>
        <button type="button" class="dashed" data-more>+ আরেকটি ভ্যারিয়েন্ট যোগ করুন</button>
      </div>` : ''}
      <p class="error" id="pickError" role="alert"></p>
      <button class="btn full" data-add ${p.in_stock ? '' : 'disabled'}>কার্টে যোগ করুন</button>
      <button class="btn ghost full" data-wa ${p.in_stock ? '' : 'disabled'}>WhatsApp-এ অর্ডার করুন</button>
      <p class="perks"><span>✓ ক্যাশ অন ডেলিভারি</span><span>✓ সারা বাংলাদেশে ডেলিভারি</span></p>
      <div>
        ${acc('বিবরণ', `<dl>${facts}</dl><ul><li>আলো ও স্ক্রিনের সেটিংয়ের কারণে পণ্যের রং সামান্য ভিন্ন দেখাতে পারে।</li><li>কাজ ও প্রিন্টের অবস্থান প্রতিটি পিসে সামান্য আলাদা হতে পারে।</li></ul>`, true)}
        ${acc('শিপিং', `<p>${Object.values(DELIVERY).map(v => `${v.label}: ${tk(v.fee)}`).join('<br>')}<br>সাধারণত ঢাকায় ১–৩ দিন, ঢাকার বাইরে ৩–৫ দিন।</p>`)}
        ${acc('রিটার্ন', `<p>${POLICIES.return[1]}</p>`)}
      </div>
    </div>
  </div>${relatedHTML(p)}${recentHTML(p)}`;

  if (both) {
    $('[data-size="Unstitched"]', page).hidden = true;
    if (ready_sizes.length === 1) {
      sel.size = ready_sizes[0];
      $$('[data-size]', page).find(x => x.dataset.size === ready_sizes[0])?.classList.add('on');
    }
    $('#sizeName').textContent = sel.size;
  }

  const zoom = $('#zoom'), big = $('img', zoom);
  const move = e => {
    const r = zoom.getBoundingClientRect();
    big.style.transformOrigin = `${(e.clientX - r.left) / r.width * 100}% ${(e.clientY - r.top) / r.height * 100}%`;
  };
  zoom.onpointerenter = e => e.pointerType === 'mouse' && zoom.classList.add('on');
  zoom.onpointerleave = e => e.pointerType === 'mouse' && zoom.classList.remove('on');
  zoom.onpointermove = move;
  zoom.onclick = e => { move(e); if (e.pointerType !== 'mouse') zoom.classList.toggle('on'); };

  $('#productPage .detail').onclick = e => {
    const b = e.target.closest('button');
    if (!b) return;
    const d = b.dataset;
    const ready = () => {
      const ok = sel.size && sel.color;
      $('#pickError').textContent = ok ? '' : 'অনুগ্রহ করে সাইজ ও রং বেছে নিন।';
      return ok;
    };
    const mark = (key, value) => {
      sel[key] = value;
      $$(`[data-${key}]`, page).forEach(x => x.classList.toggle('on', x.dataset[key] === value));
      $(`#${key}Name`).textContent = value;
    };
    if ('share' in d) {
      shareProduct(p);
    } else if (d.thumb) {
      big.src = d.thumb;
      $$('.thumbs button').forEach(x => x.classList.toggle('on', x === b));
    } else if (d.type) {
      const un = d.type === 'Unstitched';
      $$('[data-type]', page).forEach(x => x.classList.toggle('on', x === b));
      $('#sizeBox').style.visibility = un ? 'hidden' : '';
      $('#typeName').textContent = d.type;
      mark('size', un ? 'Unstitched' : ready_sizes.length === 1 ? ready_sizes[0] : '');
      $('#pickError').textContent = '';
    } else if (d.size || d.color) {
      mark(d.size ? 'size' : 'color', d.size || d.color);
      $('#pickError').textContent = '';
    } else if (d.q) {
      sel.qty = Math.min(20, Math.max(1, sel.qty + Number(d.q)));
      $('#q').textContent = sel.qty;
    } else if ('add' in d) {
      if (!ready()) return;
      addToCart(p, sel);
      toast('কার্টে যোগ হয়েছে ✓');
    } else if ('more' in d) {
      if (!ready()) return;
      addToCart(p, sel);
      if (p.colors.length > 1) mark('color', '');
      if (p.sizes.length > 1 && sel.size !== 'Unstitched') mark('size', '');
      sel.qty = 1; $('#q').textContent = 1;
      toast('কার্টে যোগ হয়েছে ✓ এবার অন্য কালার/সাইজ বাছুন');
    } else if ('wa' in d) {
      if (!ready()) return;
      const text = [`আসসালামু আলাইকুম, এই পণ্যটি অর্ডার করতে চাই:`, p.title, `সাইজ: ${sel.size} | রং: ${sel.color} | পরিমাণ: ${sel.qty}`, `দাম: ${tk(finalPrice(p))}`, productURL(p.id)].join('\n');
      location.href = `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(text)}`;
    }
  };
}

/* ---------- cart ---------- */
function addToCart(p, { size, color, qty }) {
  const found = cart.find(i => i.product_id === p.id && i.size === size && i.color === color);
  if (found) found.qty = Math.min(20, found.qty + qty);
  else cart.push({ product_id: p.id, type: typeOf(p), name: p.title, image: p.images[0], size, color, qty, price: finalPrice(p) });
  saveCart();
}
function saveCart() {
  store.set(cart);
  $('#cartCount').textContent = $('#cartCount2').textContent = cart.reduce((n, i) => n + i.qty, 0);
}
/* পুরনো কার্টে থাকা দাম/স্টক হালনাগাদ করা */
function syncCart() {
  cart = cart.flatMap(i => {
    const p = products.find(x => x.id === i.product_id);
    return p && p.in_stock && p.sizes.includes(i.size) && p.colors.includes(i.color) ? [{ ...i, price: finalPrice(p), name: p.title, image: p.images[0], type: typeOf(p) }] : [];
  });
  saveCart();
}

const form = { name: '', phone: '', address: '', area: '' };
const feeText = fee => fee ? tk(fee) : 'ফ্রি 🎉';

const drawerHead = title => `<div class="head"><h2>${title}</h2><button class="close" data-close aria-label="বন্ধ করুন">×</button></div>`;

let coupon = null; // { code, discount, subtotal }
async function applyCoupon() {
  const code = (form.coupon || '').trim().toUpperCase(), { subtotal } = totals();
  const note = $('#couponNote');
  if (!code) { coupon = null; if (note) note.textContent = ''; }
  else {
    const res = await fetch('/api/coupon', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code, subtotal }) }).then(r => r.json()).catch(() => ({}));
    coupon = res.discount > 0 ? { code, discount: res.discount, subtotal } : null;
    if (note) note.textContent = coupon ? '✓ কুপন যোগ হয়েছে' : 'এই কুপনটি এখন প্রযোজ্য নয়।';
  }
  if ($('#totals')) $('#totals').innerHTML = totalsHTML();
}

function totals() {
  const subtotal = cart.reduce((n, i) => n + i.price * i.qty, 0);
  let fee = DELIVERY[form.area]?.fee;
  if (freeOver && subtotal >= freeOver && fee !== undefined) fee = 0;
  const discount = coupon && coupon.subtotal === subtotal ? coupon.discount : 0;
  return { subtotal, fee, discount, total: subtotal - discount + (fee || 0) };
}
function totalsHTML() {
  const t = totals();
  return `${freeOver ? `<p class="free-note">${t.subtotal >= freeOver ? '🎉 ডেলিভারি ফ্রি!' : `আর ${tk(freeOver - t.subtotal)} কিনলে ডেলিভারি ফ্রি`}</p>` : ''}<div class="row"><span>মোট</span><span>${tk(t.subtotal)}</span></div>
    ${t.discount ? `<div class="row"><span>কুপন ছাড় (${esc(coupon.code)})</span><span>−${tk(t.discount)}</span></div>` : ''}
    <div class="row"><span>ডেলিভারি চার্জ</span><span>${t.fee === undefined ? 'এলাকা বেছে নিন' : feeText(t.fee)}</span></div>
    <div class="row grand"><span>সর্বমোট</span><span>${tk(t.total)}</span></div>`;
}

function renderCart() {
  const d = $('#drawer');
  if (!cart.length) { d.innerHTML = drawerHead('আপনার কার্ট') + '<p class="empty">কার্ট খালি আছে।</p><button class="btn ghost full" data-close>← শপিং চালিয়ে যান</button>'; return; }
  d.innerHTML = drawerHead('আপনার কার্ট') + `
    <form class="checkout" id="checkout" novalidate>
      <section class="co-card">
        <p class="co-title">আপনার অর্ডারটি কনফার্ম করতে তথ্যগুলো পূরণ করে “অর্ডার কনফার্ম করুন” বাটনে ক্লিক করুন।</p>
        <div class="co-body form">
          <label><span>আপনার নাম লিখুন <em>*</em></span><input type="text" name="name" autocomplete="name" maxlength="80" placeholder="যেমন: রহিমা আক্তার" value="${esc(form.name)}"></label>
          <label><span>আপনার নাম্বার লিখুন <em>*</em></span><input type="tel" name="phone" autocomplete="tel" placeholder="যেমন: 017XXXXXXXX" value="${esc(form.phone)}"></label>
          <label><span>ঠিকানা লিখুন <em>*</em> <small>জেলা, উপজেলা, থানা, পৌরসভা</small></span><textarea name="address" rows="3" autocomplete="street-address" maxlength="400" placeholder="গ্রাম/বাসা নং, রোড, জেলা, উপজেলা, থানা, পৌরসভা">${esc(form.address)}</textarea></label>
          <p class="pick-label">ডেলিভারি এরিয়া নির্বাচন করুন <em>*</em></p>
          <div class="areas">
            ${Object.entries(DELIVERY).map(([k, v]) => `<label><input type="radio" name="area" value="${k}" ${form.area === k ? 'checked' : ''}> ${v.label} <b>${tk(v.fee)}</b></label>`).join('')}
          </div>
          <p class="pick-label">পেমেন্ট মেথড</p>
          <label class="pay-method"><input type="radio" checked> Cash On Delivery</label>
          <p class="error" id="formError" role="alert"></p>
          <button class="btn full" id="confirm">অর্ডার কনফার্ম করুন</button>
          <button type="button" class="btn ghost full" id="waOrder">WhatsApp-এ অর্ডার পাঠান</button>
          <button type="button" class="btn ghost full" data-close>← শপিং চালিয়ে যান</button>
        </div>
      </section>
      <section class="co-card">
        <p class="co-title">আপনার কার্ট</p>
        <table class="co-table">
          <thead><tr><th>ডিলিট</th><th>প্রোডাক্ট</th><th>পরিমাণ</th><th>মূল্য</th></tr></thead>
          <tbody>${cart.map((i, n) => `<tr>
            <td><button type="button" class="del" data-remove="${n}" aria-label="ডিলিট"><svg viewBox="0 0 24 24"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/></svg></button></td>
            <td><div class="co-item"><img src="${esc(i.image)}" alt=""><span><b>${esc(i.name)}</b><small>${esc(i.color)} · ${esc(i.size)}</small></span></div></td>
            <td><span class="qty"><button type="button" data-inc="${n}" data-by="-1">−</button><span>${i.qty}</span><button type="button" data-inc="${n}" data-by="1">+</button></span></td>
            <td><b>${tk(i.price * i.qty)}</b></td></tr>`).join('')}</tbody>
        </table>
        <div class="co-coupon"><input type="text" name="coupon" maxlength="30" value="${esc(form.coupon || '')}" placeholder="কুপন কোড (যেমন: SAVE10)" aria-label="কুপন কোড"><button type="button" class="btn" id="couponBtn">প্রয়োগ</button></div>
        <p class="free-note" id="couponNote" role="status"></p>
        <div class="totals" id="totals">${totalsHTML()}</div>
      </section>
    </form>`;

  const f = $('#checkout');
  f.oninput = () => {
    Object.assign(form, Object.fromEntries(new FormData(f)));
    $('#totals').innerHTML = totalsHTML();
  };
  f.onsubmit = e => { e.preventDefault(); placeOrder(); };
  f.elements.coupon.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); applyCoupon(); } };
  $('#waOrder').onclick = () => placeOrder(true);
  $('#couponBtn').onclick = applyCoupon;
  if (form.coupon) applyCoupon(); // পরিমাণ বদলালে ছাড় আবার হিসাব
}
function openCart() {
  const me = user?.user_metadata || {};
  form.name ||= me.full_name || me.name || '';
  form.phone ||= me.phone || '';
  form.address ||= me.address || '';
  renderCart();
  $('#drawer').classList.add('open'); showLayer();
  document.body.classList.add('nav-away'); }

/* ---------- order ---------- */
const orderCode = () => '#ORD-' + Array.from(crypto.getRandomValues(new Uint8Array(4)), n => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[n % 32]).join('');

async function placeOrder(viaWhatsApp) {
  const phone = form.phone.replace(/[০-৯]/g, d => '০১২৩৪৫৬৭৮৯'.indexOf(d)).replace(/[\s-]/g, '').replace(/^\+?88/, '');
  const error = form.name.trim().length < 2 ? 'আপনার নাম লিখুন।'
    : !/^01[3-9]\d{8}$/.test(phone) ? 'সঠিক ১১ সংখ্যার মোবাইল নম্বর দিন।'
    : form.address.trim().length < 8 ? 'পূর্ণ ঠিকানা লিখুন।'
    : !DELIVERY[form.area] ? 'ডেলিভারি এলাকা বেছে নিন।' : '';
  $('#formError').textContent = error;
  if (error) return;

  const button = $(viaWhatsApp ? '#waOrder' : '#confirm'), label = button.textContent;
  const busy = on => { $('#confirm').disabled = $('#waOrder').disabled = on; button.textContent = on ? 'অপেক্ষা করুন...' : label; };
  const fail = text => { busy(false); $('#formError').textContent = text; };
  busy(true);

  if ((form.coupon || '').trim()) {
    await applyCoupon();
    if (!coupon) {
      return fail('কুপনটি প্রযোজ্য নয়। কুপনের ঘর খালি করে আবার চেষ্টা করুন।');
    }
  }
  const t = totals();
  const order = {
    order_code: orderCode(), customer_name: form.name.trim(), phone, address: form.address.trim(), delivery_area: form.area,
    items: cart.map(({ image, type, ...i }) => i), subtotal: t.subtotal, delivery_charge: t.fee, total: t.total,
    ...(t.discount ? { coupon_code: coupon.code, discount: t.discount } : {})
  };

  let saved_ok = false;
  try {
    const res = await fetch('/api/orders', { method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(8000),
      body: JSON.stringify({ ...order, items: cart.map(i => ({ product_id: i.product_id ?? i.id, size: i.size, color: i.color, qty: i.qty })) }) });
    const data = await res.json();
    if (data.error === 'product unavailable') return fail('কার্টের একটি পণ্য আর স্টকে নেই। পেজ রিফ্রেশ করুন।');
    if (data.error === 'invalid coupon') return fail('কুপনটি আর প্রযোজ্য নয়।');
    if (res.status === 429) return fail(`এই নম্বর থেকে অল্প সময়ে অনেক অর্ডার হয়েছে। ${CONFIG.phone} নম্বরে কল করুন।`);
    saved_ok = res.ok;
    if (saved_ok) Object.assign(order, data); // সার্ভারের হিসাবই চূড়ান্ত
    else { console.error(data.error); delete order.discount; order.total = order.subtotal + order.delivery_charge; }
  } catch (e) { console.error(e); }
  // "Confirm Order" শুধু তখনই সফল, যখন অর্ডার সত্যিই জমা হয়েছে
  if (!viaWhatsApp && !saved_ok) return fail('অর্ডারটি জমা হয়নি। নিচের WhatsApp বাটনে চাপ দিয়ে পাঠান।');

  const message = [
    `🛍️ নতুন অর্ডার — SIMORINA FASHION`,
    `Order ID: ${order.order_code}`, '',
    `নাম: ${order.customer_name}`, `ফোন: ${order.phone}`, `ঠিকানা: ${order.address}`,
    `Delivery Area: ${DELIVERY[form.area].label}`, '',
    'পণ্য:',
    ...order.items.map((i, n) => `${n + 1}. ${i.name}\n   Size: ${i.size} | Color: ${i.color} | Qty: ${i.qty} | ${tk(i.price)} × ${i.qty} = ${tk(i.price * i.qty)}`),
    '', `Subtotal: ${tk(order.subtotal)}`, ...(order.discount ? [`কুপন (${order.coupon_code}): −${tk(order.discount)}`] : []), `Delivery Charge: ${feeText(order.delivery_charge)}`, `Grand Total: ${tk(order.total)}`
  ].join('\n');
  const url = `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(message)}`;

  cart = []; saveCart();
  coupon = null; form.coupon = '';
  $('#drawer').innerHTML = drawerHead('অর্ডার') + `
    <div class="success">
      <div class="tick">✓</div>
      <h2>ধন্যবাদ!</h2>
      <p>আপনার অর্ডার আইডি <b>${order.order_code}</b></p>
      <p>ডেলিভারি চার্জ: <b>${feeText(order.delivery_charge)}</b> · মোট: <b>${tk(order.total)}</b></p>
      <p>${viaWhatsApp ? 'অর্ডারটি নিশ্চিত করতে WhatsApp-এ মেসেজটি <b>Send</b> করুন।' : 'আপনার অর্ডার জমা হয়েছে। আমরা শিগগিরই ফোন করে জানাব।'}</p>
      <p id="waCount" role="status"></p>
      <a class="btn wa" id="waOpen" href="${esc(url)}" target="_blank" rel="noopener">WhatsApp খুলুন</a>
      <button class="btn ghost" data-close>আরও কেনাকাটা করুন</button>
    </div>`;
  if (!viaWhatsApp) return;
  // কাস্টমার অর্ডার আইডি দেখার সময় পান; তারপর একই ট্যাবে WhatsApp খোলে (Facebook-এর ভেতরের ব্রাউজারে popup আটকে যায়)
  let left = 3;
  const note = $('#waCount');
  const tick = () => {
    if (!note.isConnected || !$('#drawer').classList.contains('open')) return clearInterval(timer);
    if (!left) { clearInterval(timer); location.href = url; return; }
    note.textContent = `${left--} সেকেন্ড পরে WhatsApp নিজে থেকে খুলবে`;
  };
  const timer = setInterval(tick, 1000);
  tick();
  $('#waOpen').onclick = () => { clearInterval(timer); note.textContent = ''; };
}

/* ---------- mobile bottom menu ---------- */
/* সার্চ না করে অন্য কিছুতে গেলে সার্চ বার নিজে থেকে সরে যায় */
let searchY = 0;
function hideSearch() {
  if (!$('.header').classList.contains('searching')) return;
  $('.header').classList.remove('searching');
  $('#search').blur();
}
document.addEventListener('click', e => { if (!e.target.closest('.search,[data-mob="search"]')) hideSearch(); }, true);
window.addEventListener('scroll', () => { if (!$('#search').value && Math.abs(window.scrollY - searchY) > 60) hideSearch(); }, { passive: true });
function mobileAction(name) {
  if (name === 'cart') return openCart();
  if (name === 'search') {
    const open = $('.header').classList.toggle('searching');
    searchY = window.scrollY;
    if (open) return $('#search').focus();
    view.q = $('#search').value = '';
    return renderGrid();
  }
  if (name === 'home') {
    $('.header').classList.remove('searching');
    return showCategory('all');
  }
  if (name === 'menu') return openMenu();
  go('/account');
}
/* বাম দিক থেকে স্লাইড হয়ে আসা মেনু */
function openMenu() {
  const d = $('#menuDrawer');
  d.innerHTML = `
    <div class="menu-head">
      <a href="/" data-nav class="menu-brand"><b>SIMORINA</b><small>FASHION · ESTD 2025</small></a>
      <button class="close" data-close aria-label="বন্ধ করুন">×</button>
    </div>
    <nav class="menu-list">
      ${Object.entries(CATEGORIES).map(([k, v]) => `<button data-cat="${k}">${v}</button>`).join('')}
      <a href="/blog" data-nav>Blog</a>
      ${['about', 'contact', 'delivery', 'return'].map(k => `<button data-policy="${k}">${POLICIES[k][0]}</button>`).join('')}
    </nav>`;
  d.classList.add('open');
  showLayer();
  document.body.classList.add('nav-away');
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-mob]');
  if (b) mobileAction(b.dataset.mob);
});

/* ---------- events ---------- */
document.addEventListener('click', e => {
  const t = e.target.closest('[data-cat],[data-open],[data-quick],[data-pick],[data-close],[data-inc],[data-remove],[data-policy],[data-cta],#cartBtn,#overlay');
  if (!t) return;
  const d = t.dataset;
  if (d.cat) {
    showCategory(d.cat);
  } else if (d.quick) {
    const p = products.find(x => String(x.id) === d.quick);
    addToCart(p, { size: p.sizes[0], color: p.colors[0], qty: 1 });
    toast('কার্টে যোগ হয়েছে ✓');
  } else if (d.pick) {
    go(`/product/${encodeURIComponent(d.pick)}`);
    toast('সাইজ ও রং বেছে কার্টে যোগ করুন');
  } else if (d.open) go(`/product/${encodeURIComponent(d.open)}`);
  else if (t.id === 'cartBtn') openCart();
  else if (t.id === 'overlay' || 'close' in d) closeAll();
  else if (d.inc) {
    const i = cart[d.inc];
    i.qty = Math.min(20, Math.max(1, i.qty + Number(d.by)));
    saveCart(); renderCart();
  } else if (d.remove) { cart.splice(d.remove, 1); saveCart(); renderCart(); }
  else if (d.policy) openPolicy(d.policy);
  else if ('cta' in d) { e.preventDefault(); followLink(d.cta); }
});
function openPolicy(key) {
    const d = { policy: key };
    const text = d.policy === 'track' ? 'আমার অর্ডারের অবস্থা জানতে চাই। অর্ডার আইডি: ' : 'আসসালামু আলাইকুম, SIMORINA FASHION সম্পর্কে জানতে চাই।';
    const actions = ['track', 'contact'].includes(d.policy)
      ? `<div class="sheet"><a href="https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(text)}" target="_blank" rel="noopener">WhatsApp-এ মেসেজ করুন</a><a href="tel:${esc(CONFIG.phone)}">কল করুন: ${esc(CONFIG.phone)}</a></div>` : '';
    if (d.policy === 'track') return openTracking(actions);
    openModal(`<h2>${POLICIES[d.policy][0]}</h2><p>${POLICIES[d.policy][1]}</p>${actions}`);
}
function openTracking(actions) {
  openModal(`<h2>অর্ডার ট্র্যাকিং</h2><form class="form" id="trackForm">
    <label>অর্ডার কোড<input name="code" required maxlength="20" placeholder="#ORD-AB12"></label>
    <label>মোবাইল নম্বর<input name="phone" type="tel" required maxlength="20" placeholder="01XXXXXXXXX"></label>
    <button class="btn">স্ট্যাটাস দেখুন</button></form><div id="trackResult" role="status"></div>${actions}`);
  $('#trackForm').onsubmit = async e => {
    e.preventDefault();
    const f = new FormData(e.target), box = $('#trackResult');
    box.textContent = 'খোঁজা হচ্ছে...';
    try {
      const r = await fetch('/api/track', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code: f.get('code'), phone: phoneOf(f.get('phone')) }) });
      const o = await r.json();
      if (!r.ok) { box.textContent = o.error; return; }
      const names = { pending: 'Pending — যাচাইয়ের অপেক্ষায়', confirmed: 'Confirmed — নিশ্চিত হয়েছে', shipped: 'Shipped — পাঠানো হয়েছে', delivered: 'Delivered — পৌঁছে গেছে', cancelled: 'Cancelled — বাতিল' };
      box.innerHTML = `<p><b>${esc(o.order_code)}</b><br>স্ট্যাটাস: <b>${esc(names[String(o.status).toLowerCase()] || o.status)}</b><br>মোট: ${tk(o.total)} · ${new Date(o.created_at).toLocaleDateString('bn-BD')}</p>`;
    } catch { box.textContent = 'সংযোগ হয়নি, আবার চেষ্টা করুন।'; }
  };
}
document.addEventListener('keydown', e => e.key === 'Escape' && closeAll());
$('#search').oninput = e => { view.q = e.target.value; if (view.q) leaveProduct(); renderGrid(); if (view.q) $('#products').scrollIntoView(); };
document.addEventListener('click', e => {
  const arrow = e.target.closest('[data-slide]');
  if (!arrow) return;
  $('.sec-row', arrow.closest('.sec')).slide(Number(arrow.dataset.slide));
});

/* ---------- start ---------- */
(async function init() {
  if (location.hash === '#admin') return location.replace('/admin'); // পুরনো বুকমার্ক
  $('#year').textContent = new Date().getFullYear();
  $('#waFloat').href = `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent('আসসালামু আলাইকুম, SIMORINA FASHION-এর থ্রি-পিস সম্পর্কে জানতে চাই।')}`;
  if (CONFIG.messenger || CONFIG.facebook) $('#msgFloat').href = CONFIG.messenger || CONFIG.facebook;
  else $('#msgFloat').remove();
  // যে লিংক CONFIG-এ দেওয়া আছে শুধু সেই আইকন দেখায়
  for (const [id, url] of [['fb', CONFIG.facebook], ['ig', CONFIG.instagram], ['tt', CONFIG.tiktok], ['yt', CONFIG.youtube]]) {
    if (url) Object.assign($(`#${id}Link`), { href: url, hidden: false });
  }
  $('#contactInfo').innerHTML = ['SIMORINA FASHION', CONFIG.email, `Call us: ${CONFIG.phone}`, CONFIG.address].filter(Boolean).map(esc).join('<br>');
  renderTabs(); saveCart();
  if (pathCategory() !== 'all') $('#hero').hidden = true;
  if (onProductPath() || onBlogPath() || onAccountPath()) { $('#hero').hidden = true; $('#products').hidden = !onProductPath() || !!productId(); } // লোডের সময় হোমপেজ যেন ঝলক না দেয়
  loadHero(); // ব্যানার সবার আগে
  db = accountDb;
  await startAccount();
  loadFees();
  loadCommunity();
  products = await loadProducts();
  syncCart(); renderSections();
  const old = new URLSearchParams(location.search).get('p'); // আগের ?p= লিংক
  if (old) history.replaceState(null, '', `/product/${encodeURIComponent(old)}`);
  route();
})();

/* পেজের একদম নিচে ভাসমান বাটন যেন কপিরাইট লেখা না ঢাকে */
if ('IntersectionObserver' in window) {
  new IntersectionObserver(([e]) => document.body.classList.toggle('at-foot', e.isIntersecting)).observe($('.footer-bar .copy'));
}

/* নিচে স্ক্রল করলে ভাসমান বাটন কিছুটা সরে যায়, ওপরে উঠলে ফিরে আসে */
let lastY = window.scrollY;
window.addEventListener('scroll', () => {
  const y = Math.max(0, window.scrollY);
  if (Math.abs(y - lastY) < 8) return;
  document.body.classList.toggle('scroll-down', y > lastY && y > 120);
  lastY = y;
}, { passive: true });
