// D1 স্টক ও কুপন হেল্পার (পুরোনো PostgreSQL ট্রিগারগুলোর বদলে Cloudflare Workers-এ কাজ করে)
export const SOLD_STATUSES = new Set(['Confirmed', 'Shipped', 'Delivered']);

export function safeJsonParse(raw, fallback) {
  if (raw === null || raw === undefined) return fallback;
  if (typeof raw !== 'string') return raw;
  try { return JSON.parse(raw); } catch { return fallback; }
}

const stockColCache = new WeakMap();

export async function ensureStockTakenColumn(env) {
  const db = env.DB;
  if (stockColCache.get(db)) return true;
  try {
    const info = (await db.prepare('PRAGMA table_info(orders)').all()).results || [];
    if (info.some(c => c.name === 'stock_taken')) {
      stockColCache.set(db, true);
      return true;
    }
    await db.prepare('ALTER TABLE orders ADD COLUMN stock_taken INTEGER NOT NULL DEFAULT 0').run();
    stockColCache.set(db, true);
    return true;
  } catch (e) {
    // Concurrent isolate may have already added the column
    try {
      const info = (await db.prepare('PRAGMA table_info(orders)').all()).results || [];
      if (info.some(c => c.name === 'stock_taken')) {
        stockColCache.set(db, true);
        return true;
      }
    } catch {}
    console.error(JSON.stringify({ message: 'ensureStockTakenColumn failed', error: e?.message || String(e) }));
    return false;
  }
}

async function resolveProductId(db, item) {
  if (item?.product_id) {
    const row = await db.prepare('SELECT id FROM products WHERE id=?').bind(String(item.product_id)).first();
    if (row) return row.id;
  }
  const name = item?.title || item?.name;
  if (name) {
    const row = await db.prepare('SELECT id FROM products WHERE title=? LIMIT 1').bind(String(name)).first();
    if (row) return row.id;
  }
  return null;
}

/**
 * Check if all items with tracked stock_qty have enough inventory.
 * Returns { ok: true } or { ok: false, error: string }.
 */
export async function checkStockAvailable(db, items) {
  if (!Array.isArray(items)) return { ok: true };
  const needed = new Map();
  const names = new Map();
  for (const item of items) {
    const pid = await resolveProductId(db, item);
    if (!pid) continue;
    const qty = Number(item?.qty ?? item?.quantity ?? 1);
    if (!Number.isFinite(qty) || qty <= 0) continue;
    needed.set(pid, (needed.get(pid) || 0) + Math.floor(qty));
    names.set(pid, item?.name || item?.title || pid);
  }
  for (const [pid, qty] of needed) {
    const priv = await db.prepare('SELECT stock_qty FROM product_private WHERE product_id=?').bind(pid).first();
    if (priv && priv.stock_qty !== null && priv.stock_qty !== undefined && Number(priv.stock_qty) < qty) {
      return { ok: false, error: `স্টক যথেষ্ট নেই: ${names.get(pid)} (আছে ${priv.stock_qty} টি)` };
    }
  }
  return { ok: true };
}

/**
 * Adjust tracked stock_qty for order items.
 * dir = -1 to deduct stock, dir = +1 to restore stock.
 * Uses conditional UPDATE on deduction and rolls back partial deductions on failure.
 */
