// পুরোনো অ্যাডমিন প্যানেলের জন্য: Supabase-এর বদলে Cloudflare (D1 + R2)
(() => {
  const call = async (path, body, type = 'application/json') => {
    try {
      const r = await fetch('/api/admin/' + path, body === undefined ? {} : { method: 'POST', headers: { 'Content-Type': type }, body: type === 'application/json' ? JSON.stringify(body) : body });
      const data = await r.json();
      return r.ok ? { data, error: null } : { data: null, error: { message: data.error } };
    } catch (e) { return { data: null, error: { message: e.message } }; }
  };
  const from = table => {
    const q = { table, action: 'select', filters: [], order: [] };
    let single = false;
    const b = {
      select() { return b; },
      insert(v) { q.action = 'insert'; q.values = v; return b; },
      update(v) { q.action = 'update'; q.values = v; return b; },
      upsert(v) { q.action = 'upsert'; q.values = v; return b; },
      delete() { q.action = 'delete'; return b; },
      eq(c, v) { q.filters.push([c, v]); return b; },
      order(c, o) { q.order.push([c, o?.ascending !== false]); return b; },
      limit(n) { q.limit = n; return b; },
      maybeSingle() { single = true; return b; },
      then(ok, no) { return call('db', q).then(r => (single && r.data ? { ...r, data: r.data[0] || null } : r)).then(ok, no); }
    };
    return b;
  };
  const uploaded = {};
  const session = async () => (await call('me')).data?.user || null;
  window.supabase = { createClient: () => ({
    from,
    rpc: async () => ({ data: !!(await session()), error: null }),
    auth: {
      getSession: async () => { const user = await session(); return { data: { session: user && { user } }, error: null }; },
      signInWithPassword: async c => { const r = await call('login', c); if (r.error) return { data: {}, error: r.error }; const user = await session(); return { data: { user, session: { user } }, error: null }; },
      signOut: () => call('logout', {})
    },
    storage: { from: () => ({
      upload: async (path, file) => { const r = await call('upload', file, file.type); if (!r.error) uploaded[path] = r.data.url; return r; },
      getPublicUrl: path => ({ data: { publicUrl: uploaded[path] && location.origin + uploaded[path] } }),
      remove: async paths => {
        const keys = (Array.isArray(paths) ? paths : []).map(p => String(p || '').split('/').pop()).filter(Boolean);
        return keys.length ? call('media/delete', { keys }) : { data: { deleted: [] }, error: null };
      }
    }) }
  }) };
})();
