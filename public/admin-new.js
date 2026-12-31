const $ = s => document.querySelector(s), msg = t => { $('#msg').textContent = t; };
let editing = null;
async function call(path, method = 'GET', body, type = 'application/json') {
  const r = await fetch(path, { method, body: body && (type === 'application/json' ? JSON.stringify(body) : body), headers: body ? { 'Content-Type': type } : {} });
  const data = await r.json().catch(() => ({ error: 'সার্ভার সমস্যা ' + r.status }));
  if (!r.ok) { msg(data.error); throw new Error(data.error); }
  return data;
}
const el = (tag, text) => Object.assign(document.createElement(tag), { textContent: text });
function reset() { editing = null; $('#product').reset(); }

async function load() {
  const orders = await call('/api/admin/orders');
  $('#auth').hidden = true; $('#panel').hidden = false; msg('');
  $('#orders').replaceChildren(...orders.map(o => {
    const items = JSON.parse(o.items).map(i => `${i.name} (${i.size}, ${i.color}) × ${i.qty}`).join('\n');
    const box = el('article', `${o.order_code} — ৳${o.total}\n${o.customer_name}, ${o.phone}\n${o.address}\n${items}\n`);
    const select = document.createElement('select');
    ['Pending', 'Confirmed', 'Shipped', 'Delivered', 'Cancelled'].forEach(s => select.add(new Option(s, s, false, s === o.status)));
    select.onchange = () => call('/api/admin/orders/' + o.id, 'PUT', { status: select.value }).then(() => msg('সেভ হয়েছে'));
    box.append(select); return box;
  }));
  await loadMore();
  $('#products').replaceChildren(...(await call('/api/products')).map(p => {
    const box = el('article', `${p.title} — ৳${p.sale_price ?? p.price}${p.in_stock ? '' : ' (স্টক নেই)'}\n`);
    const edit = el('button', 'এডিট'), del = el('button', 'মুছুন');
    edit.onclick = () => {
      editing = p; const f = $('#product').elements;
      for (const k of ['title', 'price', 'sale_price']) f[k].value = p[k] ?? '';
      for (const k of ['categories', 'colors', 'sizes']) f[k].value = p[k].join(',');
      f.in_stock.checked = p.in_stock; f.title.focus();
    };
    del.onclick = async () => { if (confirm(p.title + ' মুছবেন?')) { await call('/api/admin/products/' + p.id, 'DELETE'); load(); } };
    box.append(edit, ' ', del); return box;
  }));
}

const forms = {
  settings: ['ডেলিভারি চার্জ', 'feeInside:ঢাকার ভেতরে', 'feeOutside:ঢাকার বাইরে'],
  coupons: ['কুপন', 'code:কোড', 'discount_type:percent বা fixed', 'discount_value:ছাড়', 'min_order:সর্বনিম্ন অর্ডার', 'max_uses:সর্বোচ্চ ব্যবহার', 'expiry_date:শেষ তারিখ 2027-01-31'],
  hero_banners: ['ব্যানার', 'headline:শিরোনাম', 'subheadline:উপশিরোনাম', 'image_url:ছবি', 'sort_order:ক্রম'],
  blog_posts: ['ব্লগ', 'title:শিরোনাম', 'body:লেখা', 'image_url:ছবি'],
  reviews: ['রিভিউ']
};
async function loadMore() {
  const blocks = await Promise.all(Object.entries(forms).map(async ([kind, [label, ...fields]]) => {
    const block = document.createElement('details'), form = document.createElement('form');
    block.append(el('summary', label), form);
    for (const field of fields) {
      const [name, hint] = field.split(':'), input = Object.assign(document.createElement('input'), { placeholder: hint, name });
      if (name === 'image_url') { input.type = 'file'; input.accept = 'image/jpeg,image/png,image/webp'; input.required = kind === 'hero_banners'; }
      form.append(input);
    }
    if (fields.length) form.append(el('button', 'যোগ / সেভ'));
    form.onsubmit = async e => {
      e.preventDefault(); const data = {};
      for (const i of form.querySelectorAll('input')) data[i.name] = i.type === 'file' ? (i.files[0] && (await call('/api/admin/upload', 'POST', i.files[0], i.files[0].type)).url) : i.value;
      await call('/api/admin/' + kind, kind === 'settings' ? 'PUT' : 'POST', data); await load(); msg('সেভ হয়েছে');
    };
    if (kind !== 'settings') for (const row of await call('/api/admin/' + kind)) {
      const box = el('article', `${row.code || row.headline || row.title || row.name}${row.comment ? ': ' + row.comment : ''}\n`), del = el('button', 'মুছুন');
      del.onclick = async () => { if (confirm('মুছবেন?')) { await call(`/api/admin/${kind}/${row.id}`, 'DELETE'); load(); } };
      if (kind === 'reviews' && !row.is_approved) {
        const ok = el('button', 'অনুমোদন'); ok.onclick = async () => { await call('/api/admin/reviews/' + row.id, 'PUT', { is_approved: 1 }); load(); }; box.append(ok, ' ');
      }
      box.append(del); block.append(box);
    }
    return block;
  }));
  $('#more').replaceChildren(...blocks);
}

$('#auth').onsubmit = async e => {
  e.preventDefault(); const data = Object.fromEntries(new FormData(e.target));
  await call('/api/admin/' + (data.code ? 'setup' : 'login'), 'POST', data); e.target.reset(); load();
};
$('#product').onreset = () => { editing = null; };
$('#product').onsubmit = async e => {
  e.preventDefault(); const f = e.target.elements, images = [];
  msg('সেভ হচ্ছে...');
  for (const file of f.files.files) images.push((await call('/api/admin/upload', 'POST', file, file.type)).url);
  const split = v => v.split(',').map(x => x.trim()).filter(Boolean);
  await call('/api/admin/products' + (editing ? '/' + editing.id : ''), editing ? 'PUT' : 'POST', {
    title: f.title.value, price: +f.price.value, sale_price: +f.sale_price.value || null,
    categories: split(f.categories.value), colors: split(f.colors.value), sizes: split(f.sizes.value),
    images: images.length ? images : editing?.images, in_stock: f.in_stock.checked });
  reset(); await load(); msg('সেভ হয়েছে');
};
$('#out').onclick = async () => { await call('/api/admin/logout', 'POST'); location.reload(); };
load().catch(() => {});
