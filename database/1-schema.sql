-- SIMORINA FASHION: পুরো ডাটাবেজ স্ট্রাকচার (লাইভ Supabase থেকে নেওয়া, 2026-12-30)
-- নতুন, ফাঁকা Supabase প্রজেক্টের SQL Editor-এ একবার চালাতে হবে।
set check_function_bodies = off;

create table public.reviews (
  id uuid default gen_random_uuid() not null,
  name text not null,
  role text default ''::text not null,
  rating integer not null,
  comment text not null,
  is_approved boolean default false not null,
  created_at timestamp with time zone default now() not null,
  product_id text
);
create table public.admins (
  user_id uuid not null
);
create table public.site_settings (
  id integer default 1 not null,
  data jsonb default '{}'::jsonb not null
);
create table public.orders (
  id uuid default gen_random_uuid() not null,
  order_code text not null,
  customer_name text not null,
  phone text not null,
  address text not null,
  delivery_area text not null,
  items jsonb not null,
  subtotal integer not null,
  delivery_charge integer not null,
  total integer not null,
  status text default 'Pending'::text not null,
  created_at timestamp with time zone default now() not null,
  user_id uuid default auth.uid(),
  manual boolean default false not null,
  coupon_code text,
  discount integer default 0 not null
);
create table public.blog_posts (
  id uuid default gen_random_uuid() not null,
  title text not null,
  body text not null,
  image_url text default ''::text not null,
  is_published boolean default true not null,
  created_at timestamp with time zone default now() not null
);
create table public.products (
  id text default (gen_random_uuid())::text not null,
  title text not null,
  price integer not null,
  sale_price integer,
  fabric text default ''::text not null,
  work text default ''::text not null,
  categories text[] default '{}'::text[] not null,
  colors text[] default '{}'::text[] not null,
  sizes text[] default '{Unstitched,S,M,L,XL}'::text[] not null,
  images text[] not null,
  in_stock boolean default true not null,
  created_at timestamp with time zone default now() not null,
  sku text default ''::text not null,
  salwar text default ''::text not null,
  dupatta text default ''::text not null,
  details text default ''::text not null,
  gender text default 'women'::text not null,
  stitching text default 'unstitched'::text not null
);
create table public.order_meta (
  order_id uuid not null,
  courier text default ''::text not null,
  notes text default ''::text not null
);
create table public.order_returns (
  order_id uuid not null,
  refund integer default 0 not null,
  note text default ''::text not null,
  created_at timestamp with time zone default now() not null
);
create table public.product_private (
  product_id text not null,
  cost_price numeric,
  stock_qty integer
);
create table public.activity_logs (
  id bigint generated always as identity not null,
  actor text default ''::text not null,
  action text not null,
  table_name text not null,
  item text default ''::text not null,
  created_at timestamp with time zone default now() not null
);
create table public.hero_banners (
  id uuid default gen_random_uuid() not null,
  eyebrow text default 'New Collection'::text not null,
  headline text default ''::text not null,
  subheadline text default ''::text not null,
  cta_label text default 'Shop Now'::text not null,
  cta_link text default '#products'::text not null,
  image_url text not null,
  is_active boolean default true not null,
  sort_order integer default 0 not null,
  created_at timestamp with time zone default now() not null
);
create table public.coupons (
  id uuid default gen_random_uuid() not null,
  code text not null,
  discount_type text default 'percent'::text not null,
  discount_value numeric not null,
  min_order integer default 0 not null,
  max_uses integer,
  used_count integer default 0 not null,
  expiry_date date,
  active boolean default true not null,
  created_at timestamp with time zone default now() not null
);
alter table public.activity_logs add constraint activity_logs_pkey PRIMARY KEY (id);
alter table public.admins add constraint admins_pkey PRIMARY KEY (user_id);
alter table public.blog_posts add constraint blog_posts_pkey PRIMARY KEY (id);
alter table public.coupons add constraint coupons_code_key UNIQUE (code);
alter table public.coupons add constraint coupons_pkey PRIMARY KEY (id);
alter table public.hero_banners add constraint hero_banners_pkey PRIMARY KEY (id);
alter table public.order_meta add constraint order_meta_pkey PRIMARY KEY (order_id);
alter table public.order_returns add constraint order_returns_pkey PRIMARY KEY (order_id);
alter table public.orders add constraint orders_order_code_key UNIQUE (order_code);
alter table public.orders add constraint orders_pkey PRIMARY KEY (id);
alter table public.product_private add constraint product_private_pkey PRIMARY KEY (product_id);
alter table public.products add constraint products_pkey PRIMARY KEY (id);
alter table public.reviews add constraint reviews_pkey PRIMARY KEY (id);
alter table public.site_settings add constraint site_settings_pkey PRIMARY KEY (id);
alter table public.blog_posts add constraint blog_posts_body_check CHECK (((char_length(body) >= 1) AND (char_length(body) <= 20000)));
alter table public.blog_posts add constraint blog_posts_image_url_check CHECK (((image_url = ''::text) OR (image_url ~ '^(https://|assets/)'::text)));
alter table public.blog_posts add constraint blog_posts_title_check CHECK (((char_length(btrim(title)) >= 1) AND (char_length(btrim(title)) <= 160)));
alter table public.coupons add constraint coupons_check CHECK (((discount_type <> 'percent'::text) OR (discount_value <= (100)::numeric)));
alter table public.coupons add constraint coupons_code_check CHECK (((code = upper(btrim(code))) AND ((char_length(code) >= 3) AND (char_length(code) <= 30))));
alter table public.coupons add constraint coupons_discount_type_check CHECK ((discount_type = ANY (ARRAY['percent'::text, 'fixed'::text])));
alter table public.coupons add constraint coupons_discount_value_check CHECK ((discount_value > (0)::numeric));
alter table public.coupons add constraint coupons_max_uses_check CHECK ((max_uses > 0));
alter table public.coupons add constraint coupons_min_order_check CHECK ((min_order >= 0));
alter table public.hero_banners add constraint hero_banners_cta_label_check CHECK ((char_length(cta_label) <= 60));
alter table public.hero_banners add constraint hero_banners_headline_check CHECK ((char_length(headline) <= 120));
alter table public.hero_banners add constraint hero_banners_image_url_check CHECK ((image_url ~ '^(https://|assets/)'::text));
alter table public.hero_banners add constraint hero_banners_subheadline_check CHECK ((char_length(subheadline) <= 300));
alter table public.order_meta add constraint order_meta_notes_check CHECK ((char_length(notes) <= 2000));
alter table public.order_returns add constraint order_returns_note_check CHECK ((char_length(note) <= 2000));
alter table public.order_returns add constraint order_returns_refund_check CHECK ((refund >= 0));
alter table public.orders add constraint orders_address_check CHECK (((char_length(address) >= 8) AND (char_length(address) <= 400)));
alter table public.orders add constraint orders_customer_name_check CHECK (((char_length(customer_name) >= 2) AND (char_length(customer_name) <= 80)));
alter table public.orders add constraint orders_delivery_area_check CHECK ((delivery_area = ANY (ARRAY['inside'::text, 'outside'::text])));
alter table public.orders add constraint orders_order_code_check CHECK ((order_code ~ '^#ORD-[A-Z0-9]{4}$'::text));
alter table public.orders add constraint orders_phone_check CHECK ((phone ~ '^01[3-9][0-9]{8}$'::text));
alter table public.orders add constraint orders_status_check CHECK ((status = ANY (ARRAY['Pending'::text, 'Confirmed'::text, 'Shipped'::text, 'Delivered'::text, 'Cancelled'::text])));
alter table public.product_private add constraint product_private_cost_price_check CHECK ((cost_price >= (0)::numeric));
alter table public.product_private add constraint product_private_stock_qty_check CHECK ((stock_qty >= 0));
alter table public.products add constraint products_check CHECK (((sale_price > 0) AND (sale_price < price)));
alter table public.products add constraint products_details_check CHECK ((char_length(details) <= 3000));
alter table public.products add constraint products_gender_check CHECK ((gender = ANY (ARRAY['women'::text, 'kids'::text])));
alter table public.products add constraint products_images_check CHECK ((cardinality(images) > 0));
alter table public.products add constraint products_price_check CHECK ((price > 0));
alter table public.products add constraint products_stitching_check CHECK ((stitching = ANY (ARRAY['unstitched'::text, 'stitched'::text, 'both'::text])));
alter table public.reviews add constraint reviews_comment_check CHECK (((char_length(btrim(comment)) >= 5) AND (char_length(btrim(comment)) <= 600)));
alter table public.reviews add constraint reviews_name_check CHECK (((char_length(btrim(name)) >= 2) AND (char_length(btrim(name)) <= 60)));
alter table public.reviews add constraint reviews_rating_check CHECK (((rating >= 1) AND (rating <= 5)));
alter table public.reviews add constraint reviews_role_check CHECK ((char_length(role) <= 60));
alter table public.site_settings add constraint site_settings_id_check CHECK ((id = 1));
alter table public.admins add constraint admins_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table public.order_meta add constraint order_meta_order_id_fkey FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE;
alter table public.order_returns add constraint order_returns_order_id_fkey FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE;
alter table public.orders add constraint orders_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE SET NULL;
alter table public.product_private add constraint product_private_product_id_fkey FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE;
alter table public.reviews add constraint reviews_product_id_fkey FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL;
CREATE INDEX reviews_product_id_idx ON public.reviews USING btree (product_id);
CREATE INDEX orders_user_id_idx ON public.orders USING btree (user_id);
CREATE UNIQUE INDEX products_sku_unique ON public.products USING btree (sku) WHERE (sku <> ''::text);

