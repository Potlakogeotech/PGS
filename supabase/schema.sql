-- =====================================================================
-- Potlako Geotechnical Solutions (PGS) website: database schema
-- Run this whole file ONCE in Supabase: Dashboard > SQL Editor > New query > paste > Run.
-- It is safe to re-run: objects are created only if missing, policies are recreated.
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------- Roles ----------------------------------------------------
create table if not exists public.admin_users (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  role       text not null default 'admin' check (role in ('admin','editor')),
  created_at timestamptz not null default now()
);

-- Returns true if the signed-in user is staff. 'admin' can do everything; 'editor' manages website content only.
create or replace function public.is_staff(required_role text default 'editor')
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.admin_users a
    where a.user_id = auth.uid()
      and (a.role = 'admin' or (required_role = 'editor' and a.role = 'editor'))
  );
$$;
revoke all on function public.is_staff(text) from public;
grant execute on function public.is_staff(text) to anon, authenticated;

create or replace function public.touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end; $$;

-- ---------- Company information (single row) -------------------------
create table if not exists public.company_info (
  id              int primary key default 1 check (id = 1),
  name            text not null,
  tagline         text,
  phone_primary   text,
  phone_secondary text,
  whatsapp_number text,
  email           text,
  address         text,
  registration_no text,
  tax_reference   text,
  established     text,
  updated_at      timestamptz not null default now()
);

-- ---------- Services --------------------------------------------------
create table if not exists public.services (
  id           uuid primary key default gen_random_uuid(),
  slug         text not null unique,
  category     text not null check (category in ('geotechnical','hydrological','survey')),
  title        text not null check (char_length(title) between 2 and 150),
  summary      text check (char_length(summary) <= 300),
  description  text not null check (char_length(description) <= 4000),
  icon         text default 'layers',
  image_url    text,
  image_path   text,
  sort_order   int not null default 0,
  is_published boolean not null default true,
  updated_at   timestamptz not null default now()
);

-- ---------- Projects --------------------------------------------------
create table if not exists public.projects (
  id              uuid primary key default gen_random_uuid(),
  title           text not null check (char_length(title) between 2 and 200),
  location        text not null check (char_length(location) <= 200),
  client_name     text check (char_length(client_name) <= 200),
  project_date    date,
  services        text[] not null default '{}',
  description     text not null check (char_length(description) <= 4000),
  cover_image_url text,
  sort_order      int not null default 0,
  is_published    boolean not null default true,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create table if not exists public.project_images (
  id           uuid primary key default gen_random_uuid(),
  project_id   uuid not null references public.projects(id) on delete cascade,
  image_url    text not null,
  storage_path text,
  caption      text check (char_length(caption) <= 200),
  sort_order   int not null default 0,
  created_at   timestamptz not null default now()
);
create index if not exists project_images_project_idx on public.project_images(project_id);

-- ---------- Team ------------------------------------------------------
create table if not exists public.team_members (
  id           uuid primary key default gen_random_uuid(),
  name         text not null check (char_length(name) between 2 and 120),
  position     text not null check (char_length(position) <= 120),
  bio          text check (char_length(bio) <= 2000),
  expertise    text check (char_length(expertise) <= 300),
  photo_url    text,
  photo_path   text,
  sort_order   int not null default 0,
  is_published boolean not null default false,
  updated_at   timestamptz not null default now()
);

-- ---------- Enquiries (contact messages + quotation requests) ---------
create table if not exists public.enquiries (
  id              uuid primary key default gen_random_uuid(),
  type            text not null check (type in ('quote','contact')),
  full_name       text not null check (char_length(full_name) between 2 and 120),
  company_name    text check (char_length(company_name) <= 160),
  email           text not null check (char_length(email) <= 160 and email ~* '^[^\s@]+@[^\s@]+\.[^\s@]{2,}$'),
  phone           text not null check (char_length(phone) between 9 and 20),
  service         text check (char_length(service) <= 150),
  location        text check (char_length(location) <= 200),
  subject         text check (char_length(subject) <= 200),
  message         text not null check (char_length(message) between 20 and 4000),
  attachment_path text check (char_length(attachment_path) <= 300),
  attachment_name text check (char_length(attachment_name) <= 200),
  source_page     text check (char_length(source_page) <= 100),
  status          text not null default 'new' check (status in ('new','in_progress','quoted','closed','spam')),
  admin_notes     text check (char_length(admin_notes) <= 4000),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  -- a quotation request must include the quote-specific fields
  constraint quote_fields check (type <> 'quote' or (company_name is not null and service is not null and location is not null))
);
create index if not exists enquiries_created_idx on public.enquiries(created_at desc);
create index if not exists enquiries_status_idx on public.enquiries(status);

-- Basic abuse protection: max 5 submissions per email address per hour.
create or replace function public.enquiry_rate_limit() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from public.enquiries
      where lower(email) = lower(new.email) and created_at > now() - interval '1 hour') >= 5 then
    raise exception 'Too many submissions. Please try again later or contact us by phone.';
  end if;
  new.status := 'new';          -- public submissions can never set their own status
  new.admin_notes := null;      -- or internal notes
  new.created_at := now();
  return new;
end; $$;

