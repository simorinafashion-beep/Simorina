# SIMORINA FASHION — Cloudflare সংস্করণ

এই সাইটটি পুরোপুরি **Cloudflare Workers + D1 (SQLite) + R2 (Images)**-এ চলে।

## ১. ডাটাবেস স্কিমা
Cloudflare D1 (`simorina-db`) স্কিমা আছে `database/d1-schema.sql` ফাইলে।
- অর্ডার `Confirmed`/`Shipped`/`Delivered` হলে স্টক কমে, `Cancelled` বা ডিলিট হলে ফেরত আসে (`src/stock.js`)।
- একই ফোন নম্বর থেকে ঘণ্টায় সর্বোচ্চ ৩টি অনলাইন অর্ডার নেওয়া হয়।

## ২. GitHub ও Cloudflare Deploy
1. Repository: `simorinafashion-beep/Simorina`
2. Worker নাম: `simorina` (`wrangler.jsonc`)
3. D1 binding: `DB` → `simorina-db`
4. R2 binding: `MEDIA` → `simorina-images`
5. `main` ব্রাঞ্চে merge/push করলেই Cloudflare-এ auto-deploy হবে।

## ৩. লোকাল ডেভেলপমেন্ট
```bash
npm install
npm run dev
```

## ৪. নিজের লিংক বসানো
`public/script.js`-এর ওপরে `facebook`, `instagram`, `messenger` ঘরে লিংক দিন। খালি থাকলে বাটন দেখাবে না।

**`PHONE_DOMAIN` লাইনটি বদলাবেন না।** ওতে পুরনো ঠিকানা থাকলেও বদলালে মোবাইল নম্বরে খোলা পুরোনো অ্যাকাউন্টগুলোতে লগইন হবে না।
