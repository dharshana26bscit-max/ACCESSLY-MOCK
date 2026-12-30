-- Accessly Supabase (PostgreSQL) Schema

create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  email text unique not null,
  phone text,
  neighbourhood text,
  bio text,
  avatar_gradient text,
  created_at timestamptz default now()
);

create table if not exists public.feedback_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null,
  title text not null,
  category text not null,
  status text not null check (status in ('accessible', 'attention', 'reported')),
  rating int check (rating between 1 and 5),
  note text not null,
  image_url text,
  latitude double precision,
  longitude double precision,
  track_stage int not null default 0 check (track_stage between 0 and 3),
  created_at timestamptz default now()
);

create table if not exists public.community_posts (
  id uuid primary key default gen_random_uuid(),
  author_name text not null,
  body text not null,
  helpful_count int not null default 0,
  created_at timestamptz default now()
);

create table if not exists public.community_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.community_posts(id) on delete cascade,
  author_name text not null,
  body text not null,
  created_at timestamptz default now()
);

create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('Alerts', 'Improvements', 'Events')),
  title text not null,
  body text not null,
  author text not null,
  pinned boolean default false,
  created_at timestamptz default now()
);
