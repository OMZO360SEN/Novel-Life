create table if not exists app_meta (
  key text primary key,
  value text not null
);

create table if not exists profiles (
  user_id text primary key,
  display_name text not null,
  role text not null default 'reader',
  bio text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists works (
  id text primary key,
  author_id text not null,
  author_name text not null,
  title text not null,
  slug text not null unique,
  kind text not null,
  synopsis text not null,
  cover_url text not null default '',
  genres text not null default '',
  series text not null default '',
  original_lang text not null default 'fr',
  price_cents integer not null default 0,
  currency text not null default 'EUR',
  is_paid boolean not null default false,
  status text not null default 'published',
  views integer not null default 0,
  rating_sum integer not null default 0,
  rating_count integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists chapters (
  id text primary key,
  work_id text not null references works(id) on delete cascade,
  idx integer not null,
  title text not null,
  body text not null,
  unique (work_id, idx)
);
create index if not exists chapters_work_idx on chapters (work_id, idx);

create table if not exists translations (
  entity text not null,
  entity_id text not null,
  lang text not null,
  title text not null default '',
  body text not null default '',
  primary key (entity, entity_id, lang)
);

create table if not exists comments (
  id text primary key,
  work_id text not null,
  chapter_idx integer,
  user_id text not null,
  author_name text not null,
  body text not null,
  created_at timestamptz not null default now()
);
create index if not exists comments_work_idx on comments (work_id, created_at desc);

create table if not exists ratings (
  user_id text not null,
  work_id text not null,
  stars integer not null,
  primary key (user_id, work_id)
);

create table if not exists purchases (
  id text primary key,
  user_id text not null,
  work_id text not null,
  method text not null,
  continent text not null,
  amount_cents integer not null,
  currency text not null,
  created_at timestamptz not null default now(),
  unique (user_id, work_id)
);

create table if not exists news (
  id text primary key,
  title text not null,
  body text not null,
  kind text not null,
  created_at timestamptz not null default now()
);

create table if not exists submissions (
  id text primary key,
  user_id text not null,
  author_name text not null,
  title text not null,
  kind text not null,
  pitch text not null,
  status text not null default 'pending',
  created_at timestamptz not null default now()
);

create table if not exists reading_progress (
  user_id text not null,
  work_id text not null,
  chapter_idx integer not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, work_id)
);

create table if not exists daily_stats (
  work_id text not null,
  day text not null,
  views integer not null,
  primary key (work_id, day)
);
