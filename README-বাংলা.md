# SIMORINA FASHION — Cloudflare সংস্করণ

ডাটাবেজ, লগইন ও আপলোড করা ছবি আগের Supabase-এই থাকবে। শুধু হোস্টিং বদলাবে।
নতুন সাইট পুরো যাচাই না হওয়া পর্যন্ত Vercel বন্ধ করবেন না।

## ১. ডাটাবেজ আপডেট (একবার)
Supabase → SQL Editor → `database/4-stock-and-order-limit.sql` ফাইলের সব লেখা পেস্ট করে Run দিন।
- অর্ডার Confirmed করলে স্টক কমবে, Cancel করলে ফেরত আসবে (যে প্রোডাক্টে "স্টক সংখ্যা" দেওয়া আছে)।
- আগে থেকে Confirmed থাকা অর্ডারের স্টক হিসাব করা হবে না।
- রিটার্ন হলে স্টক আগের মতোই হাতে বাড়াবেন।
- এক ফোন নম্বর থেকে ঘণ্টায় সর্বোচ্চ ৩টি অনলাইন অর্ডার।
- `1-schema.sql` চালাবেন না (ওটা শুধু নতুন ফাঁকা ডাটাবেজের জন্য)।

## ২. GitHub
একটি **নতুন** repository খুলুন। জিপ খুলে `simorina-cloudflare` ফোল্ডারের ভেতরের সবকিছু আপলোড করুন
(`public`, `src`, `database` ফোল্ডারসহ; `wrangler.jsonc` যেন সবার ওপরের স্তরে থাকে)।

## ৩. Cloudflare
1. Workers & Pages → Create → GitHub repository import করুন।
2. Project name: `simorina` (wrangler.jsonc-এর name-এর সাথে মিল থাকতে হবে)।
3. Build command ফাঁকা রাখুন। Deploy command: `npx wrangler deploy`
4. Deploy শেষে `workers.dev` লিংকে সাইট দেখুন।
5. Worker → Settings → Domains & Routes → Add → Custom Domain → আপনার ডোমেইন।
   (ডোমেইনটি আগে Cloudflare অ্যাকাউন্টে যোগ থাকতে হবে।)

## ৪. Supabase-এ নতুন ঠিকানা দিন
Authentication → URL Configuration:
- Site URL: `https://আপনার-ডোমেইন`
- Redirect URLs: `https://আপনার-ডোমেইন/account`

## ৫. যাচাই
টেস্ট অর্ডার দিন → অ্যাডমিনে দেখুন → Confirmed করে স্টক মিলান → Cancel করুন।
ছবিসহ একটি প্রোডাক্ট যোগ করুন, তারপর তার লিংক WhatsApp-এ পাঠিয়ে প্রিভিউ দেখুন।

## নিজের লিংক বসানো
`public/script.js`-এর ওপরে `facebook`, `instagram`, `messenger` ঘরে লিংক দিন। খালি থাকলে বাটন দেখাবে না।

**`PHONE_DOMAIN` লাইনটি বদলাবেন না।** ওতে পুরনো vercel ঠিকানা আছে, কিন্তু বদলালে মোবাইল নম্বরে খোলা অ্যাকাউন্টে লগইন হবে না।
