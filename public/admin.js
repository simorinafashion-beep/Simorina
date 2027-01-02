// ================== থিম ==================
const THEMES = {
  blush:{ brand:'#d9848f','brand-dark':'#b96b77','brand-soft':'#fbeff1',gold:'#c9a961',ink:'#3d2f33','ink-soft':'#5a4549',muted:'#8a7a7e',line:'#f0e4e6',bg:'#fdf8f6' },
  gold:{ brand:'#c9a961','brand-dark':'#a98a44','brand-soft':'#faf4e6',gold:'#d4b16a',ink:'#2e2621','ink-soft':'#4a3d32',muted:'#8a7a6a',line:'#f0e8d6',bg:'#fdfaf3' },
  navy:{ brand:'#3c5a7a','brand-dark':'#2c4460','brand-soft':'#eef3f9',gold:'#c9a961',ink:'#1e2a38','ink-soft':'#3a4858',muted:'#7a8696',line:'#e0e7ef',bg:'#f5f8fc' },
  emerald:{ brand:'#2a9d8f','brand-dark':'#1f7a6f','brand-soft':'#e6f5f3',gold:'#c9a961',ink:'#1f3a37','ink-soft':'#3a5552',muted:'#7a8a88',line:'#dcebe8',bg:'#f4faf9' }
};
function applyTheme(name){
  const t = THEMES[name]; if (!t) return;
  Object.keys(t).forEach(k => document.documentElement.style.setProperty('--' + k, t[k]));
  document.querySelectorAll('.theme-switcher button').forEach(b => b.classList.toggle('on', b.dataset.theme === name));
  try { localStorage.setItem('simorina-theme', name); } catch {}
}
document.querySelectorAll('.theme-switcher button').forEach(b =>
  b.addEventListener('click', () => applyTheme(b.dataset.theme)));
applyTheme(localStorage.getItem('simorina-theme') || 'blush');

// ================== কনফিগ (cf-db.js Cloudflare D1/R2 ব্যাকএন্ড ব্যবহার করে) ==================
const sb = cfDb.createClient(location.origin, 'cf');
const SITE_PHONE = '01922261868';

// ================== স্টেট ==================
let products = [], filteredProducts = [];
let orders = [], filteredOrders = [];
let banners = [], coupons = [], blogs = [];
let productPage = 1, orderPage = 1;
const ROWS_PER_PAGE = 20;
let stockFilter = 'all', orderFilter = 'all', catFilter = 'all', userType = 'all';
let cfg = { phone:SITE_PHONE, in:80, out:150, low:5 };
let siteData = {};

const bnNum = v => String(v||'').replace(/[০-৯]/g, d => '০১২৩৪৫৬৭৮৯'.indexOf(d));
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const armed = new Set();
/* ব্রাউজারের popup আটকে গেলেও যেন ডিলিট করা যায়: দুইবার চাপতে হয় */
function sure(key){
  if (armed.delete(key)) return true;
  armed.add(key); setTimeout(() => armed.delete(key), 5000);
  toast('নিশ্চিত হলে ৫ সেকেন্ডের মধ্যে আবার চাপুন', 'info'); return false;
}
const $ = s => document.querySelector(s);
const $$ = s => document.querySelectorAll(s);