drop trigger if exists enquiries_rate_limit on public.enquiries;
create trigger enquiries_rate_limit before insert on public.enquiries
  for each row execute function public.enquiry_rate_limit();

-- updated_at triggers
do $$ declare t text; begin
  foreach t in array array['company_info','services','projects','team_members','enquiries'] loop
    execute format('drop trigger if exists %I_touch on public.%I', t, t);
    execute format('create trigger %I_touch before update on public.%I for each row execute function public.touch_updated_at()', t, t);
  end loop;
end $$;

-- ---------- Row Level Security ---------------------------------------
alter table public.admin_users    enable row level security;
alter table public.company_info   enable row level security;
alter table public.services       enable row level security;
alter table public.projects       enable row level security;
alter table public.project_images enable row level security;
alter table public.team_members   enable row level security;
alter table public.enquiries      enable row level security;

-- admin_users: a user may read only their own role; only admins manage roles (or use the SQL editor).
drop policy if exists "read own role" on public.admin_users;
create policy "read own role" on public.admin_users for select to authenticated using (user_id = auth.uid() or public.is_staff('admin'));
drop policy if exists "admins manage roles" on public.admin_users;
create policy "admins manage roles" on public.admin_users for all to authenticated using (public.is_staff('admin')) with check (public.is_staff('admin'));

-- company_info: public read, admin write
drop policy if exists "public read company" on public.company_info;
create policy "public read company" on public.company_info for select to anon, authenticated using (true);
drop policy if exists "admin write company" on public.company_info;
create policy "admin write company" on public.company_info for all to authenticated using (public.is_staff('admin')) with check (public.is_staff('admin'));

-- content tables: public sees published rows; staff (admin or editor) see and manage everything
drop policy if exists "public read services" on public.services;
create policy "public read services" on public.services for select to anon, authenticated using (is_published or public.is_staff());
drop policy if exists "staff write services" on public.services;
create policy "staff write services" on public.services for all to authenticated using (public.is_staff()) with check (public.is_staff());

drop policy if exists "public read projects" on public.projects;
create policy "public read projects" on public.projects for select to anon, authenticated using (is_published or public.is_staff());
drop policy if exists "staff write projects" on public.projects;
create policy "staff write projects" on public.projects for all to authenticated using (public.is_staff()) with check (public.is_staff());

drop policy if exists "public read project images" on public.project_images;
create policy "public read project images" on public.project_images for select to anon, authenticated
  using (public.is_staff() or exists (select 1 from public.projects p where p.id = project_id and p.is_published));
drop policy if exists "staff write project images" on public.project_images;
create policy "staff write project images" on public.project_images for all to authenticated using (public.is_staff()) with check (public.is_staff());

drop policy if exists "public read team" on public.team_members;
create policy "public read team" on public.team_members for select to anon, authenticated using (is_published or public.is_staff());
drop policy if exists "staff write team" on public.team_members;
create policy "staff write team" on public.team_members for all to authenticated using (public.is_staff()) with check (public.is_staff());

-- enquiries: anyone may submit; only admins may read, update or delete
drop policy if exists "public submit enquiry" on public.enquiries;
create policy "public submit enquiry" on public.enquiries for insert to anon, authenticated with check (status = 'new');
drop policy if exists "admin read enquiries" on public.enquiries;
create policy "admin read enquiries" on public.enquiries for select to authenticated using (public.is_staff('admin'));
drop policy if exists "admin update enquiries" on public.enquiries;
create policy "admin update enquiries" on public.enquiries for update to authenticated using (public.is_staff('admin')) with check (public.is_staff('admin'));
drop policy if exists "admin delete enquiries" on public.enquiries;
create policy "admin delete enquiries" on public.enquiries for delete to authenticated using (public.is_staff('admin'));

-- ---------- Storage buckets ------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('site-media', 'site-media', true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('enquiry-attachments', 'enquiry-attachments', false, 10485760,
        array['application/pdf','image/jpeg','image/png','image/webp','application/msword',
              'application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/octet-stream'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- site-media: public read (bucket is public); only staff may upload/change/delete
drop policy if exists "pgs staff upload media" on storage.objects;
create policy "pgs staff upload media" on storage.objects for insert to authenticated with check (bucket_id = 'site-media' and public.is_staff());
drop policy if exists "pgs staff update media" on storage.objects;
create policy "pgs staff update media" on storage.objects for update to authenticated using (bucket_id = 'site-media' and public.is_staff());
drop policy if exists "pgs staff delete media" on storage.objects;
create policy "pgs staff delete media" on storage.objects for delete to authenticated using (bucket_id = 'site-media' and public.is_staff());

-- enquiry-attachments: the public may only upload (never list or read); admins may read and delete
drop policy if exists "pgs public upload attachment" on storage.objects;
create policy "pgs public upload attachment" on storage.objects for insert to anon, authenticated with check (bucket_id = 'enquiry-attachments');
drop policy if exists "pgs admin read attachment" on storage.objects;
create policy "pgs admin read attachment" on storage.objects for select to authenticated using (bucket_id = 'enquiry-attachments' and public.is_staff('admin'));
drop policy if exists "pgs admin delete attachment" on storage.objects;
create policy "pgs admin delete attachment" on storage.objects for delete to authenticated using (bucket_id = 'enquiry-attachments' and public.is_staff('admin'));