CREATE OR REPLACE FUNCTION public.coupon_discount(p_code text, p_subtotal integer)
 RETURNS integer
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select least(p_subtotal, floor(case c.discount_type when 'percent' then p_subtotal * c.discount_value / 100 else c.discount_value end)::int)
  from public.coupons c
  where c.code = upper(btrim(p_code)) and c.active and p_subtotal >= c.min_order
    and (c.expiry_date is null or c.expiry_date >= (now() at time zone 'Asia/Dhaka')::date)
    and (c.max_uses is null or c.used_count < c.max_uses)
$function$
;
CREATE OR REPLACE FUNCTION public.is_admin()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$ select exists (select 1 from public.admins where user_id = auth.uid()) $function$
;
CREATE OR REPLACE FUNCTION public.log_admin_action()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare r jsonb := to_jsonb(case when tg_op = 'DELETE' then old else new end);
begin
  if public.is_admin() then
    insert into public.activity_logs (actor, action, table_name, item)
    values (coalesce(auth.jwt()->>'email', ''), tg_op, tg_table_name,
      left(coalesce(r->>'order_code', r->>'title', r->>'code', r->>'name', r->>'headline', r->>'id', ''), 160));
  end if;
  return null;
end $function$
;
CREATE OR REPLACE FUNCTION public.price_order()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare item jsonb; p public.products; n int; clean jsonb := '[]'; sum int := 0; cfg jsonb; d int;
begin
  if new.manual and public.is_admin() then
    new.user_id := null;
    return new;
  end if;
  new.manual := false;
  if jsonb_typeof(new.items) <> 'array' or jsonb_array_length(new.items) not between 1 and 30 then
    raise exception 'invalid items';
  end if;
  for item in select * from jsonb_array_elements(new.items) loop
    select * into p from public.products where id = item->>'product_id' and in_stock;
    if not found then raise exception 'product unavailable'; end if;
    n := (item->>'qty')::int;
    if n is null or n not between 1 and 20
       or not coalesce(item->>'size' = any(p.sizes), false)
       or not coalesce(item->>'color' = any(p.colors), false) then
      raise exception 'invalid item';
    end if;
    sum := sum + coalesce(p.sale_price, p.price) * n;
    clean := clean || jsonb_build_object('product_id', p.id, 'sku', p.sku, 'name', p.title, 'size', item->>'size',
      'color', item->>'color', 'qty', n, 'price', coalesce(p.sale_price, p.price));
  end loop;
  new.items := clean;
  new.subtotal := sum;
  select data->'settings' into cfg from public.site_settings where id = 1;
  new.delivery_charge := case new.delivery_area
    when 'inside' then coalesce((cfg->>'feeInside')::int, 80)
    else coalesce((cfg->>'feeOutside')::int, 150) end;
  new.user_id := auth.uid();
  new.discount := 0;
  new.coupon_code := nullif(upper(btrim(new.coupon_code)), '');
  if new.coupon_code is not null then
    d := public.coupon_discount(new.coupon_code, sum);
    if d is null then raise exception 'invalid coupon'; end if;
    update public.coupons set used_count = used_count + 1
      where code = new.coupon_code and (max_uses is null or used_count < max_uses);
    if not found then raise exception 'invalid coupon'; end if;
    new.discount := d;
  end if;
  new.total := sum - new.discount + new.delivery_charge;
  new.status := 'Pending';
  new.created_at := now();
  return new;
