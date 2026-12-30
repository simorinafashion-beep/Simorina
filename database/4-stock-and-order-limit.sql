-- Supabase → SQL Editor-এ পুরোটা একবার চালান (আবার চালালেও সমস্যা নেই)।
-- ১) অর্ডার Confirmed/Shipped/Delivered হলে স্টক কমবে, Cancel/Delete/Pending করলে ফেরত আসবে
-- ২) Cancel করা বা Delete করা Pending অর্ডারের কুপন ব্যবহার ফেরত আসবে
-- ৩) একই ফোন নম্বর থেকে ১ ঘণ্টায় ৩টির বেশি অনলাইন অর্ডার নেবে না
begin;

alter table public.orders add column if not exists stock_taken boolean not null default false;

create or replace function public.move_stock(p_items jsonb, p_dir int)
returns void language plpgsql security definer set search_path to '' as $$
declare item jsonb; pid text; have int; n int;
begin
  if jsonb_typeof(p_items) <> 'array' then return; end if;
  for item in select * from jsonb_array_elements(p_items) loop
    n := coalesce((item->>'qty')::int, 1);
    select id into pid from public.products
      where id = item->>'product_id' or (item->>'product_id' is null and title = item->>'name') limit 1;
    if pid is null then continue; end if;
    select stock_qty into have from public.product_private where product_id = pid for update;
    if have is null then continue; end if;  -- স্টক সংখ্যা না দিলে হিসাব হবে না
    if p_dir < 0 and have < n then
      raise exception 'স্টক যথেষ্ট নেই: % (আছে % টি)', item->>'name', have;
    end if;
    update public.product_private set stock_qty = have + p_dir * n where product_id = pid;
    if p_dir < 0 and have = n then update public.products set in_stock = false where id = pid; end if;
    if p_dir > 0 and have = 0 then update public.products set in_stock = true where id = pid; end if;
  end loop;
end $$;
revoke all on function public.move_stock(jsonb, int) from public, anon, authenticated;

create or replace function public.order_stock()
returns trigger language plpgsql security definer set search_path to '' as $$
declare sold text[] := array['Confirmed','Shipped','Delivered'];
begin
  if tg_op = 'DELETE' then
    if old.stock_taken then perform public.move_stock(old.items, 1); end if;
    if old.status = 'Pending' and not old.manual and old.coupon_code is not null then
      update public.coupons set used_count = greatest(used_count - 1, 0) where code = old.coupon_code;
    end if;
    return old;
  end if;

  if tg_op = 'INSERT' then
    new.stock_taken := false;
    if new.status = any(sold) then perform public.move_stock(new.items, -1); new.stock_taken := true; end if;
    return new;
  end if;

  new.stock_taken := old.stock_taken;
  if old.stock_taken and (not new.status = any(sold) or new.items is distinct from old.items) then
    perform public.move_stock(old.items, 1); new.stock_taken := false;
  end if;
  if not new.stock_taken and new.status = any(sold) and (old.stock_taken or not old.status = any(sold)) then
    perform public.move_stock(new.items, -1); new.stock_taken := true;
  end if;
  if not old.manual and old.coupon_code is not null and (old.status = 'Cancelled') <> (new.status = 'Cancelled') then
    update public.coupons set used_count = greatest(used_count + case when new.status = 'Cancelled' then -1 else 1 end, 0)
      where code = old.coupon_code;
  end if;
  return new;
end $$;
revoke all on function public.order_stock() from public, anon, authenticated;

drop trigger if exists stock_orders on public.orders;
create trigger stock_orders before insert or update or delete on public.orders
  for each row execute function public.order_stock();

create or replace function public.limit_orders()
returns trigger language plpgsql security definer set search_path to '' as $$
begin
  if new.manual and public.is_admin() then return new; end if;
  if (select count(*) from public.orders
        where phone = new.phone and not manual and created_at > now() - interval '1 hour') >= 3 then
    raise exception 'too many orders';
  end if;
  return new;
end $$;
revoke all on function public.limit_orders() from public, anon, authenticated;

drop trigger if exists limit_orders on public.orders;
create trigger limit_orders before insert on public.orders
  for each row execute function public.limit_orders();

commit;