export async function moveStock(db, items, dir) {
  if (!Array.isArray(items) || (dir !== -1 && dir !== 1)) return { ok: true };
  const applied = [];
  for (const item of items) {
    const qty = Math.floor(Number(item?.qty ?? item?.quantity ?? 1));
    if (!Number.isFinite(qty) || qty <= 0) continue;
    const pid = await resolveProductId(db, item);
    if (!pid) continue;

    const priv = await db.prepare('SELECT stock_qty FROM product_private WHERE product_id=?').bind(pid).first();
    if (!priv || priv.stock_qty === null || priv.stock_qty === undefined) continue;

    if (dir < 0) {
      const res = await db.prepare(
        'UPDATE product_private SET stock_qty = stock_qty - ? WHERE product_id = ? AND stock_qty IS NOT NULL AND stock_qty >= ?'
      ).bind(qty, pid, qty).run();
      if (!res.meta.changes) {
        // Roll back previously deducted items in this call
        for (const prev of applied) {
          await db.prepare('UPDATE product_private SET stock_qty = stock_qty + ? WHERE product_id = ? AND stock_qty IS NOT NULL')
            .bind(prev.qty, prev.pid).run();
          if (prev.disabledInStock) {
            await db.prepare('UPDATE products SET in_stock = 1 WHERE id = ?').bind(prev.pid).run();
          }
        }
        const cur = await db.prepare('SELECT stock_qty FROM product_private WHERE product_id=?').bind(pid).first();
        return { ok: false, error: `স্টক যথেষ্ট নেই: ${item?.name || item?.title || pid} (আছে ${cur?.stock_qty ?? 0} টি)` };
      }
      const after = await db.prepare('SELECT stock_qty FROM product_private WHERE product_id=?').bind(pid).first();
      let disabledInStock = false;
      if (after && Number(after.stock_qty) <= 0) {
        const up = await db.prepare('UPDATE products SET in_stock = 0 WHERE id = ? AND in_stock = 1').bind(pid).run();
        disabledInStock = !!up.meta.changes;
      }
      applied.push({ pid, qty, disabledInStock });
    } else {
      const before = Number(priv.stock_qty);
      await db.prepare('UPDATE product_private SET stock_qty = stock_qty + ? WHERE product_id = ? AND stock_qty IS NOT NULL')
        .bind(qty, pid).run();
      if (before <= 0) {
        await db.prepare('UPDATE products SET in_stock = 1 WHERE id = ?').bind(pid).run();
      }
    }
  }
  return { ok: true };
}

export async function adjustCouponUsage(db, code, delta) {
  if (!code || !delta) return;
  const clean = String(code).trim().toUpperCase();
  if (delta < 0) {
    await db.prepare('UPDATE coupons SET used_count = MAX(used_count - ?, 0) WHERE code = ?').bind(Math.abs(delta), clean).run();
  } else {
    await db.prepare('UPDATE coupons SET used_count = used_count + ? WHERE code = ?').bind(delta, clean).run();
  }
}

export function sameItems(a, b) {
  return JSON.stringify(safeJsonParse(a, [])) === JSON.stringify(safeJsonParse(b, []));
}

/**
 * Reconcile stock and coupon usage when an existing order is updated.
 * Returns { ok: true, stock_taken: 0|1 } or { ok: false, error: string }.
 */
export async function reconcileOrderUpdate(env, oldOrder, newStatus, newItemsRaw) {
  const db = env.DB;
  const hasCol = await ensureStockTakenColumn(env);
  const oldTaken = hasCol ? !!oldOrder.stock_taken : SOLD_STATUSES.has(oldOrder.status);
  const oldItems = safeJsonParse(oldOrder.items, []);
  const newItems = newItemsRaw !== undefined ? safeJsonParse(newItemsRaw, []) : oldItems;
  const itemsChanged = newItemsRaw !== undefined && !sameItems(oldItems, newItems);

  const oldSold = SOLD_STATUSES.has(oldOrder.status);
  const newSold = SOLD_STATUSES.has(newStatus);
  let nextTaken = oldTaken;

  if (oldTaken && (!newSold || itemsChanged)) {
    await moveStock(db, oldItems, 1);
    nextTaken = false;
  }
  if (!nextTaken && newSold && (oldTaken || !oldSold)) {
    const res = await moveStock(db, newItems, -1);
    if (!res.ok) {
      // Restore previous deduction if we just reverted it above
      if (oldTaken && itemsChanged) {
        await moveStock(db, oldItems, -1);
      }
      return res;
    }
    nextTaken = true;
  }

  const oldCancelled = oldOrder.status === 'Cancelled';
  const newCancelled = newStatus === 'Cancelled';
  if (!oldOrder.manual && oldOrder.coupon_code && oldCancelled !== newCancelled) {
    await adjustCouponUsage(db, oldOrder.coupon_code, newCancelled ? -1 : 1);
  }

  return { ok: true, stock_taken: nextTaken ? 1 : 0 };
}

/**
 * Restore stock and pending coupon usage when an order is deleted.
 */
export async function reconcileOrderDelete(env, oldOrder) {
  const db = env.DB;
  const hasCol = await ensureStockTakenColumn(env);
  const wasTaken = hasCol ? !!oldOrder.stock_taken : SOLD_STATUSES.has(oldOrder.status);
  if (wasTaken) {
    await moveStock(db, safeJsonParse(oldOrder.items, []), 1);
  }
  if (oldOrder.status === 'Pending' && !oldOrder.manual && oldOrder.coupon_code) {
    await adjustCouponUsage(db, oldOrder.coupon_code, -1);
  }
}
