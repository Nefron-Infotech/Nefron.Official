create table public.enquiries (
 id uuid primary key default gen_random_uuid(),
 created_at timestamptz not null default now(),
 name text not null check (length(trim(name)) between 2 and 100),
 company text check (length(company) <= 120),
 email text not null check (length(email) between 5 and 254 and email ~* '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'),
 phone text check (length(phone) <= 35),
 service text not null check (service in ('Web Development','Web Designing','Digital Marketing','Logo Creation','Multiple services','Other')),
 budget text check (length(budget) <= 100),
 message text not null check (length(trim(message)) between 15 and 4000),
 consent boolean not null check (consent = true),
 status text not null default 'new' check (status in ('new','in_review','responded','closed'))
);
alter table public.enquiries enable row level security;
revoke all on table public.enquiries from public, anon, authenticated;
grant insert (name,company,email,phone,service,budget,message,consent) on public.enquiries to anon;
create policy "Allow valid anonymous enquiries" on public.enquiries for insert to anon with check (consent = true and status = 'new');
create index enquiries_created_at_idx on public.enquiries(created_at desc);
comment on table public.enquiries is 'Private Nefron Infotech project enquiries. Anonymous access is insert-only.';