end $function$
;
CREATE TRIGGER price_order BEFORE INSERT ON public.orders FOR EACH ROW EXECUTE FUNCTION price_order();
CREATE TRIGGER log_admin_action AFTER INSERT OR DELETE OR UPDATE ON public.products FOR EACH ROW EXECUTE FUNCTION log_admin_action();
CREATE TRIGGER log_admin_action AFTER INSERT OR DELETE OR UPDATE ON public.orders FOR EACH ROW EXECUTE FUNCTION log_admin_action();
CREATE TRIGGER log_admin_action AFTER INSERT OR DELETE OR UPDATE ON public.hero_banners FOR EACH ROW EXECUTE FUNCTION log_admin_action();
CREATE TRIGGER log_admin_action AFTER INSERT OR DELETE OR UPDATE ON public.coupons FOR EACH ROW EXECUTE FUNCTION log_admin_action();
CREATE TRIGGER log_admin_action AFTER INSERT OR DELETE OR UPDATE ON public.blog_posts FOR EACH ROW EXECUTE FUNCTION log_admin_action();
CREATE TRIGGER log_admin_action AFTER INSERT OR DELETE OR UPDATE ON public.reviews FOR EACH ROW EXECUTE FUNCTION log_admin_action();

alter table public.reviews enable row level security;
alter table public.admins enable row level security;
alter table public.site_settings enable row level security;
alter table public.orders enable row level security;
alter table public.blog_posts enable row level security;
alter table public.products enable row level security;
alter table public.order_meta enable row level security;
alter table public.order_returns enable row level security;
alter table public.product_private enable row level security;
alter table public.activity_logs enable row level security;
alter table public.hero_banners enable row level security;
alter table public.coupons enable row level security;