// ================== হেল্পার ==================
function esc(v){return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function fmt(n){return Number(n||0).toLocaleString('en-IN')}
function slugify(s){return String(s||'').toLowerCase().trim().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')}
function closeModal(id){document.getElementById(id).classList.remove('show')}
function openModal(id){document.getElementById(id).classList.add('show')}
function toast(msg, type='success'){
  const el = document.createElement('div');
  el.className = 'toast' + (type==='error'?' toast-error':type==='info'?' toast-info':'');
  el.textContent = msg;
  document.body.appendChild(el);
  requestAnimationFrame(() => el.classList.add('show'));
  setTimeout(() => { el.classList.remove('show'); setTimeout(() => el.remove(), 300); }, 3000);
}

const CATS = { new:'New', ready:'Ready to Wear', unstitched:'Unstitched', party:'Party Wear', kids:"Kids' Wear" };
const GENDER = { women:'Women', kids:'Kids' };
const STITCH = { unstitched:'Unstitched', stitched:'Stitched', both:'Both' };
const genderOf = p => GENDER[p.gender] || 'Women';
const typeOf = p => STITCH[p.stitching] || '—';

// ================== 🖨️ ডাইনামিক @page প্রিন্ট ==================
function doPrint(html, pageSize, margin){
  let style = document.getElementById('dynamic-page-style');
  if (!style) {
    style = document.createElement('style');
    style.id = 'dynamic-page-style';
    document.head.appendChild(style);
  }
  style.textContent = `@page { size: ${pageSize}; margin: ${margin}; }`;

  const area = document.getElementById('printArea');
  area.innerHTML = html;
  document.body.classList.add('printing');

  /* ছবি লোড হওয়ার পর প্রিন্ট; মোবাইলে print() আগেই ফিরে আসে, তাই লেখা মুছে ফেলা হয় না */
  const loaded = [...area.querySelectorAll('img')].map(i => i.complete ? null : new Promise(r => { i.onload = i.onerror = r; }));
  Promise.race([Promise.all(loaded), new Promise(r => setTimeout(r, 4000))]).then(() => setTimeout(() => window.print(), 150));
}

// ================== ইমেজ আপলোড ==================
async function shrink(file, max = 1600, target = 200 * 1024){
  try {
    const bmp = await createImageBitmap(file);
    let blob;
    /* লক্ষ্যের মধ্যে না আসা পর্যন্ত আগে মান, তারপর মাপ কমানো হয় */
    for (const side of [max, 1400, 1200, 1000, 800]) {
      const k = Math.min(1, side / Math.max(bmp.width, bmp.height));
      const c = Object.assign(document.createElement('canvas'), { width:Math.round(bmp.width * k), height:Math.round(bmp.height * k) });
      const g = c.getContext('2d');
      const draw = () => g.drawImage(bmp, 0, 0, c.width, c.height);
      const save = (type, q) => new Promise(r => c.toBlob(r, type, q));
      draw();
      for (const q of [.82, .72, .62]) {
        blob = await save('image/webp', q);
        if (blob?.type !== 'image/webp') { // কিছু iPhone ব্রাউজার WebP বানাতে পারে না
          g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); draw();
          blob = await save('image/jpeg', q);
        }
        if (blob && blob.size <= target) break;
      }
      if (blob && blob.size <= target) break;
    }
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], blob.type === 'image/webp' ? 'image.webp' : 'image.jpg', { type:blob.type });
  } catch { return file; }
}
async function uploadImage(original, bucket){
  const file = await shrink(original, 1600, bucket === 'hero-banners' ? 130 * 1024 : 200 * 1024);
  if (file.size > 5 * 1024 * 1024) throw new Error('ছবি ৫ MB-এর কম হতে হবে');
  const ext = { 'image/webp':'webp', 'image/png':'png' }[file.type] || 'jpg';
  const path = `${crypto.randomUUID()}.${ext}`;
  const { error } = await sb.storage.from(bucket).upload(path, file, { cacheControl:'31536000' });
  if (error) throw error;
  return sb.storage.from(bucket).getPublicUrl(path).data.publicUrl;
}
/* আর কেউ ব্যবহার না করলে আপলোড করা ফাইল (R2 /media/) মুছে ফেলা */
async function removeFiles(urls){
  const used = new Set([...products.flatMap(p => p.images || []), ...banners.map(b => b.image_url), ...blogs.map(b => b.image_url)]);
  const keys = [];
  for (const url of urls) {
    if (!url || used.has(url)) continue;
    const cf = /\/media\/([^?#]+)/.exec(url);
    if (cf) keys.push(cf[1]);
  }
  if (keys.length) await sb.storage.from('media').remove(keys);
}
async function resolveImage(urlInput, fileInput, bucket){
  if (fileInput?.files?.[0]) return await uploadImage(fileInput.files[0], bucket);
  return (urlInput||'').trim() || null;
}

// ================== ইউজার ==================
let userList = [], userPage = 0;
const isPhoneLogin = u => /^01\d{9}@phone\./.test(u.email);
const userRow = u => ({
  name: u.full_name || '—',
  contact: isPhoneLogin(u) ? u.email.split('@')[0] : u.email,
  type: u.google ? 'Google' : isPhoneLogin(u) ? 'ফোন' : 'ইমেইল',
  date: new Date(u.created_at).toLocaleDateString('bn-BD')
});
function filteredUsers(){
  const q = $('#userSearch').value.trim().toLowerCase();
  return userList.map(userRow).filter(u => (userType === 'all' || u.type === userType) && (!q || `${u.name} ${u.contact}`.toLowerCase().includes(q)));
}
function renderUsers(){
  const list = filteredUsers(), pages = Math.max(1, Math.ceil(list.length / 20));
  userPage = Math.min(userPage, pages - 1);
  const all = userList.map(userRow), count = t => all.filter(u => u.type === t).length;
  const kinds = [['all','মোট ইউজার',all.length,'pink'], ['Google','Google',count('Google'),'green'], ['ফোন','ফোন',count('ফোন'),'orange'], ['ইমেইল','ইমেইল',count('ইমেইল'),'purple']];
  $('#userStats').innerHTML = kinds.map(([,t,n,c]) => `<div class="stat-card ${c}"><h3>${t}</h3><div class="value">${n}</div></div>`).join('');
  $('#userChips').innerHTML = kinds.map(([k,t,n]) => `<button class="chip ${k===userType?'on':''}" data-v="${k}">${k==='all'?'সব':t} (${n})</button>`).join('');
  $$('#userChips button').forEach(b => b.onclick = () => { userType = b.dataset.v; userPage = 0; renderUsers(); });
  $('#usersBody').innerHTML = list.slice(userPage * 20, userPage * 20 + 20).map(u => `<tr><td><strong>${esc(u.name)}</strong></td><td>${esc(u.contact)}</td><td><span class="badge badge-green">${u.type}</span></td><td>${u.date}</td></tr>`).join('') || '<tr><td colspan="4">কোনো ইউজার পাওয়া যায়নি</td></tr>';
  $('#userPageInfo').textContent = `${userPage + 1} / ${pages}`;
  $('#userPrev').disabled = !userPage;
  $('#userNext').disabled = userPage >= pages - 1;
}
async function loadUsers(){
  const r = await fetch('/api/admin/users').catch(() => null);
  if (!r?.ok) { $('#usersBody').innerHTML = '<tr><td colspan="4">ডেটা আনা যায়নি</td></tr>'; return; }
  userList = (await r.json()).users;
  renderUsers();
}
$('#userSearch').oninput = () => { userPage = 0; renderUsers(); };
$('#userReload').onclick = loadUsers;
$('#userPrev').onclick = () => { userPage--; renderUsers(); };
$('#userNext').onclick = () => { userPage++; renderUsers(); };
// ================== নেভিগেশন ==================
$$('#mainNav a').forEach(link => {
  link.addEventListener('click', e => {
    e.preventDefault();
    const page = link.dataset.page;
    $$('#mainNav a').forEach(a => a.classList.remove('active'));
    link.classList.add('active');
    $$('.page').forEach(p => p.classList.remove('active'));
    $(`#page-${page}`).classList.add('active');
    ({dashboard:renderDashboard, products:renderProducts, orders:renderOrders,
      banners:() => { renderBanners(); drawOffer(); }, coupons:loadCoupons, blogs:renderBlogs, reviews:loadReviews, customers:renderCustomers, users:loadUsers, logs:loadLogs}[page] || (()=>{}))();
  });
});

// ================== ডেটা লোড ==================
async function loadAll(){
  await Promise.all([loadProducts(), loadOrders(), loadBanners(), loadCoupons(), loadBlogs()]);
  renderDashboard();
}
async function loadProducts(){
  const { data, error } = await sb.from('products').select('*').order('created_at', { ascending:false });
  if (error) toast('লোড হয়নি (products): ' + error.message, 'error');
  products = error ? [] : (data || []);
  filteredProducts = [...products];
  renderProducts(); renderDashboard();
}
const fromDbOrder = (o, meta) => ({ ...o, status:String(o.status).toLowerCase(), delivery:o.delivery_charge, ...(meta.get(o.id) || { courier:'', notes:'' }) });
async function fetchOrders(){
  const [a, m] = await Promise.all([sb.from('orders').select('*').order('created_at', { ascending:false }), sb.from('order_meta').select('*')]);
  if (a.error) throw a.error;
  const meta = new Map((m.data || []).map(x => [x.order_id, { courier:x.courier, notes:x.notes }]));
  return (a.data || []).map(o => fromDbOrder(o, meta));
}
async function loadOrders(){
  try { orders = await fetchOrders(); }
  catch (e) { toast('লোড হয়নি (orders): ' + e.message, 'error'); orders = []; }
  filteredOrders = [...orders];
  renderOrders(); renderDashboard();
}
async function loadBanners(){
  const { data, error } = await sb.from('hero_banners').select('*').order('sort_order').order('created_at', { ascending:false });
  if (error) toast('লোড হয়নি (banners): ' + error.message, 'error');
  banners = error ? [] : (data || []).map(b => ({ ...b, title:b.headline, subtitle:b.subheadline, link:b.cta_link, position:b.sort_order, active:b.is_active })); renderBanners();
}
async function loadCoupons(){
  const { data, error } = await sb.from('coupons').select('*').order('created_at', { ascending:false });
  if (error) toast('লোড হয়নি (coupons): ' + error.message, 'error');
  coupons = error ? [] : (data || []); renderCoupons(); renderDashboard();
}
async function loadBlogs(){
  const { data, error } = await sb.from('blog_posts').select('*').order('created_at', { ascending:false });
  if (error) toast('লোড হয়নি (blogs): ' + error.message, 'error');
  blogs = error ? [] : (data || []).map(b => ({ ...b, content:b.body, published:b.is_published })); renderBlogs();
}
// ================== ড্যাশবোর্ড ==================
function renderDashboard(){
  $('#statProducts').textContent = fmt(products.length);
  $('#statOrders').textContent = fmt(orders.length);
  $('#statPending').textContent = fmt(orders.filter(o => o.status === 'pending').length);
  $('#statCoupons').textContent = fmt(coupons.filter(c => c.active).length);
  const sales = orders.filter(o => isSale(o)).reduce((s, o) => s + Number(o.total || 0), 0);
  $('#statSales').textContent = '৳' + fmt(sales);
  const recent = orders.slice(0, 5);
  const tbody = $('#recentOrdersBody');
  if (!recent.length) {
    tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;color:#8a7a7e;padding:26px">কোনো অর্ডার নেই</td></tr>';
    return;
  }
  tbody.innerHTML = recent.map(o => `
    <tr>
      <td><strong style="color:var(--brand-dark);letter-spacing:.5px">${esc(orderCode(o))}</strong></td>
      <td><strong style="color:var(--ink)">${esc(o.customer_name)}</strong></td>
      <td>${esc(o.phone)}</td>
      <td style="color:var(--brand-dark);font-weight:700">৳${fmt(o.total)}</td>
      <td>${statusBadge(o.status)}</td>
      <td>${new Date(o.created_at).toLocaleDateString('bn-BD')}</td>
    </tr>`).join('');
}
function statusBadge(st){
  const map = {
    pending:{t:'Pending',c:'badge-yellow'},
    confirmed:{t:'Confirmed',c:'badge-blue'},
    shipped:{t:'Shipped',c:'badge-purple'},
    delivered:{t:'Delivered',c:'badge-green'},
    cancelled:{t:'Cancelled',c:'badge-red'}
  };
  const m = map[st] || {t:st, c:'badge-gray'};
  return `<span class="badge ${m.c}">${m.t}</span>`;
}
function orderCode(o){
  if (o.order_code) return o.order_code;
  return '#ORD-' + String(o.id||'').slice(0,4).toUpperCase();
}

// ================== পেজিনেশন ==================
function renderPagination(containerId, page, total, rowsPerPage){
  const el = document.getElementById(containerId);
  if (!el) return;
  if (total === 0) { el.innerHTML = ''; return; }

  const totalPages = Math.max(1, Math.ceil(total / rowsPerPage));
  const from = (page - 1) * rowsPerPage + 1;
  const to = Math.min(page * rowsPerPage, total);

  const pages = [];
  if (totalPages <= 7) {
    for (let i = 1; i <= totalPages; i++) pages.push(i);
  } else {
    pages.push(1);
    if (page > 3) pages.push('...');
    for (let i = Math.max(2, page-1); i <= Math.min(totalPages-1, page+1); i++) pages.push(i);
    if (page < totalPages - 2) pages.push('...');
    pages.push(totalPages);
  }

  const pagesHtml = pages.map(p => {
    if (p === '...') return '<span class="pg-ellipsis">…</span>';
    return `<button class="pg-btn ${p===page?'active':''}" data-pg="${p}">${p}</button>`;
  }).join('');

  el.innerHTML = `
    <div class="pg-info">দেখানো হচ্ছে ${from}–${to} / মোট ${total} টি (পেজ ${page}/${totalPages})</div>
    <div class="pg-controls">
      <button class="pg-btn" data-pg="${page-1}" ${page===1?'disabled':''}>‹ Prev</button>
      ${pagesHtml}
      <button class="pg-btn" data-pg="${page+1}" ${page===totalPages?'disabled':''}>Next ›</button>
    </div>`;

  el.querySelectorAll('.pg-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const target = Number(btn.dataset.pg);
      if (!target || target < 1 || target > totalPages || target === page) return;
      if (containerId === 'productsPagination') {
        productPage = target; renderProducts();
      } else if (containerId === 'logsPagination') {
        logPage = target; renderLogs();
      } else {
        orderPage = target; renderOrders();
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  });
}

// ================== প্রোডাক্ট ==================
function renderProducts(){
  const q = ($('#productSearch').value||'').trim().toLowerCase();
  filteredProducts = products.filter(p => {
    const price = Number(p.sale_price ?? p.price);
    if ($('#fMin').value && price < Number($('#fMin').value)) return false;
    if ($('#fMax').value && price > Number($('#fMax').value)) return false;
    if (stockFilter !== 'all' && !!p.in_stock !== (stockFilter === 'in')) return false;
    if (catFilter !== 'all' && !(p.categories||[]).includes(catFilter)) return false;
    if (!q) return true;
    return [p.title,p.sku,p.fabric,p.work,genderOf(p),typeOf(p),...(p.categories||[]),...(p.colors||[])]
      .join(' ').toLowerCase().includes(q);
  });

  const total = filteredProducts.length;
  const totalPages = Math.max(1, Math.ceil(total / ROWS_PER_PAGE));
  if (productPage > totalPages) productPage = totalPages;
  if (productPage < 1) productPage = 1;

  const start = (productPage - 1) * ROWS_PER_PAGE;
  const pageItems = filteredProducts.slice(start, start + ROWS_PER_PAGE);

  $('#productCountLabel').textContent = `মোট ${total} টি প্রোডাক্ট`;
  const tbody = $('#productsBody');
  if (!pageItems.length) {
    tbody.innerHTML = '<tr><td colspan="9" style="text-align:center;color:#8a7a7e;padding:26px">কোনো প্রোডাক্ট নেই</td></tr>';
  } else {
    tbody.innerHTML = pageItems.map(p => {
      const img = (p.images && p.images[0]) ? p.images[0] : '';
      const cats = (p.categories||[]).map(c => {
        return `<span class="badge badge-blue">${esc(CATS[c]||c)}</span>`;
      }).join(' ');
      return `<tr>
        <td>${img?`<img src="${esc(img)}" class="product-thumb">`:'<div class="product-thumb"></div>'}</td>
        <td><strong style="color:var(--ink)">${esc(p.title)}</strong><br><small style="color:var(--muted);font-size:.78rem">${cats||''}</small></td>
        <td style="color:var(--brand-dark);font-weight:700">৳${fmt(p.sale_price ?? p.price)}${p.sale_price!=null?`<br><small style="color:var(--muted);text-decoration:line-through">৳${fmt(p.price)}</small>`:''}</td>
        <td><span class="badge ${p.gender==='kids'?'badge-teal':'badge-pink'}">${genderOf(p)}</span></td>
        <td><span class="badge badge-yellow">${typeOf(p)}</span></td>
        <td>${esc(p.sku||'—')}</td>
        <td style="font-size:.82rem">${(p.colors||[]).join(', ')||'—'}</td>
        <td>${`<button class="badge stock-toggle ${p.in_stock?'badge-green':'badge-red'}" onclick="toggleStock('${p.id}')" title="চাপ দিয়ে বদলান">${p.in_stock?'আছে':'নেই'} ⇄</button>`}</td>
        <td>
          <div style="display:flex;gap:5px;flex-wrap:wrap">
            <button class="btn btn-sm btn-warning" onclick="editProduct('${p.id}')" title="এডিট">✏️</button>
            <button class="btn btn-sm btn-outline" onclick="printProduct('${p.id}')" title="4×4 স্লিপ প্রিন্ট">🖨️</button>
            <button class="btn btn-sm btn-outline" onclick="copyProduct('${p.id}')" title="কপি করে নতুন">📋</button>
            <button class="btn btn-sm btn-danger" onclick="deleteProduct('${p.id}')" title="ডিলিট">🗑️</button>
          </div>
        </td>
      </tr>`;
    }).join('');
  }

  renderPagination('productsPagination', productPage, total, ROWS_PER_PAGE);
}

$('#productSearch').addEventListener('input', () => {
  productPage = 1;
  renderProducts();
});

let keptImages = [];
function drawThumbs(){
  const fresh = [...$('#pImageFile').files];
  $('#pThumbs').innerHTML = keptImages.map((u,i) => `<figure><img src="${esc(u)}" alt=""><button type="button" data-rm="${i}" title="বাদ দিন">✕</button></figure>`).join('')
    + fresh.map(f => `<figure class="new"><img src="${URL.createObjectURL(f)}" alt=""></figure>`).join('');
  $$('#pThumbs [data-rm]').forEach(b => b.onclick = () => { keptImages.splice(Number(b.dataset.rm), 1); drawThumbs(); });
}
$('#pImageFile').addEventListener('change', drawThumbs);
$('#btnAddProduct').addEventListener('click', () => {
  $('#productForm').reset();
  $('#editProductId').value = '';
  $('#pInStock').checked = true;
  $('#productModalTitle').textContent = 'Add Product';
  keptImages = []; drawThumbs();
  openModal('productModal');
});

$('#productForm').addEventListener('submit', async e => {
  e.preventDefault();
  const id = $('#editProductId').value;
  const isEdit = !!id;
  const button = e.submitter; 
  const list = v => v.split(',').map(s=>s.trim()).filter(Boolean);
  const price = Number($('#pPrice').value), sale = $('#pSalePrice').value ? Number($('#pSalePrice').value) : null;
  if (!(price > 0) || (sale != null && !(sale > 0 && sale < price))) return toast('সেল প্রাইস অবশ্যই দামের চেয়ে কম হতে হবে', 'error');
  if (!list($('#pColors').value).length || !list($('#pSizes').value).length) return toast('অন্তত একটি রং ও সাইজ দিন', 'error');
  const files = [...$('#pImageFile').files];
  if (!keptImages.length && !files.length) return toast('অন্তত একটি ছবি দিন', 'error');
  button.disabled = true;
  try {
    const images = [...keptImages];
    for (const f of files) images.push(await uploadImage(f, 'product-images'));
    const old = products.find(x => String(x.id) === id);
    const shown = [...$$('#pCategories input')].map(c => c.value);
    $('#pCategories input[value="kids"]').checked = $('#pGender').value === 'kids';
    const payload = {
      title: $('#pTitle').value.trim(), price, sale_price: sale,
      sku: $('#pSku').value.trim(),
      gender: $('#pGender').value, stitching: $('#pStitching').value,
      fabric: $('#pFabric').value.trim(),
      work: $('#pWork').value.trim(),
      categories: [...[...$$('#pCategories input:checked')].map(c => c.value), ...(old?.categories || []).filter(c => !shown.includes(c))],
      colors: list($('#pColors').value),
      sizes: list($('#pSizes').value),
      images,
      details: $('#pDesc').value.trim(),
      in_stock: $('#pInStock').checked
    };
    let res = isEdit ? await sb.from('products').update(payload).eq('id', id)
      : await sb.from('products').insert([payload]).select();
    if (res.error) throw res.error;
    await savePrivate(isEdit ? id : res.data[0].id);
    closeModal('productModal');
    await loadProducts();
    await removeFiles(old?.images || []);
    toast(isEdit ? 'প্রোডাক্ট আপডেট হয়েছে!' : 'নতুন প্রোডাক্ট যোগ হয়েছে!');
  } catch (err) { toast('ব্যর্থ: ' + err.message, 'error'); }
  finally { button.disabled = false; }
});

window.editProduct = function(id){
  const p = products.find(x => String(x.id) === String(id));
  if (!p) return;
  $('#editProductId').value = p.id;
  $('#pTitle').value = p.title || '';
  $('#pPrice').value = p.price || '';
  $('#pSalePrice').value = p.sale_price ?? '';
  $('#pFabric').value = p.fabric || '';
  $('#pWork').value = p.work || '';
  $('#pSku').value = p.sku || '';
  $('#pGender').value = p.gender || 'women';
  $('#pStitching').value = p.stitching || 'unstitched';
  $('#pColors').value = (p.colors||[]).join(', ');
  $('#pSizes').value = (p.sizes||[]).join(', ');
  $('#pImageFile').value = '';
  keptImages = [...(p.images || [])]; drawThumbs();
  $('#pDesc').value = p.details || '';
  $('#pInStock').checked = p.in_stock !== false;
  $$('#pCategories input').forEach(cb => cb.checked = (p.categories||[]).includes(cb.value));
  $('#productModalTitle').textContent = 'Edit Product';
  openModal('productModal');
};

window.deleteProduct = async function(id){
  if (!sure(String(id))) return;
  const old = products.find(x => String(x.id) === String(id));
  const { error } = await sb.from('products').delete().eq('id', id);
  if (error) { toast('ব্যর্থ: ' + error.message, 'error'); return; }
  await loadProducts();
  await removeFiles(old?.images || []);
  toast('প্রোডাক্ট ডিলিট হয়েছে!');
};

// ---------- 🏷️ 4×4 ইঞ্চি স্লিপ ----------
window.printProduct = function(id){
  const p = products.find(x => String(x.id) === String(id));
  if (!p) return;

  const img = (p.images && p.images[0]) || '';
  const price = p.sale_price ?? p.price;
  const prodCode = '#PROD-' + String(p.id || '').slice(0, 6).toUpperCase();
  const dateStr = new Date(p.created_at).toLocaleDateString('bn-BD');

  const html = `
    <div class="slip-4x4">
      <div class="s4-header">
        <div class="s4-brand">SIMORINA FASHION</div>
        <div class="s4-phone">${esc(cfg.phone)}</div>
      </div>
      <div class="s4-body">
        ${img?`<div class="s4-img"><img src="${esc(img)}"></div>`:''}
        <div class="s4-info">
          <div class="s4-title">${esc(p.title)}</div>
          <div class="s4-price">৳${fmt(price)}</div>
          <div class="s4-rows">
            <div><b>Gender:</b> ${esc(genderOf(p))}</div>
            <div><b>Stitching:</b> ${esc(typeOf(p))}</div>
            ${p.sku?`<div><b>SKU:</b> ${esc(p.sku)}</div>`:''}
            ${(p.sizes||[]).length?`<div><b>Size:</b> ${esc((p.sizes||[]).join(', '))}</div>`:''}
            ${(p.colors||[]).length?`<div><b>Color:</b> ${esc((p.colors||[]).join(', '))}</div>`:''}
            ${p.fabric?`<div><b>Fabric:</b> ${esc(p.fabric)}</div>`:''}
          </div>
        </div>
      </div>
      <div class="s4-footer">
        <span>${prodCode}</span>
        <span>${dateStr}</span>
      </div>
    </div>`;

  doPrint(html, '4in 4in', '0');
};

// ---------- 📄 Print All (A4) ----------
$('#btnPrintAll').addEventListener('click', () => {
  $('#printAllForm').reset();
  openModal('printAllModal');
});

window.setDateRange = function(type){
  const today = new Date();
  const pad = n => String(n).padStart(2, '0');
  const fmtD = d => `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;

  if (type === 'today') {
    $('#paFrom').value = fmtD(today);
    $('#paTo').value = fmtD(today);
  } else if (type === 'week') {
    const start = new Date(today);
    start.setDate(today.getDate() - today.getDay());
    $('#paFrom').value = fmtD(start);
    $('#paTo').value = fmtD(today);
  } else if (type === 'month') {
    const start = new Date(today.getFullYear(), today.getMonth(), 1);
    $('#paFrom').value = fmtD(start);
    $('#paTo').value = fmtD(today);
  } else {
    $('#paFrom').value = '';
    $('#paTo').value = '';
  }
};

$('#printAllForm').addEventListener('submit', e => {
  e.preventDefault();
  const from = $('#paFrom').value;
  const to = $('#paTo').value;

  let list = [...products];
  if (from) {
    const fromDate = new Date(from);
    fromDate.setHours(0, 0, 0, 0);
    list = list.filter(p => new Date(p.created_at) >= fromDate);
  }
  if (to) {
    const toDate = new Date(to);
    toDate.setHours(23, 59, 59, 999);
    list = list.filter(p => new Date(p.created_at) <= toDate);
  }

  if (!list.length) {
    toast('এই তারিখে কোনো প্রোডাক্ট নেই!', 'error');
    return;
  }

  const groups = {};
  list.forEach(p => {
    const d = new Date(p.created_at);
    const key = d.toLocaleDateString('bn-BD');
    if (!groups[key]) groups[key] = [];
    groups[key].push(p);
  });

  const dateRangeText = (from || to)
    ? `${from ? new Date(from).toLocaleDateString('bn-BD') : 'শুরু'} — ${to ? new Date(to).toLocaleDateString('bn-BD') : 'এখন'}`
    : 'সব ডেটা';

  let rowsHtml = '';
  let idx = 0;
  Object.entries(groups).forEach(([dateKey, items]) => {
    rowsHtml += `<tr class="print-group-header"><td colspan="8">📅 ${dateKey} — ${items.length} টি প্রোডাক্ট</td></tr>`;
    items.forEach(p => {
      idx++;
      const img = (p.images && p.images[0]) || '';
      rowsHtml += `<tr>
        <td style="text-align:center;font-weight:600">${idx}</td>
        <td>${img?`<img src="${esc(img)}" class="a4-thumb">`:''}</td>
        <td><strong>${esc(p.title)}</strong></td>
        <td>${esc(genderOf(p))}</td>
        <td>${esc(typeOf(p))}</td>
        <td>${esc(p.sku||'')}</td>
        <td style="text-align:right;font-weight:700;color:#b96b77">৳${fmt(p.sale_price ?? p.price)}</td>
        <td style="text-align:center;font-size:11pt;font-weight:700;color:${p.in_stock?'#2b7a4b':'#b03a45'}">${p.in_stock?'✓':'✗'}</td>
      </tr>`;
    });
  });

  const html = `
    <div class="a4-report">
      <div class="a4-header">
        <h1>SIMORINA FASHION</h1>
        <div class="a4-sub">সব প্রোডাক্ট রিপোর্ট</div>
        <div class="a4-meta">তারিখ সীমা: ${dateRangeText} • মোট: ${list.length} টি • প্রিন্ট: ${new Date().toLocaleString('bn-BD')}</div>
      </div>
      <table class="a4-table">
        <thead>
          <tr>
            <th style="width:30px;text-align:center">#</th>
            <th style="width:40px">ছবি</th>
            <th>নাম</th>
            <th style="width:70px">জেন্ডার</th>
            <th style="width:85px">স্টিচিং</th>
            <th style="width:85px">SKU</th>
            <th style="width:80px;text-align:right">দাম</th>
            <th style="width:40px;text-align:center">স্টক</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>
      <div class="a4-footer">SIMORINA FASHION • ${esc(cfg.phone)} • ধন্যবাদ!</div>
    </div>`;

  closeModal('printAllModal');
  doPrint(html, 'A4 portrait', '10mm');
});

// ---------- এক্সপোর্ট ----------
function downloadBlob(content, filename, type){
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}
const HEADS = ['নাম','দাম','সেল','SKU','জেন্ডার','স্টিচিং','ফেব্রিক','কাজ','ক্যাটাগরি','কালার','সাইজ','স্টক'];
const exportRows = () => products.map(p => [p.title, p.price, p.sale_price??'', p.sku||'', genderOf(p), typeOf(p), p.fabric||'', p.work||'',
  (p.categories||[]).join('; '), (p.colors||[]).join('; '), (p.sizes||[]).join('; '), p.in_stock?'আছে':'নেই']);
/* = + - @ দিয়ে শুরু লেখা Excel-এ ফর্মুলা হিসেবে না চলে */
const csvCell = c => { const s = String(c); return `"${(/^[=+\-@]/.test(s) ? "'" + s : s).replace(/"/g,'""')}"`; };
$('#btnExportCSV').addEventListener('click', () => {
  downloadBlob('\uFEFF' + [HEADS, ...exportRows()].map(r => r.map(csvCell).join(',')).join('\n'), 'simorina-products.csv', 'text/csv;charset=utf-8');
  toast('CSV এক্সপোর্ট হয়েছে!', 'info');
});
$('#btnExportExcel').addEventListener('click', () => {
  if (!window.XLSX) return toast('Excel লাইব্রেরি লোড হয়নি', 'error');
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([HEADS, ...exportRows()]), 'Products');
  XLSX.writeFile(wb, 'simorina-products.xlsx');
  toast('Excel এক্সপোর্ট হয়েছে!', 'info');
});
$('#btnExportJSON').addEventListener('click', () => {
  downloadBlob(JSON.stringify(products, null, 2), 'simorina-products.json', 'application/json');
  toast('JSON এক্সপোর্ট হয়েছে!', 'info');
});

// ---------- সব ডেটার প্রিন্ট ও এক্সপোর্ট (CSV, Excel, JSON, PDF, XML, NDJSON) ----------
const when = d => d ? new Date(d).toLocaleString('en-GB', { timeZone:'Asia/Dhaka' }) : '';
const DATASETS = {
  products: () => ({ title:'প্রোডাক্ট রিপোর্ট', one:'product', heads:HEADS, rows:exportRows(), records:products }),
  orders: () => {
    const list = filteredOrders;
    return { title:'অর্ডার রিপোর্ট', one:'order', records:list, partial:list.length < orders.length,
      heads:['কোড','তারিখ','কাস্টমার','ফোন','ঠিকানা','আইটেম','মোট','স্ট্যাটাস','কুরিয়ার','রিটার্ন'],
      rows:list.map(o => [orderCode(o), when(o.created_at), o.customer_name||'', o.phone||'', o.address||'',
        (Array.isArray(o.items) ? o.items : []).map(i => `${i.title||i.name||''} (${[i.size, i.color].filter(Boolean).join(', ')}) x${i.qty||i.quantity||1}`).join('; '),
        Number(o.total||0), o.status||'', o.courier||'', returnOf(o.id) ? 'হ্যাঁ' : '']) };
  },
  customers: () => {
    const q = $('#custSearch').value.trim().toLowerCase(), all = customers();
    const records = all.filter(c => !q || `${c.name} ${c.phone}`.toLowerCase().includes(q)).map(c => {
      const last = c.list.reduce((a, o) => new Date(o.created_at) > new Date(a.created_at) ? o : a);
      return { name:c.name||'', phone:c.phone||'', address:last.address||'', orders:c.list.length, total:c.total, cancelled_or_returned:c.bad, last_order:last.created_at };
    });
    return { title:'কাস্টমার রিপোর্ট', one:'customer', records, partial:records.length < all.length,
      heads:['নাম','ফোন','ঠিকানা','অর্ডার','মোট কেনা','বাতিল/রিটার্ন','শেষ অর্ডার'],
      rows:records.map(c => [c.name, c.phone, c.address, c.orders, c.total, c.cancelled_or_returned, when(c.last_order)]) };
  },
  users: () => {
    const records = filteredUsers();
    return { title:'ইউজার রিপোর্ট', one:'user', records, partial:records.length < userList.length,
      heads:['নাম','ইমেইল/ফোন','ধরন','তৈরির তারিখ'], rows:records.map(u => [u.name, u.contact, u.type, u.date]) };
  },
  logs: () => ({ title:'অ্যাক্টিভিটি লগ (সর্বশেষ ২০০০)', one:'log', records:logs,
    heads:['সময়','কে','কাজ','কোথায়','কোনটি'],
    rows:logs.map(l => [when(l.created_at), l.actor||'', l.action||'', l.table_name||'', l.item||'']) })
};
const xmlText = s => String(s).replace(/[^\t\n\r\x20-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu, '')
  .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
function xmlNode(tag, v){
  if (!/^(?!xml)[A-Za-z_][\w.-]*$/i.test(tag)) tag = 'field';
  if (v === null || v === undefined) return `<${tag}/>`;
  if (Array.isArray(v)) return `<${tag}>${v.map(x => xmlNode('item', x)).join('')}</${tag}>`;
  if (typeof v === 'object') return `<${tag}>${Object.entries(v).map(([k, x]) => xmlNode(k, x)).join('')}</${tag}>`;
  return `<${tag}>${xmlText(v)}</${tag}>`;
}
const toCSV = (heads, rows) => '\uFEFF' + [heads, ...rows].map(r => r.map(csvCell).join(',')).join('\n');
function printReport(d){
  const html = `<div class="a4-report">
    <div class="a4-header"><h1>SIMORINA FASHION</h1><div class="a4-sub">${esc(d.title)}</div>
      <div class="a4-meta">মোট: ${d.rows.length} টি${d.partial ? ' (ফিল্টার করা)' : ''} • প্রিন্ট: ${new Date().toLocaleString('bn-BD')}</div></div>
    <table class="a4-table"><thead><tr><th>#</th>${d.heads.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead>
      <tbody>${d.rows.map((r, i) => `<tr><td>${i+1}</td>${r.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>
    <div class="a4-footer">SIMORINA FASHION • ${esc(cfg.phone)}</div></div>`;
  doPrint(html, d.heads.length > 6 ? 'A4 landscape' : 'A4 portrait', '10mm');
}
async function exportData(kind, format){
  if (kind === 'logs') await loadLogs();
  const d = DATASETS[kind]();
  if (!d.rows.length) return toast('এক্সপোর্ট করার মতো কিছু নেই', 'error');
  const file = `simorina-${kind}`;
  if (format === 'print' || format === 'pdf') {
    if (format === 'pdf') toast('প্রিন্ট স্ক্রিনে "Save as PDF" বেছে নিন', 'info');
    return printReport(d);
  }
  if (format === 'csv') downloadBlob(toCSV(d.heads, d.rows), file + '.csv', 'text/csv;charset=utf-8');
  else if (format === 'excel') {
    if (!window.XLSX) return toast('Excel লাইব্রেরি লোড হয়নি', 'error');
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([d.heads, ...d.rows]), kind);
    XLSX.writeFile(wb, file + '.xlsx');
  }
  else if (format === 'json') downloadBlob(JSON.stringify(d.records, null, 2), file + '.json', 'application/json');
  else if (format === 'ndjson') downloadBlob(d.records.map(r => JSON.stringify(r)).join('\n') + '\n', file + '.ndjson', 'application/x-ndjson');
  else if (format === 'xml') downloadBlob(`<?xml version="1.0" encoding="UTF-8"?>\n<${kind}>\n${d.records.map(r => xmlNode(d.one, r)).join('\n')}\n</${kind}>\n`, file + '.xml', 'application/xml');
  toast(format.toUpperCase() + ' এক্সপোর্ট হয়েছে!', 'info');
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-export]');
  if (b) exportData(...b.dataset.export.split(':'));
});

// ================== অর্ডার ==================
function renderOrders(){
  const q = ($('#orderSearch').value||'').trim().toLowerCase();
  filteredOrders = orders.filter(o => {
    const day = new Date(o.created_at).toLocaleDateString('en-CA');
    if ($('#fFrom').value && day < $('#fFrom').value) return false;
    if ($('#fTo').value && day > $('#fTo').value) return false;
    if ($('#fCourier').value && o.courier !== $('#fCourier').value) return false;
    if ($('#fReturned').checked && !returnOf(o.id)) return false;
    if (orderFilter !== 'all' && o.status !== orderFilter) return false;
    if (!q) return true;
    return [o.customer_name, o.phone, orderCode(o)].join(' ').toLowerCase().includes(q);
  });

  const total = filteredOrders.length;
  const totalPages = Math.max(1, Math.ceil(total / ROWS_PER_PAGE));
  if (orderPage > totalPages) orderPage = totalPages;
  if (orderPage < 1) orderPage = 1;

  const start = (orderPage - 1) * ROWS_PER_PAGE;
  const pageItems = filteredOrders.slice(start, start + ROWS_PER_PAGE);

  const tbody = $('#ordersBody');
  if (!pageItems.length) {
    tbody.innerHTML = '<tr><td colspan="8" style="text-align:center;color:#8a7a7e;padding:26px">কোনো অর্ডার নেই</td></tr>';
  } else {
    tbody.innerHTML = pageItems.map(o => {
      const itemCount = Array.isArray(o.items) ? o.items.length : 0;
      return `<tr>
        <td><strong style="color:var(--brand-dark);letter-spacing:.5px">${esc(orderCode(o))}</strong></td>
        <td><strong style="color:var(--ink)">${esc(o.customer_name)}</strong>${returnOf(o.id)?' <span class="badge badge-red">রিটার্ন</span>':''}</td>
        <td>${esc(o.phone)}</td>
        <td>${itemCount} টি</td>
        <td style="color:var(--brand-dark);font-weight:700">৳${fmt(o.total)}</td>
        <td>
          <select class="status-select" onchange="updateOrderStatus('${o.id}', this.value)">
            ${['pending','confirmed','shipped','delivered','cancelled'].map(s =>
              `<option value="${s}" ${o.status===s?'selected':''}>${s}</option>`
            ).join('')}
          </select>
        </td>
        <td>${new Date(o.created_at).toLocaleDateString('bn-BD')}</td>
        <td>
          <div style="display:flex;gap:5px;flex-wrap:wrap">
            <button class="btn btn-sm btn-success" onclick="printCourierSlip('${o.id}')" title="কুরিয়ার স্লিপ">🖨️</button>
            <button class="btn btn-sm btn-outline" onclick="whatsappOrder('${o.id}')" title="WhatsApp কনফার্মেশন">💬</button>
            <a class="btn btn-sm btn-outline" href="tel:${esc(o.phone)}" title="কল করুন">📞</a>
            <button class="btn btn-sm btn-outline" onclick="openReturn('${o.id}')" title="রিটার্ন / রিফান্ড">↩️</button>
            <button class="btn btn-sm btn-warning" onclick="editOrder('${o.id}')" title="এডিট">✏️</button>
            <button class="btn btn-sm btn-danger" onclick="deleteOrder('${o.id}')" title="ডিলিট">🗑️</button>
          </div>
        </td>
      </tr>`;
    }).join('');
  }

  renderPagination('ordersPagination', orderPage, total, ROWS_PER_PAGE);
}

$('#orderSearch').addEventListener('input', () => {
  orderPage = 1;
  renderOrders();
});

$('#btnAddOrder').addEventListener('click', () => {
  $('#orderForm').reset();
  $('#editOrderId').value = '';
  $('#oCode').value = nextCode();
  $('#oDelivery').value = cfg.in;
  $('#orderModalTitle').textContent = 'ম্যানুয়াল অর্ডার';
  openModal('orderModal');
});

$('#orderForm').addEventListener('submit', async e => {
  e.preventDefault();
  const id = $('#editOrderId').value;
  const isEdit = !!id;
  let items = [];
  try { items = JSON.parse($('#oItems').value || '[]'); } catch { items = []; }
  if (!items.length) return toast('অন্তত একটি আইটেম দিন', 'error');
  const phone = bnNum($('#oPhone').value).replace(/[\s-]/g,'').replace(/^\+?88/,'');
  if (!/^01[3-9]\d{8}$/.test(phone)) return toast('সঠিক ১১ সংখ্যার ফোন নম্বর দিন', 'error');
  const code = $('#oCode').value.trim().toUpperCase() || nextCode();
  if (!/^#ORD-[A-Z0-9]{4}$/.test(code)) return toast('অর্ডার কোড #ORD-0001 এর মতো হতে হবে', 'error');
  const payload = {
    customer_name: $('#oName').value.trim(), phone,
    address: $('#oAddress').value.trim(), order_code: code,
    delivery_area: $('#oArea').value, items,
    subtotal: Number($('#oSubtotal').value || 0),
    discount: Number($('#oDiscount').value || 0),
    delivery_charge: Number($('#oDelivery').value || 0),
    total: Number($('#oTotal').value || 0),
    status: cap($('#oStatus').value)
  };
  try {
    let res = isEdit ? await sb.from('orders').update(payload).eq('id', id)
      : await sb.from('orders').insert([{ ...payload, manual:true }]).select();
    if (res.error) throw res.error;
    const meta = await sb.from('order_meta').upsert({ order_id: isEdit ? id : res.data[0].id, courier: $('#oCourier').value, notes: $('#oNotes').value.trim() });
    if (meta.error) throw meta.error;
    closeModal('orderModal');
    await Promise.all([loadOrders(), loadProducts(), loadExtra()]);
    seen = new Set(orders.map(o => String(o.id)));
    toast('অর্ডার সংরক্ষিত হয়েছে!');
  } catch (err) { toast('ব্যর্থ: '+err.message, 'error'); }
});

window.editOrder = function(id){
  const o = orders.find(x => String(x.id) === String(id));
  if (!o) return;
  $('#editOrderId').value = o.id;
  $('#oName').value = o.customer_name || '';
  $('#oPhone').value = o.phone || '';
  $('#oAddress').value = o.address || '';
  $('#oCode').value = o.order_code || orderCode(o);
  $('#oCourier').value = o.courier || '';
  $('#oItems').value = JSON.stringify(o.items || [], null, 2);
  $('#oSubtotal').value = o.subtotal || 0;
  $('#oDiscount').value = o.discount || 0;
  $('#oArea').value = o.delivery_area || 'inside';
  $('#oDelivery').value = o.delivery || 0;
  $('#oTotal').value = o.total || 0;
  $('#oStatus').value = o.status || 'pending';
  $('#oNotes').value = o.notes || '';
  $('#orderModalTitle').textContent = 'অর্ডার এডিট';
  openModal('orderModal');
};

window.updateOrderStatus = async function(id, status){
  const { error } = await sb.from('orders').update({ status: cap(status) }).eq('id', id);
  if (error) { toast('ব্যর্থ: '+error.message, 'error'); return; }
  await Promise.all([loadOrders(), loadProducts(), loadExtra()]);
  toast('স্ট্যাটাস আপডেট হয়েছে!');
};

window.deleteOrder = async function(id){
  if (!sure(String(id))) return;
  const { error } = await sb.from('orders').delete().eq('id', id);
  if (error) { toast('ব্যর্থ: '+error.message, 'error'); return; }
  await Promise.all([loadOrders(), loadProducts(), loadExtra()]);
  toast('অর্ডার ডিলিট হয়েছে!');
};

// ---------- 🚚 কুরিয়ার স্লিপ (4×4) ----------
function courierSlip(o){

  const items = Array.isArray(o.items) ? o.items : [];
  const itemsHtml = items.map(it => {
    const title = it.title || it.name || '—';
    const variant = [it.size, it.color, it.sku].filter(Boolean).join(', ');
    const qty = it.qty || it.quantity || 1;
    return `<div style="display:flex;justify-content:space-between;gap:6px;padding:1.5px 0;font-size:8pt;line-height:1.3">
      <span style="font-weight:600;flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(title)}${variant?' — '+esc(variant):''}</span>
      <span style="color:#555;white-space:nowrap">× ${esc(qty)}</span>
    </div>`;
  }).join('') || '<div style="font-size:8pt;color:#777">—</div>';

  const cod = Number(o.total || 0);
  const delivery = Number(o.delivery || 0);
  const subtotal = Number(o.subtotal || (cod - delivery));
  const statusMap = {pending:'অপেক্ষমাণ', confirmed:'কনফার্মড', shipped:'পাঠানো হয়েছে',
    delivered:'প্রাপ্ত', cancelled:'বাতিল'};
  const statusBn = statusMap[o.status] || o.status;
  const dateStr = new Date(o.created_at).toLocaleDateString('bn-BD');

  return `
    <div class="slip-4x4">
      <div class="s4-header">
        <div class="s4-brand">SIMORINA FASHION</div>
        <div class="s4-phone">${esc(cfg.phone)}</div>
      </div>
      <div style="display:flex;justify-content:space-between;padding:2mm 0;font-size:8pt;font-weight:700;border-bottom:1px solid #ddd">
        <span>${esc(orderCode(o))}</span>
        <span>${dateStr} • ${esc(statusBn)}</span>
      </div>
      <div style="padding:2mm 0;border-bottom:1px solid #ddd">
        <div style="font-size:9pt;font-weight:700">${esc(o.customer_name)}</div>
        <div style="font-size:8pt;font-weight:600">${esc(o.phone)}</div>
        ${o.address?`<div style="font-size:7pt;color:#444;line-height:1.3;margin-top:1px">${esc(o.address)}</div>`:''}
      </div>
      <div style="flex:1;padding:2mm 0;overflow:hidden;min-height:0">${itemsHtml}</div>
      <div style="border-top:1.5px solid #222;padding-top:1.5mm">
        <div style="display:flex;justify-content:space-between;font-size:7.5pt">
          <span>Subtotal</span><strong>৳${fmt(subtotal)}</strong>
        </div>
        <div style="display:flex;justify-content:space-between;font-size:7.5pt">
          <span>Delivery</span><strong>৳${fmt(delivery)}</strong>
        </div>
        ${o.discount?`<div style="display:flex;justify-content:space-between;font-size:7.5pt"><span>Discount</span><strong>−৳${fmt(o.discount)}</strong></div>`:''}
        <div style="display:flex;justify-content:space-between;font-size:11pt;font-weight:800;border-top:1px solid #999;padding-top:1mm;margin-top:1mm">
          <span>COD</span><strong>৳${fmt(cod)}</strong>
        </div>
      </div>
    </div>`;
}
window.printCourierSlip = function(id){
  const o = orders.find(x => String(x.id) === String(id));
  if (o) doPrint(courierSlip(o), '4in 4in', '0');
};
/* ফিল্টারে যে অর্ডারগুলো আছে (বাতিল বাদে), প্রতিটি আলাদা ৪×৪ পাতায় */
$('#btnSlipsAll').addEventListener('click', () => {
  const list = filteredOrders.filter(o => o.status !== 'cancelled');
  if (!list.length) return toast('প্রিন্ট করার মতো অর্ডার নেই', 'error');
  doPrint(list.map(courierSlip).join(''), '4in 4in', '0');
});

// ================== ব্যানার ==================
function renderBanners(){
  const tbody = $('#bannersBody');
  if (!banners.length) {
    tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;color:#8a7a7e;padding:26px">কোনো ব্যানার নেই</td></tr>';
    return;
  }
  tbody.innerHTML = banners.map(b => `
    <tr>
      <td>${b.image_url?`<img src="${esc(b.image_url)}" class="product-thumb" style="width:90px;height:50px">`:''}</td>
      <td><strong style="color:var(--ink)">${esc(b.title||'—')}</strong></td>
      <td>${esc(b.subtitle||'—')}</td>
      <td>${b.position||0}</td>
      <td>${b.active?'<span class="badge badge-green">সক্রিয়</span>':'<span class="badge badge-gray">নিষ্ক্রিয়</span>'}</td>
      <td>
        <div style="display:flex;gap:5px">
          <button class="btn btn-sm btn-warning" onclick="editBanner('${b.id}')">✏️</button>
          <button class="btn btn-sm btn-danger" onclick="deleteBanner('${b.id}')">🗑️</button>
        </div>
      </td>
    </tr>`).join('');
}
$('#btnAddBanner').addEventListener('click', () => {
  $('#bannerForm').reset(); $('#editBannerId').value = '';
  $('#bCta').value = 'Shop Now';
  $('#bPosition').value = banners.length ? Math.min(...banners.map(b => b.position)) - 1 : 0;
  $('#bPreview').style.display = 'none';
  $('#bannerModalTitle').textContent = 'নতুন ব্যানার';
  openModal('bannerModal');
});
$('#bImageUrl').addEventListener('input', e => {
  const v = e.target.value.trim(); const prev = $('#bPreview');
  if (v) { prev.src = v; prev.style.display = 'block'; } else prev.style.display = 'none';
});
$('#bannerForm').addEventListener('submit', async e => {
  e.preventDefault();
  const id = $('#editBannerId').value; const isEdit = !!id;
  const button = e.submitter; button.disabled = true;
  try {
    const old = banners.find(x => String(x.id) === id);
    const img = await resolveImage($('#bImageUrl').value, $('#bImageFile'), 'hero-banners');
    if (!img || !/^(\/media\/|https:\/\/|assets\/)/.test(img)) throw new Error('ছবি আপলোড করুন বা https:// লিংক দিন');
    const payload = {
      headline: $('#bTitle').value.trim(), subheadline: $('#bSubtitle').value.trim(),
      image_url: img, cta_label: $('#bCta').value.trim() || 'Shop Now', cta_link: $('#bLink').value.trim() || '#products',
      sort_order: Math.trunc(Number($('#bPosition').value || 0)), is_active: $('#bActive').checked
    };
    let res = isEdit ? await sb.from('hero_banners').update(payload).eq('id', id)
      : await sb.from('hero_banners').insert([payload]);
    if (res.error) throw res.error;
    closeModal('bannerModal'); await loadBanners(); await removeFiles([old?.image_url]); toast('সফল!');
  } catch (err) { toast('ব্যর্থ: '+err.message, 'error'); }
  finally { button.disabled = false; }
});
window.editBanner = function(id){
  const b = banners.find(x => String(x.id) === String(id)); if (!b) return;
  $('#editBannerId').value = b.id; $('#bTitle').value = b.title || '';
  $('#bSubtitle').value = b.subtitle || ''; $('#bImageUrl').value = b.image_url || '';
  $('#bLink').value = b.link || ''; $('#bPosition').value = b.position || 0;
  $('#bImageFile').value = ''; $('#bCta').value = b.cta_label || 'Shop Now';
  $('#bActive').checked = b.active !== false;
  if (b.image_url) { $('#bPreview').src = b.image_url; $('#bPreview').style.display = 'block'; }
  $('#bannerModalTitle').textContent = 'ব্যানার এডিট';
  openModal('bannerModal');
};
window.deleteBanner = async function(id){
  if (!sure(String(id))) return;
  const old = banners.find(x => String(x.id) === String(id));
  const { error } = await sb.from('hero_banners').delete().eq('id', id);
  if (error) { toast('ব্যর্থ: '+error.message, 'error'); return; }
  await loadBanners(); await removeFiles([old?.image_url]); toast('ডিলিট হয়েছে!');
};

// ================== কুপন ==================
function renderCoupons(){
  const tbody = $('#couponsBody');
  if (!coupons.length) {
    tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;color:#8a7a7e;padding:26px">কোনো কুপন নেই</td></tr>';
    return;
  }
  tbody.innerHTML = coupons.map(c => {
    const disc = c.discount_type === 'percent' ? `${c.discount_value}%` : `৳${fmt(c.discount_value)}`;
    const usage = c.max_uses ? `${c.used_count||0}/${c.max_uses}` : `${c.used_count||0}/∞`;
    const expiry = c.expiry_date ? new Date(c.expiry_date).toLocaleDateString('bn-BD') : '—';
    return `<tr>
      <td><strong style="color:var(--brand-dark);letter-spacing:.5px">${esc(c.code)}</strong></td>
      <td>${disc}</td>
      <td>৳${fmt(c.min_order)}</td>
      <td>${usage}</td>
      <td>${expiry}</td>
      <td>${c.active?'<span class="badge badge-green">সক্রিয়</span>':'<span class="badge badge-gray">নিষ্ক্রিয়</span>'}</td>
      <td>
        <div style="display:flex;gap:5px">
          <button class="btn btn-sm btn-warning" onclick="editCoupon('${c.id}')">✏️</button>
          <button class="btn btn-sm btn-danger" onclick="deleteCoupon('${c.id}')">🗑️</button>
        </div>
      </td>
    </tr>`;
  }).join('');
}
$('#btnAddCoupon').addEventListener('click', () => {
  $('#couponForm').reset(); $('#editCouponId').value = '';
  $('#cActive').checked = true;
  $('#couponModalTitle').textContent = 'নতুন কুপন';
  openModal('couponModal');
});
$('#couponForm').addEventListener('submit', async e => {
  e.preventDefault();
  const id = $('#editCouponId').value; const isEdit = !!id;
  const payload = {
    code: $('#cCode').value.trim().toUpperCase(),
    discount_type: $('#cType').value, discount_value: Number($('#cValue').value),
    min_order: Number($('#cMinOrder').value || 0),
    max_uses: Number($('#cMaxUses').value) > 0 ? Math.trunc(Number($('#cMaxUses').value)) : null,
    expiry_date: $('#cExpiry').value || null, active: $('#cActive').checked
  };
  try {
    let res = isEdit ? await sb.from('coupons').update(payload).eq('id', id)
      : await sb.from('coupons').insert([payload]);
    if (res.error) throw res.error;
    closeModal('couponModal'); await loadCoupons(); toast('সফল!');
  } catch (err) { toast('ব্যর্থ: '+err.message, 'error'); }
});
window.editCoupon = function(id){
  const c = coupons.find(x => String(x.id) === String(id)); if (!c) return;
  $('#editCouponId').value = c.id; $('#cCode').value = c.code || '';
  $('#cType').value = c.discount_type || 'percent'; $('#cValue').value = c.discount_value || 0;
  $('#cMinOrder').value = c.min_order || 0; $('#cMaxUses').value = c.max_uses ?? '';
  $('#cExpiry').value = c.expiry_date || ''; $('#cActive').checked = c.active !== false;
  $('#couponModalTitle').textContent = 'কুপন এডিট';
  openModal('couponModal');
};
window.deleteCoupon = async function(id){
  if (!sure(String(id))) return;
  const { error } = await sb.from('coupons').delete().eq('id', id);
  if (error) { toast('ব্যর্থ: '+error.message, 'error'); return; }
  await loadCoupons(); toast('ডিলিট হয়েছে!');
};

// ================== ব্লগ ==================
function renderBlogs(){
  const tbody = $('#blogsBody');
  if (!blogs.length) {
    tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;color:#8a7a7e;padding:26px">কোনো পোস্ট নেই</td></tr>';
    return;
  }
  tbody.innerHTML = blogs.map(b => `
    <tr>
      <td>${b.image_url?`<img src="${esc(b.image_url)}" class="product-thumb">`:''}</td>
      <td><strong style="color:var(--ink)">${esc(b.title)}</strong></td>
      <td>${b.published?'<span class="badge badge-green">পাবলিশড</span>':'<span class="badge badge-gray">ড্রাফট</span>'}</td>
      <td>${new Date(b.created_at).toLocaleDateString('bn-BD')}</td>
      <td>
        <div style="display:flex;gap:5px">
          <button class="btn btn-sm btn-warning" onclick="editBlog('${b.id}')">✏️</button>
          <button class="btn btn-sm btn-danger" onclick="deleteBlog('${b.id}')">🗑️</button>
        </div>
      </td>
    </tr>`).join('');
}
$('#btnAddBlog').addEventListener('click', () => {
  $('#blogForm').reset(); $('#editBlogId').value = '';
  $('#blogModalTitle').textContent = 'নতুন পোস্ট';
  openModal('blogModal');
});
$('#blogForm').addEventListener('submit', async e => {
  e.preventDefault();
  const id = $('#editBlogId').value; const isEdit = !!id;
  const button = e.submitter; button.disabled = true;
  try {
    const old = blogs.find(x => String(x.id) === id);
    const img = await resolveImage($('#blImageUrl').value, $('#blImageFile'), 'hero-banners');
    const payload = { title: $('#blTitle').value.trim(), body: $('#blContent').value.trim(), image_url: img || '', is_published: $('#blPublished').checked };
    let res = isEdit ? await sb.from('blog_posts').update(payload).eq('id', id)
      : await sb.from('blog_posts').insert([payload]);
    if (res.error) throw res.error;
    closeModal('blogModal'); await loadBlogs(); await removeFiles([old?.image_url]); toast('সফল!');
  } catch (err) { toast('ব্যর্থ: '+err.message, 'error'); }
  finally { button.disabled = false; }
});
window.editBlog = function(id){
  const b = blogs.find(x => String(x.id) === String(id)); if (!b) return;
  $('#editBlogId').value = b.id; $('#blTitle').value = b.title || '';
  $('#blContent').value = b.content || ''; $('#blImageUrl').value = b.image_url || '';
  $('#blImageFile').value = '';
  $('#blPublished').checked = !!b.published;
  $('#blogModalTitle').textContent = 'পোস্ট এডিট';
  openModal('blogModal');
};
window.deleteBlog = async function(id){
  if (!sure(String(id))) return;
  const old = blogs.find(x => String(x.id) === String(id));
  const { error } = await sb.from('blog_posts').delete().eq('id', id);
  if (error) { toast('ব্যর্থ: '+error.message, 'error'); return; }
  await loadBlogs(); await removeFiles([old?.image_url]); toast('ডিলিট হয়েছে!');
};

// ================== ✨ নতুন সুবিধা ==================
const store = (k,v) => { try { localStorage.setItem(k,v); } catch {} };
function setDark(on){ document.documentElement.classList.toggle('dark', on); $('#btnDark').textContent = on?'☀️':'🌙'; }
try { setDark(localStorage.getItem('simorina-dark') === '1'); } catch {}
$('#btnDark').onclick = () => { const on = !document.documentElement.classList.contains('dark'); setDark(on); store('simorina-dark', on?'1':'0'); };
$('#btnRefresh').onclick = async () => { await loadAll(); toast('রিফ্রেশ হয়েছে', 'info'); };

function go(page){ $(`#mainNav a[data-page="${page}"]`).click(); window.scrollTo(0,0); }
$$('[data-quick]').forEach(b => b.onclick = () => $('#'+b.dataset.quick).click());
['products','orders','orders','coupons','orders'].forEach((p,i) => $$('.stat-card')[i].onclick = () => {
  orderFilter = i === 2 ? 'pending' : 'all'; orderPage = 1; go(p); drawChips(); });

// মোবাইল মেনু
document.body.insertAdjacentHTML('beforeend', `<div class="sheet" id="sheet"></div><nav class="bottom-nav">
  <button data-go="dashboard" class="on"><b>📊</b>হোম</button><button data-go="products"><b>📦</b>প্রোডাক্ট</button>
  <button class="add" id="fab"><b>+</b>যোগ</button><button data-go="orders"><b>🛒</b>অর্ডার</button><button id="more"><b>☰</b>আরও</button></nav>`);
['customers','banners','coupons','blogs','reviews','logs','settings'].forEach(p => {
  const a = $(`#mainNav a[data-page="${p}"]`), btn = document.createElement('button');
  btn.className = 'chip'; btn.textContent = a.textContent.trim(); btn.onclick = () => go(p); $('#sheet').appendChild(btn);
});
$$('[data-go]').forEach(b => b.onclick = () => go(b.dataset.go));
$('#more').onclick = e => { e.stopPropagation(); $('#sheet').classList.toggle('show'); };
document.addEventListener('click', () => $('#sheet').classList.remove('show'));
$$('#mainNav a').forEach(a => a.addEventListener('click', () =>
  $$('[data-go]').forEach(b => b.classList.toggle('on', b.dataset.go === a.dataset.page))));
$('#fab').onclick = () => {
  const page = $('.page.active').id.replace('page-','');
  const id = {orders:'btnAddOrder', banners:'btnAddBanner', coupons:'btnAddCoupon', blogs:'btnAddBlog'}[page] || 'btnAddProduct';
  $('#'+id).click();
};
document.addEventListener('keydown', e => { if (e.key === 'Escape') $$('.modal-overlay.show').forEach(m => m.classList.remove('show')); });

// ফিল্টার
function drawChips(){
  const make = (box, list, cur, pick) => {
    box.innerHTML = list.map(([v,t,n]) => `<button class="chip ${v===cur?'on':''}" data-v="${v}">${t} (${n})</button>`).join('');
    box.querySelectorAll('button').forEach(b => b.onclick = () => pick(b.dataset.v));
  };
  make($('#stockChips'), [['all','সব',products.length],['in','স্টকে আছে',products.filter(p=>p.in_stock).length],['out','স্টক শেষ',products.filter(p=>!p.in_stock).length]],
    stockFilter, v => { stockFilter = v; productPage = 1; renderProducts(); drawChips(); });
  make($('#catChips'), [['all','সব ক্যাটাগরি',products.length], ...Object.entries({new:'New',ready:'Ready to Wear',unstitched:'Unstitched',party:'Party Wear',kids:"Kids' Wear"})
    .map(([k,t]) => [k,t,products.filter(p=>(p.categories||[]).includes(k)).length])],
    catFilter, v => { catFilter = v; productPage = 1; renderProducts(); drawChips(); });
  const names = {pending:'পেন্ডিং',confirmed:'কনফার্মড',shipped:'পাঠানো',delivered:'ডেলিভার্ড',cancelled:'বাতিল'};
  make($('#orderChips'), [['all','সব',orders.length], ...Object.entries(names).map(([k,t]) => [k,t,orders.filter(o=>o.status===k).length])],
    orderFilter, v => { orderFilter = v; orderPage = 1; renderOrders(); drawChips(); });
}

function drawChart(){
  const days = [...Array(7)].map((_,i) => { const d = new Date(); d.setDate(d.getDate() - (6-i)); return d; });
  const sums = days.map(d => orders.filter(o => isSale(o) && new Date(o.created_at).toDateString() === d.toDateString())
    .reduce((s,o) => s + Number(o.total||0), 0));
  const max = Math.max(1, ...sums);
  $('#salesChart').innerHTML = days.map((d,i) => `<div><span>${sums[i]?'৳'+fmt(sums[i]):''}</span><i style="height:${sums[i]/max*70}%"></i>${d.toLocaleDateString('bn-BD',{weekday:'short'})}</div>`).join('');
}

// পূর্ণাঙ্গ ড্যাশবোর্ড
function drawDash(){
  const now = new Date();
  const live = orders.filter(o => isSale(o));
  const sum = l => l.reduce((s,o) => s + Number(o.total||0), 0);
  const today = live.filter(o => new Date(o.created_at).toDateString() === now.toDateString());
  const month = live.filter(o => { const d = new Date(o.created_at); return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear(); });
  $('#periodCards').innerHTML = [['আজকের বিক্রয়','৳'+fmt(sum(today)),today.length+' টি অর্ডার'],
    ['এই মাসের বিক্রয়','৳'+fmt(sum(month)),month.length+' টি অর্ডার'],
    ['গড় অর্ডার মূল্য','৳'+fmt(Math.round(live.length ? sum(live)/live.length : 0)),'বাতিল অর্ডার বাদে']]
    .map(([t,v,n]) => `<div class="card"><h2>${t}</h2><div class="stat-card-value" style="font-size:1.7rem;font-weight:800;color:var(--ink)">${v}</div><small style="color:var(--muted)">${n}</small></div>`).join('');

  const empty = '<div class="line">এখনো কিছু নেই</div>';
  const line = (a,b) => `<div class="line"><span>${esc(a)}</span><strong>${b}</strong></div>`;
  const names = {pending:'পেন্ডিং',confirmed:'কনফার্মড',shipped:'পাঠানো',delivered:'ডেলিভার্ড',cancelled:'বাতিল'};
  $('#dStatus').innerHTML = Object.entries(names).map(([k,t]) => {
    const n = orders.filter(o => o.status === k).length;
    return line(t,n) + `<div class="bar"><i style="width:${orders.length ? n/orders.length*100 : 0}%"></i></div>`;
  }).join('');

  const sold = new Map(), cust = new Map();
  live.forEach(o => {
    (Array.isArray(o.items)?o.items:[]).forEach(i => { const k = i.title||i.name; if (k) sold.set(k, (sold.get(k)||0) + (Number(i.qty||i.quantity)||1)); });
    const k = o.phone || o.customer_name, c = cust.get(k) || { name:o.customer_name, n:0, t:0 };
    c.n++; c.t += Number(o.total||0); cust.set(k, c);
  });
  $('#dTop').innerHTML = [...sold].sort((a,b) => b[1]-a[1]).slice(0,5).map(([k,n]) => line(k, n+' টি')).join('') || empty;
  $('#dCust').innerHTML = [...cust.values()].sort((a,b) => b.t-a.t).slice(0,5).map(c => line(`${c.name} (${c.n})`, '৳'+fmt(c.t))).join('') || empty;
  const out = products.filter(p => !p.in_stock);
  $('#dOut').innerHTML = out.slice(0,5).map(p => `<div class="line"><span>${esc(p.title)}</span><button class="btn btn-sm btn-outline" onclick="toggleStock('${p.id}')">স্টকে আনুন</button></div>`).join('')
    + (out.length > 5 ? line('আরও', (out.length-5)+' টি') : '') || '<div class="line">সব প্রোডাক্ট স্টকে আছে ✅</div>';
}

function drawReports(){
  const now = new Date();
  const months = [...Array(6)].map((_,i) => new Date(now.getFullYear(), now.getMonth()-(5-i), 1));
  const sums = months.map(m => orders.filter(o => { const d = new Date(o.created_at);
    return isSale(o) && d.getMonth() === m.getMonth() && d.getFullYear() === m.getFullYear(); })
    .reduce((t,o) => t + Number(o.total||0), 0));
  const max = Math.max(1, ...sums);
  $('#monthChart').innerHTML = months.map((m,i) => `<div><span>${sums[i]?'৳'+fmt(sums[i]):''}</span><i style="height:${sums[i]/max*70}%"></i>${m.toLocaleDateString('bn-BD',{month:'short'})}</div>`).join('');
  const cats = new Map();
  products.forEach(p => (p.categories||[]).forEach(c => cats.set(c, (cats.get(c)||0)+1)));
  const top = Math.max(1, ...cats.values());
  $('#dCat').innerHTML = [...cats].sort((a,b) => b[1]-a[1]).map(([c,n]) => `<div class="line"><span>${esc(c)}</span><strong>${n}</strong></div><div class="bar"><i style="width:${n/top*100}%"></i></div>`).join('') || '<div class="line">এখনো কিছু নেই</div>';
  const inS = products.filter(p => p.in_stock).length, pct = products.length ? Math.round(inS/products.length*100) : 0;
  $('#dStock').innerHTML = `<div class="donut" style="background:conic-gradient(var(--success) ${pct}%,${products.length?'var(--danger)':'var(--line)'} 0)"><span>${pct}%</span></div>
    <div class="line"><span>🟢 স্টকে আছে</span><strong>${inS}</strong></div><div class="line"><span>🔴 স্টক শেষ</span><strong>${products.length-inS}</strong></div>`;
}

// মোবাইলে টেবিল → কার্ড
function labelCells(tbody){
  const heads = [...tbody.closest('table').querySelectorAll('th')].map(t => t.textContent);
  tbody.querySelectorAll('tr').forEach(tr => [...tr.children].forEach((td,i) => { if (!td.colSpan || td.colSpan === 1) td.dataset.label = heads[i] || ''; }));
}
$$('.page tbody').forEach(tb => new MutationObserver(() => {
  labelCells(tb); drawChips(); drawChart(); drawDash(); drawReports();
}).observe(tb, { childList:true }));

// প্রোডাক্ট
window.toggleStock = async id => {
  const p = products.find(x => String(x.id) === String(id)); if (!p) return;
  const { error } = await sb.from('products').update({ in_stock: !p.in_stock }).eq('id', id);
  if (error) return toast('ব্যর্থ: '+error.message, 'error');
  await loadProducts(); toast('স্টক আপডেট হয়েছে!');
};
window.copyProduct = id => { window.editProduct(id); $('#editProductId').value = ''; $('#pTitle').value += ' (কপি)'; $('#pSku').value = ''; $('#productModalTitle').textContent = 'কপি থেকে নতুন প্রোডাক্ট'; };

// অর্ডার আইটেম
function syncItems(recalc){
  const rows = [...$$('.item-row')];
  const items = rows.map(r => {
    const get = k => r.querySelector(`[data-k="${k}"]`).value.trim();
    const { title, ...orig } = r.orig;
    return { ...orig, name:get('title'), size:get('size'), color:get('color'), qty:Number(get('qty'))||1, price:Number(get('price'))||0 };
  }).filter(i => i.name);
  $('#oItems').value = JSON.stringify(items);
  if (recalc) {
    const sub = items.reduce((s,i) => s + i.qty*i.price, 0);
    $('#oSubtotal').value = sub; retotal();
  }
}
function addItem(it = {}){
  const row = document.createElement('div'); row.className = 'item-row'; row.orig = it;
  row.innerHTML = [['title','প্রোডাক্টের নাম',it.title||it.name],['size','সাইজ',it.size],['color','কালার',it.color],['qty','পরিমাণ',it.qty||it.quantity||1],['price','দাম',it.price]]
    .map(([k,ph,v]) => `<input data-k="${k}" placeholder="${ph}" aria-label="${ph}" value="${esc(v??'')}" ${k==='qty'||k==='price'?'type="number" min="0"':''} ${k==='title'?'list="productNames"':''}>`).join('')
    + '<button type="button" class="btn btn-sm btn-danger" title="বাদ দিন">✕</button>';
  row.addEventListener('input', e => {
    if (e.target.dataset.k === 'title') {
      const p = products.find(x => x.title === e.target.value);
      if (p) row.querySelector('[data-k="price"]').value = p.sale_price ?? p.price;
    }
    syncItems(true);
  });
  row.querySelector('button').onclick = () => { row.remove(); syncItems(true); };
  $('#itemRows').appendChild(row);
}
function fillItems(list){
  $('#itemRows').innerHTML = ''; (list.length ? list : [{}]).forEach(addItem);
  $('#productNames').innerHTML = products.map(p => `<option value="${esc(p.title)}">`).join('');
  syncItems(false);
}
$('#btnAddItem').onclick = () => addItem();
$('#btnAddOrder').addEventListener('click', () => fillItems([]));
const baseEditOrder = window.editOrder;
window.editOrder = id => { baseEditOrder(id); const o = orders.find(x => String(x.id) === String(id)); if (o) fillItems(Array.isArray(o.items)?o.items:[]); };
function retotal(){ $('#oTotal').value = Math.max(0, Number($('#oSubtotal').value||0) - Number($('#oDiscount').value||0)) + Number($('#oDelivery').value||0); }
$('#oDelivery').addEventListener('input', retotal); $('#oSubtotal').addEventListener('input', retotal); $('#oDiscount').addEventListener('input', retotal);
$$('[data-del]').forEach(b => b.onclick = () => {
  const v = cfg[b.dataset.del];
  if (v === '') return toast('আগে সেটিংসে ডেলিভারি চার্জ দিন', 'info');
  $('#oDelivery').value = v; $('#oArea').value = b.dataset.del === 'in' ? 'inside' : 'outside'; retotal();
});

window.whatsappOrder = id => {
  const o = orders.find(x => String(x.id) === String(id)); if (!o) return;
  let n = String(o.phone||'').replace(/[০-৯]/g, d => '০১২৩৪৫৬৭৮৯'.indexOf(d)).replace(/\D/g,'');
  if (n.startsWith('0')) n = '88' + n;
  const msg = o.status === 'delivered'
    ? `আসসালামু আলাইকুম ${o.customer_name}, SIMORINA FASHION থেকে কেনাকাটার জন্য ধন্যবাদ। পোশাকটি কেমন লাগল, একটি রিভিউ দিন: ${location.origin}/review`
    : `আসসালামু আলাইকুম ${o.customer_name}, SIMORINA FASHION থেকে বলছি। আপনার অর্ডার ${orderCode(o)}, মোট ৳${fmt(o.total)}। অনুগ্রহ করে কনফার্ম করুন।`;
  window.open(`https://wa.me/${n}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener');
};

async function loadSettings(){
  const { data, error } = await sb.from('site_settings').select('data').eq('id', 1).maybeSingle();
  if (error) toast('সেটিংস লোড হয়নি: ' + error.message, 'error');
  siteData = data?.data || {};
  const s = siteData.settings || {};
  cfg = { phone:s.phone || SITE_PHONE, in:s.feeInside ?? 80, out:s.feeOutside ?? 150, low:s.low ?? 5, logDays:s.logDays ?? 0, free:s.freeOver ?? 0 };
  $('#setFree').value = cfg.free;
  $('#setLogDays').value = cfg.logDays;
  $('#setPhone').value = cfg.phone; $('#setIn').value = cfg.in; $('#setOut').value = cfg.out; $('#setLow').value = cfg.low;
}
async function drawOffer(){
  await loadSettings();
  const o = siteData.settings?.offer || {};
  const today = new Date(Date.now() + 6 * 3600e3).toISOString().slice(0, 10);
  $('#ofState').textContent = !o.on ? '— বন্ধ' : today < o.start ? '— নির্ধারিত' : today > o.end ? '— মেয়াদ শেষ' : '— চালু';
  $('#ofAll').value = o.all || 0; $('#ofPick').value = o.pick || 0;
  $('#ofStart').value = o.start || today; $('#ofEnd').value = o.end || today;
  $('#ofPreview').src = o.image || '';
  $('#ofList').innerHTML = products.map(p => `<label style="display:block;padding:4px 0"><input type="checkbox" style="width:auto" value="${esc(p.id)}" ${o.ids?.includes(p.id) ? 'checked' : ''}> ${esc(p.title)} — ৳${fmt(p.price)}</label>`).join('');
}
$('#offerForm').onsubmit = async e => {
  e.preventDefault();
  const on = e.submitter.dataset.on === '1';
  const num = id => Math.min(90, Math.max(0, Math.round(Number($(id).value) || 0)));
  const all = num('#ofAll'), pick = num('#ofPick'), ids = [...$$('#ofList input:checked')].map(i => i.value);
  const start = $('#ofStart').value, end = $('#ofEnd').value;
  if (on && ((!all && !pick) || (pick && !ids.length) || end < start)) return toast('ছাড়ের হার, বাছাই করা প্রোডাক্ট ও তারিখ ঠিক করে দিন', 'error');
  try {
    const file = $('#ofImage').files[0];
    const image = file ? await uploadImage(file, 'hero-banners') : siteData.settings?.offer?.image || '';
    const next = { ...siteData, settings:{ ...(siteData.settings || {}), offer:{ on, all, pick, ids, start, end, image } } };
    const { error } = await sb.from('site_settings').upsert({ id:1, data:next });
    if (error) throw error;
    $('#ofImage').value = '';
    await drawOffer(); toast(on ? 'অফার সেভ হয়েছে' : 'অফার বন্ধ হয়েছে');
  } catch (err) { toast('সেভ হয়নি: ' + err.message, 'error'); }
};
$('#adminPassForm').onsubmit = async e => {
  e.preventDefault();
  if ($('#apNew').value !== $('#apAgain').value) return toast('নতুন পাসওয়ার্ড দুটি মিলছে না', 'error');
  const r = await fetch('/api/admin/password', { method:'POST', headers:{ 'Content-Type':'application/json' }, body:JSON.stringify({ current:$('#apCurrent').value, password:$('#apNew').value }) });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) return toast(data.error || 'বদলানো যায়নি', 'error');
  e.target.reset(); toast('পাসওয়ার্ড বদলেছে!');
};
$('#settingsForm').onsubmit = async e => {
  e.preventDefault();
  const fee = (v, d) => v === '' ? d : Math.max(0, Math.round(Number(v)));
  const settings = { ...(siteData.settings || {}), phone:$('#setPhone').value.trim(), feeInside:fee($('#setIn').value, 80), feeOutside:fee($('#setOut').value, 150), low:fee($('#setLow').value, 5), freeOver:fee($('#setFree').value, 0), logDays:Math.min(3650, fee($('#setLogDays').value, 0)) };
  if (settings.logDays && settings.logDays !== cfg.logDays && !confirm(`${settings.logDays} দিনের পুরোনো লগ স্থায়ীভাবে মুছে যাবে। চালিয়ে যাবেন?`)) return;
  const next = { ...siteData, settings };
  const { error } = await sb.from('site_settings').upsert({ id:1, data:next });
  if (error) return toast('সেভ হয়নি: ' + error.message, 'error');
  await loadSettings(); drawBusiness(); toast('সেটিংস সেভ হয়েছে!');
};

// ================== রিভিউ ==================
let reviews = [], reviewFilter = 'pending', logs = [], logPage = 1;
const RV = { pending:['অপেক্ষমাণ','badge-yellow'], approved:['অনুমোদিত','badge-green'] };
const emptyRow = (n,t) => `<tr><td colspan="${n}" style="text-align:center;padding:26px;color:var(--muted)">${t}</td></tr>`;
async function loadReviews(){
  const { data, error } = await sb.from('reviews').select('*').order('created_at', { ascending:false });
  if (error) toast('লোড হয়নি (reviews): ' + error.message, 'error');
  reviews = error ? [] : (data || []).map(r => ({ ...r, customer_name:r.name, product_title:products.find(p => p.id === r.product_id)?.title || (r.product_id ? r.product_id : 'দোকান'), status:r.is_approved ? 'approved' : 'pending' })); renderReviews();
}
function renderReviews(){
  $('#reviewChips').innerHTML = Object.entries(RV).map(([k,[t]]) => `<button class="chip ${k===reviewFilter?'on':''}" data-v="${k}">${t} (${reviews.filter(r=>r.status===k).length})</button>`).join('');
  $$('#reviewChips button').forEach(b => b.onclick = () => { reviewFilter = b.dataset.v; renderReviews(); });
  const list = reviews.filter(r => r.status === reviewFilter);
  $('#reviewsBody').innerHTML = list.map(r => `<tr><td><strong>${esc(r.customer_name)}</strong></td><td>${esc(r.product_title||'—')}</td>
    <td class="stars">${'★'.repeat(Math.max(0,Math.min(5,Number(r.rating)||0)))}</td><td>${esc(r.comment||'—')}</td>
    <td><span class="badge ${RV[r.status]?.[1]||'badge-gray'}">${RV[r.status]?.[0]||''}</span></td>
    <td><div style="display:flex;gap:5px">
      ${r.status!=='approved'?`<button class="btn btn-sm btn-success" onclick="setReview('${r.id}','approved')">✔ Approve</button>`:''}
      <button class="btn btn-sm btn-danger" onclick="deleteReview('${r.id}')">🗑️ ডিলিট</button>
    </div></td></tr>`).join('') || emptyRow(6,'এই তালিকায় কোনো রিভিউ নেই');
}
window.setReview = async (id, status) => {
  const { error } = await sb.from('reviews').update({ is_approved: status === 'approved' }).eq('id', id);
  if (error) return toast('ব্যর্থ: '+error.message, 'error');
  await loadReviews(); toast('রিভিউ আপডেট হয়েছে!');
};

window.deleteReview = async id => {
  if (!sure('rv' + id)) return;
  const { error } = await sb.from('reviews').delete().eq('id', id);
  if (error) return toast('ব্যর্থ: '+error.message, 'error');
  await loadReviews(); toast('রিভিউ ডিলিট হয়েছে!');
};

// ================== অ্যাক্টিভিটি লগ ==================
async function loadLogs(){
  const { data, error } = await sb.from('activity_logs').select('*').order('created_at', { ascending:false }).limit(2000);
  if (error) toast('লোড হয়নি (activity_logs): ' + error.message, 'error');
  logs = error ? [] : (data || []); renderLogs();
}
function renderLogs(){
  const q = $('#logSearch').value.trim().toLowerCase();
  const what = { INSERT:'➕ যোগ', UPDATE:'✏️ পরিবর্তন', UPSERT:'💾 সেভ', DELETE:'🗑️ ডিলিট' };
  const where = { products:'প্রোডাক্ট', orders:'অর্ডার', hero_banners:'ব্যানার', coupons:'কুপন', blog_posts:'ব্লগ', reviews:'রিভিউ', product_private:'ক্রয় মূল্য/স্টক', site_settings:'সেটিংস', order_meta:'অর্ডার নোট', order_returns:'রিটার্ন' };
  const list = logs.filter(l => !q || `${l.actor} ${l.item}`.toLowerCase().includes(q));
  logPage = Math.min(logPage, Math.max(1, Math.ceil(list.length / 20)));
  renderPagination('logsPagination', logPage, list.length, 20);
  $('#logsBody').innerHTML = list.slice((logPage - 1) * 20, logPage * 20)
    .map(l => `<tr><td>${new Date(l.created_at).toLocaleString('bn-BD')}</td><td>${esc(l.actor)}</td><td>${what[l.action]||esc(l.action)}</td><td>${where[l.table_name]||esc(l.table_name)}</td><td>${esc(l.item)}</td></tr>`).join('')
    || emptyRow(5,'কোনো রেকর্ড নেই');
}
$('#logSearch').addEventListener('input', () => { logPage = 1; renderLogs(); });

// ================== ব্যবসার হিসাব ==================
let privates = [], returns = [], seen = new Set();
const privOf = id => privates.find(x => String(x.product_id) === String(id));
const returnOf = id => returns.find(x => String(x.order_id) === String(id));
const isSale = o => o.status !== 'cancelled' && !returnOf(o.id);

async function loadExtra(){
  const [a, b] = await Promise.all([sb.from('product_private').select('*'), sb.from('order_returns').select('*')]);
  if (a.error || b.error) toast('লোড হয়নি: ' + (a.error||b.error).message, 'error');
  privates = a.data || []; returns = b.data || [];
  renderOrders(); renderDashboard(); drawDash(); drawChart(); drawReports(); drawBusiness();
}
async function savePrivate(id){
  const cost = $('#pCost').value, qty = $('#pQty').value;
  if (cost === '' && qty === '' && !privOf(id)) return;
  const { error } = await sb.from('product_private').upsert({ product_id:String(id), cost_price: cost===''?null:Number(cost), stock_qty: qty===''?null:Number(qty) });
  if (error) toast('ক্রয় মূল্য/স্টক সেভ হয়নি: ' + error.message, 'error');
  else await loadExtra();
}
const fillPrivate = id => { const v = privOf(id); $('#pCost').value = v?.cost_price ?? ''; $('#pQty').value = v?.stock_qty ?? ''; };
const editWithPreview = window.editProduct;
window.editProduct = id => { editWithPreview(id); fillPrivate(id); };
$('#btnAddProduct').addEventListener('click', () => fillPrivate(null));

function profitOf(list){
  let profit = 0, missing = 0;
  list.forEach(o => (Array.isArray(o.items)?o.items:[]).forEach(i => {
    const p = (i.product_id && products.find(x => String(x.id) === String(i.product_id))) || products.find(x => x.title === (i.title||i.name));
    const c = p && privOf(p.id)?.cost_price;
    const q = Number(i.qty||i.quantity)||1;
    if (c == null) missing += q; else profit += (Number(i.price||0) - Number(c)) * q;
  }));
  return { profit, missing };
}
function drawBusiness(){
  const now = new Date();
  const month = orders.filter(o => { const d = new Date(o.created_at); return isSale(o) && d.getMonth()===now.getMonth() && d.getFullYear()===now.getFullYear(); });
  const { profit, missing } = profitOf(month);
  const low = products.map(p => ({ p, q: privOf(p.id)?.stock_qty })).filter(x => x.q != null && x.q <= Number(cfg.low));
  const refunded = returns.reduce((t,r) => t + Number(r.refund||0), 0);
  const big = v => `<div style="font-size:1.7rem;font-weight:800;color:var(--ink)">${v}</div>`;
  $('#bizCards').innerHTML = `
    <div class="card"><h2>💰 এই মাসের লাভ</h2>${big('৳'+fmt(profit))}<small style="color:var(--muted)">ডেলিভারি ও কুপন ছাড় হিসাবে নেই${missing?` · ${missing}টি পণ্যের ক্রয় মূল্য নেই`:''}</small></div>
    <div class="card"><h2>↩️ রিটার্ন</h2>${big(returns.length+' টি')}<small style="color:var(--muted)">রিটার্ন রেট ${orders.length?Math.round(returns.length/orders.length*100):0}% · ফেরত ৳${fmt(refunded)}</small></div>
    <div class="card"><h2>🔔 লো স্টক</h2>${low.length ? low.slice(0,6).map(x => `<div class="line"><span>${esc(x.p.title)}</span><strong style="color:var(--danger)">${x.q} টি</strong></div>`).join('') : '<div class="line">কোনো সতর্কতা নেই</div>'}</div>`;
}
// রিটার্ন
window.openReturn = id => {
  const r = returnOf(id); $('#rtId').value = id; $('#rtRefund').value = r?.refund ?? 0; $('#rtNote').value = r?.note ?? '';
  $('#rtRemove').hidden = !r; openModal('returnModal');
};
$('#returnForm').onsubmit = async e => {
  e.preventDefault();
  const { error } = await sb.from('order_returns').upsert({ order_id:$('#rtId').value, refund:Number($('#rtRefund').value||0), note:$('#rtNote').value.trim() });
  if (error) return toast('ব্যর্থ: '+error.message, 'error');
  closeModal('returnModal'); await loadExtra(); toast('রিটার্ন সেভ হয়েছে! স্টক নিজে বাড়িয়ে নিন।');
};
$('#rtRemove').onclick = async () => {
  const { error } = await sb.from('order_returns').delete().eq('order_id', $('#rtId').value);
  if (error) return toast('ব্যর্থ: '+error.message, 'error');
  closeModal('returnModal'); await loadExtra();
};

// কাস্টমার
const phoneKey = o => String(o.phone||'').replace(/[০-৯]/g, d => '০১২৩৪৫৬৭৮৯'.indexOf(d)).replace(/\D/g,'').slice(-11) || o.customer_name;
function customers(){
  const m = new Map();
  orders.forEach(o => {
    const k = phoneKey(o), c = m.get(k) || { k, name:o.customer_name, phone:o.phone, list:[], total:0, bad:0 };
    c.list.push(o); if (isSale(o)) c.total += Number(o.total||0); else c.bad++; m.set(k, c);
  });
  return [...m.values()].sort((a,b) => b.total - a.total);
}
let registered = null, custFilter = 'all';
function renderCustomers(){
  if (!registered) {
    registered = new Set();
    fetch('/api/admin/registered').then(r => r.json()).then(d => { registered = new Set(d.phones || []); renderCustomers(); }).catch(() => {});
  }
  const every = customers();
  const groups = { all: every, registered: every.filter(c => registered.has(c.k)), guest: every.filter(c => !registered.has(c.k)), repeat: every.filter(c => c.list.length > 1) };
  const labels = { all: 'All', registered: 'Registered', guest: 'Guest', repeat: 'Repeat' };
  $('#custFilters').innerHTML = Object.keys(labels).map(f => `<button type="button" class="btn btn-sm ${f === custFilter ? 'btn-primary' : 'btn-outline'}" data-f="${f}">${labels[f]} (${groups[f].length})</button>`).join('') + ` <strong>মোট বিক্রি: ৳${fmt(every.reduce((n, c) => n + c.total, 0))}</strong>`;
  $$('#custFilters [data-f]').forEach(b => b.onclick = () => { custFilter = b.dataset.f; renderCustomers(); });
  const q = $('#custSearch').value.trim().toLowerCase();
  const list = groups[custFilter].filter(c => !q || `${c.name} ${c.phone}`.toLowerCase().includes(q));
  $('#customersBody').innerHTML = list.map(c => `<tr><td><strong>${esc(c.name)}</strong> ${registered.has(c.k)?'<span class="badge badge-green">Registered</span> ':''}${c.list.length>1?'<span class="badge badge-green">রিপিট</span>':''}</td>
    <td>${esc(c.phone)}</td><td>${c.list.length}</td><td>৳${fmt(c.total)}</td><td>${c.bad}</td>
    <td>${new Date(Math.max(...c.list.map(o => new Date(o.created_at)))).toLocaleDateString('bn-BD')}</td>
    <td><button class="btn btn-sm btn-outline" data-k="${esc(c.k)}">দেখুন</button> <button class="btn btn-sm btn-outline" data-reset="${esc(c.k)}">🔑 Reset Pass</button></td></tr>`).join('') || emptyRow(7,'কোনো কাস্টমার নেই');
  $$('#customersBody [data-reset]').forEach(b => b.onclick = async () => {
    const phone = b.dataset.reset;
    if (!confirm(`${phone} — কাস্টমারের পরিচয় যাচাই করেছেন? নতুন পাসওয়ার্ড তৈরি হবে।`)) return;
    b.disabled = true;
    const r = await fetch('/api/admin/reset-password', { method:'POST', headers:{ 'Content-Type':'application/json' }, body:JSON.stringify({ phone }) });
    const data = await r.json().catch(() => ({}));
    b.disabled = false;
    if (!r.ok) return alert(data.error || 'রিসেট করা যায়নি');
    prompt(`${phone} এর নতুন পাসওয়ার্ড (কপি করে কাস্টমারকে দিন):`, data.password);
  });
  $$('#customersBody [data-k]').forEach(b => b.onclick = () => {
    const c = list.find(x => x.k === b.dataset.k);
    $('#histTitle').textContent = `${c.name} — ${c.phone}`;
    $('#histBody').innerHTML = c.list.map(o => `<div class="line"><span>${esc(orderCode(o))} · ${new Date(o.created_at).toLocaleDateString('bn-BD')} · ${esc(returnOf(o.id)?'returned':o.status)}<br><small>${esc((o.items||[]).map(i => i.title||i.name).join(', '))}</small></span><strong>৳${fmt(o.total)}</strong></div>`).join('');
    openModal('histModal');
  });
}
$('#custSearch').addEventListener('input', renderCustomers);

// ফিল্টার
['fMin','fMax'].forEach(i => $('#'+i).addEventListener('input', () => { productPage = 1; renderProducts(); }));
['fFrom','fTo','fCourier','fReturned'].forEach(i => $('#'+i).addEventListener('change', () => { orderPage = 1; renderOrders(); }));
$('#fClear').onclick = () => { $('#fFrom').value = $('#fTo').value = $('#fCourier').value = ''; $('#fReturned').checked = false; renderOrders(); };

function nextCode(){
  const n = Math.max(0, ...orders.map(o => Number(/^#ORD-(\d+)$/.exec(o.order_code||'')?.[1] || 0)));
  return '#ORD-' + String(n+1).padStart(4,'0');
}

// নতুন অর্ডার নোটিফিকেশন (প্যানেল খোলা থাকলে)
async function checkNewOrders(){
  let data;
  try { data = await fetchOrders(); } catch { return; }
  const fresh = data.filter(o => !seen.has(String(o.id)));
  if (!fresh.length) return;
  fresh.forEach(o => seen.add(String(o.id)));
  orders = data; renderOrders(); renderDashboard(); drawDash(); drawBusiness();
  toast(`🔔 ${fresh.length}টি নতুন অর্ডার!`, 'info');
  document.title = `(${fresh.length}) নতুন অর্ডার — SIMORINA`;
  navigator.vibrate?.(200);
}

// বাল্ক ইমপোর্ট
$('#btnTemplate').onclick = () => downloadBlob('\uFEFF' + HEADS.join(',') + '\nনমুনা থ্রি-পিস,1200,,SF-001,Women,Unstitched,Lawn,Print,new,Pink; Blue,Unstitched,আছে\n', 'import-sample.csv', 'text/csv;charset=utf-8');
$('#btnImport').onclick = () => $('#importFile').click();
const listOf = v => String(v||'').split(/[;,]/).map(x => x.trim()).filter(Boolean);
$('#importFile').onchange = async e => {
  const file = e.target.files[0]; e.target.value = '';
  if (!file) return;
  try {
    const wb = /\.csv$/i.test(file.name) ? XLSX.read(await file.text(), { type:'string', raw:true }) : XLSX.read(await file.arrayBuffer());
    const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval:'' });
    const have = new Set(products.map(p => p.title)), add = []; let skipped = 0;
    rows.forEach(r => {
      const title = String(r['নাম']||'').trim(), price = Number(r['দাম']);
      if (!title || !(price > 0) || have.has(title) || !listOf(r['কালার']).length || !listOf(r['সাইজ']).length) { skipped++; return; }
      have.add(title);
      const sale = Number(r['সেল']) || null;
      /* ছবি ছাড়া প্রোডাক্ট বিক্রি না হয়, তাই স্টক বন্ধ অবস্থায় যোগ হয় */
      add.push({ title, price: Math.round(price), sale_price: sale && sale < price ? Math.round(sale) : null, sku:String(r['SKU']||'').trim(),
        gender:/kid/i.test(r['জেন্ডার']) ? 'kids' : 'women', stitching:({ stitched:'stitched', both:'both' })[String(r['স্টিচিং']).trim().toLowerCase()] || 'unstitched',
        fabric:String(r['ফেব্রিক']||''), work:String(r['কাজ']||''), categories:listOf(r['ক্যাটাগরি']).map(x => x.toLowerCase()),
        colors:listOf(r['কালার']), sizes:listOf(r['সাইজ']), images:['assets/images/brand/logo.png'], in_stock:false });
    });
    if (!add.length) return toast(`যোগ করার মতো কিছু নেই (${skipped}টি বাদ)`, 'error');
    
    const { error } = await sb.from('products').insert(add);
    if (error) throw error;
    await loadProducts(); toast(`${add.length}টি যোগ হয়েছে (${skipped}টি বাদ)। ছবি দিয়ে স্টক চালু করুন।`);
  } catch (err) { toast('ইমপোর্ট ব্যর্থ: ' + err.message, 'error'); }
};

$('#btnBackup').onclick = () => downloadBlob(JSON.stringify({ date:new Date().toISOString(), products, orders, banners, coupons, blogs, reviews, settings:siteData, product_private:privates, order_returns:returns }, null, 2), 'simorina-backup.json', 'application/json');

// ================== লগইন ও ইনিশিয়ালাইজ ==================
async function start(user){
  const { data: isAdmin, error } = await sb.rpc('is_admin');
  if (error || !isAdmin) { await sb.auth.signOut(); $('#login').hidden = false; $('#liError').textContent = error ? error.message : 'এই অ্যাকাউন্টটি অ্যাডমিন নয়।'; return; }
  $('#meEmail').textContent = user.email; $('#meRole').textContent = 'Admin';
  $('#login').hidden = true;
  await loadSettings();
  await loadAll();
  await Promise.all([loadReviews(), loadLogs(), loadExtra()]);
  seen = new Set(orders.map(o => String(o.id)));
  setInterval(checkNewOrders, 60000);
}
$('#loginForm').onsubmit = async e => {
  e.preventDefault(); $('#liError').textContent = '';
  const { data, error } = await sb.auth.signInWithPassword({ email:$('#liEmail').value.trim(), password:$('#liPass').value });
  if (error) { $('#liError').textContent = 'লগইন হয়নি: ' + error.message; return; }
  await start(data.user);
};
$('#btnLogout').onclick = async () => { await sb.auth.signOut(); location.reload(); };
sb.auth.getSession().then(({ data }) => { if (data.session) start(data.session.user); else $('#login').hidden = false; });
