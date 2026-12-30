-- আগে Supabase → Authentication → Users → Add user দিয়ে অ্যাডমিন ইমেইল ও পাসওয়ার্ড তৈরি করুন, তারপর এটি চালান।
insert into public.admins (user_id)
select id from auth.users where email = 'simorinafashion@gmail.com'
on conflict do nothing;