-- স্টোরেজ বাকেট (ছবি)
insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types) values ('product-images','product-images',true,null,null) on conflict (id) do nothing;
insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types) values ('hero-banners','hero-banners',true,5242880,array['image/jpeg','image/png','image/webp']) on conflict (id) do nothing;

-- নিরাপত্তা পলিসি
create policy "anyone reads settings" on public.site_settings for select to public using (true);
create policy "admin adds settings" on public.site_settings for insert to authenticated with check (is_admin());
create policy "admin edits settings" on public.site_settings for update to authenticated using (is_admin()) with check (is_admin());
create policy "anyone reads products" on public.products for select to public using (true);
create policy "admin adds products" on public.products for insert to authenticated with check (is_admin());
create policy "admin edits products" on public.products for update to authenticated using (is_admin()) with check (is_admin());
create policy "admin deletes products" on public.products for delete to authenticated using (is_admin());
create policy "admin reads orders" on public.orders for select to authenticated using (is_admin());
create policy "anyone places orders" on public.orders for insert to anon,authenticated with check (((status = 'Pending'::text) AND ((user_id IS NULL) OR (user_id = auth.uid()))));
create policy "admin updates orders" on public.orders for update to authenticated using (is_admin()) with check (is_admin());
create policy "admin uploads images" on storage.objects for insert to authenticated with check (((bucket_id = 'product-images'::text) AND is_admin()));
create policy "admin reads images" on storage.objects for select to authenticated using (((bucket_id = 'product-images'::text) AND is_admin()));
create policy "admin deletes images" on storage.objects for delete to authenticated using (((bucket_id = 'product-images'::text) AND is_admin()));
create policy "anyone reads active banners" on public.hero_banners for select to public using ((is_active OR is_admin()));
create policy "admin adds banners" on public.hero_banners for insert to authenticated with check (is_admin());
create policy "admin edits banners" on public.hero_banners for update to authenticated using (is_admin()) with check (is_admin());
create policy "admin deletes banners" on public.hero_banners for delete to authenticated using (is_admin());
create policy "admin uploads banner images" on storage.objects for insert to authenticated with check (((bucket_id = 'hero-banners'::text) AND is_admin()));
create policy "admin reads banner images" on storage.objects for select to authenticated using (((bucket_id = 'hero-banners'::text) AND is_admin()));
create policy "admin deletes banner images" on storage.objects for delete to authenticated using (((bucket_id = 'hero-banners'::text) AND is_admin()));
create policy "read approved reviews" on public.reviews for select to public using ((is_approved OR is_admin()));
create policy "anyone sends a review" on public.reviews for insert to anon,authenticated with check ((is_approved = false));
create policy "admin updates reviews" on public.reviews for update to authenticated using (is_admin()) with check (is_admin());
create policy "admin deletes reviews" on public.reviews for delete to authenticated using (is_admin());
create policy "read published posts" on public.blog_posts for select to public using ((is_published OR is_admin()));
create policy "admin adds posts" on public.blog_posts for insert to authenticated with check (is_admin());
create policy "admin updates posts" on public.blog_posts for update to authenticated using (is_admin()) with check (is_admin());
create policy "admin deletes posts" on public.blog_posts for delete to authenticated using (is_admin());
create policy "customers read own orders" on public.orders for select to authenticated using ((user_id = auth.uid()));
create policy "admin only" on public.product_private for all to authenticated using (is_admin()) with check (is_admin());
create policy "admin only" on public.order_meta for all to authenticated using (is_admin()) with check (is_admin());
create policy "admin only" on public.order_returns for all to authenticated using (is_admin()) with check (is_admin());
create policy "admin only" on public.coupons for all to authenticated using (is_admin()) with check (is_admin());
create policy "admin reads logs" on public.activity_logs for select to authenticated using (is_admin());
create policy "admin adds manual orders" on public.orders for insert to authenticated with check (is_admin());
create policy "admin deletes orders" on public.orders for delete to authenticated using (is_admin());

