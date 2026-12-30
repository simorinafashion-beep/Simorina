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