-- অনুমতি
revoke all on public.reviews from anon, authenticated;
revoke all on public.admins from anon, authenticated;
revoke all on public.site_settings from anon, authenticated;
revoke all on public.orders from anon, authenticated;
revoke all on public.blog_posts from anon, authenticated;
revoke all on public.products from anon, authenticated;
revoke all on public.order_meta from anon, authenticated;
revoke all on public.order_returns from anon, authenticated;
revoke all on public.product_private from anon, authenticated;
revoke all on public.activity_logs from anon, authenticated;
revoke all on public.hero_banners from anon, authenticated;
revoke all on public.coupons from anon, authenticated;
grant select on public.activity_logs to authenticated;
grant truncate,trigger,references on public.admins to anon;
grant references,truncate,trigger on public.admins to authenticated;
grant select on public.blog_posts to anon;
grant insert,select,update,delete on public.blog_posts to authenticated;
grant insert,delete,update,select on public.coupons to authenticated;
grant trigger,truncate,references,select on public.hero_banners to anon;
grant trigger,truncate,delete,update,select,insert,references on public.hero_banners to authenticated;
grant select,delete,update,insert on public.order_meta to authenticated;
grant update,select,insert,delete on public.order_returns to authenticated;
grant references,truncate,insert,trigger on public.orders to anon;
grant references,insert,select,update,delete,truncate,trigger on public.orders to authenticated;
grant insert,select,update,delete on public.product_private to authenticated;
grant references,truncate,select,trigger on public.products to anon;
grant trigger,references,truncate,delete,update,select,insert on public.products to authenticated;
grant select on public.reviews to anon;
grant select,delete on public.reviews to authenticated;
grant truncate,select,trigger,references on public.site_settings to anon;
grant trigger,truncate,references,update,select,insert on public.site_settings to authenticated;
grant insert (comment, name, product_id, rating, role) on public.reviews to anon;
grant insert (comment, name, product_id, rating, role) on public.reviews to authenticated;
grant update (is_approved) on public.reviews to authenticated;
revoke all on function public.coupon_discount(text,integer) from public, anon, authenticated;
grant execute on function public.coupon_discount(text,integer) to anon;
grant execute on function public.coupon_discount(text,integer) to authenticated;
revoke all on function public.log_admin_action() from public, anon, authenticated;
