-- Life OS · initial schema
-- Postgres + pgvector. Run in the Supabase SQL editor or via `supabase db push`.

-- Vector extension for the memory layer (Part 6).
create extension if not exists vector;

-- ---------------------------------------------------------------------------
-- entities: people, projects, companies — anything a task/capture can attach to
-- ---------------------------------------------------------------------------
create table if not exists entities (
  id          uuid primary key default gen_random_uuid(),
  user_id     text not null,
  name        text not null,
  kind        text not null default 'other', -- person | project | company | other
  metadata    jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now()
);
create index if not exists entities_user_idx on entities (user_id);

-- ---------------------------------------------------------------------------
-- raw_captures: every inbound note (voice/text) before + after routing
-- ---------------------------------------------------------------------------
create table if not exists raw_captures (
  id             uuid primary key default gen_random_uuid(),
  user_id        text not null,
  source         text not null,            -- telegram | web | shortcut | api
  raw_text       text not null,
  audio_url      text,
  classification jsonb,                     -- { kind, urgency, entity_id, tags, summary }
  llm_source     text,                      -- anthropic | openai | regex
  routed_to      text,                      -- table the row was routed into
  routed_id      uuid,                      -- id of the downstream row
  created_at     timestamptz not null default now()
);
create index if not exists raw_captures_user_created_idx on raw_captures (user_id, created_at desc);

-- ---------------------------------------------------------------------------
-- tasks: the CRM (Part 5.4)
-- ---------------------------------------------------------------------------
create table if not exists tasks (
  id                uuid primary key default gen_random_uuid(),
  user_id           text not null,
  title             text not null,
  description       text,
  urgency           text not null default 'this_week', -- today | this_week | this_month | someday
  key               boolean not null default false,
  priority_score    double precision not null default 0,
  time_estimate_min integer,
  tags              text[] not null default '{}',
  due_date          date,
  owner             text,
  entity_id         uuid references entities (id) on delete set null,
  completed_at      timestamptz,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);
create index if not exists tasks_user_urgency_idx on tasks (user_id, urgency);
create index if not exists tasks_user_open_idx on tasks (user_id) where completed_at is null;

-- ---------------------------------------------------------------------------
-- daily_logs: one row per (user, day). notes holds JSON for
-- habits / nutrition / finance / goals. (Part 5.3/5.5/5.7/5.8)
-- ---------------------------------------------------------------------------
create table if not exists daily_logs (
  id          uuid primary key default gen_random_uuid(),
  user_id     text not null,
  log_date    date not null,
  notes       text,                 -- JSON blob, schema varies by feature
  mood        text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (user_id, log_date)        -- enables upsert; avoids the "first INSERT" bug
);

-- ---------------------------------------------------------------------------
-- memory_chunks: vector store for semantic recall (Part 6)
-- ---------------------------------------------------------------------------
create table if not exists memory_chunks (
  id           uuid primary key default gen_random_uuid(),
  user_id      text not null,
  source_type  text not null,       -- capture | task | journal | habit | meal ...
  source_id    uuid,
  text         text not null,
  embedding    vector(768),          -- Gemini text-embedding-004 (free tier)
  created_at   timestamptz not null default now()
);
create index if not exists memory_chunks_user_idx on memory_chunks (user_id);
-- Approximate nearest-neighbour search over cosine distance.
create index if not exists memory_chunks_embedding_idx
  on memory_chunks using ivfflat (embedding vector_cosine_ops) with (lists = 100);

-- ---------------------------------------------------------------------------
-- audit_log: append-only record of every mutation
-- ---------------------------------------------------------------------------
create table if not exists audit_log (
  id            uuid primary key default gen_random_uuid(),
  user_id       text not null,
  action        text not null,
  resource_type text,
  resource_id   uuid,
  metadata      jsonb not null default '{}'::jsonb,
  created_at    timestamptz not null default now()
);
create index if not exists audit_log_user_created_idx on audit_log (user_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Row Level Security: deny-all. The app talks to Postgres with the service
-- role key (which bypasses RLS); the anon key can read/write nothing.
-- ---------------------------------------------------------------------------
alter table entities      enable row level security;
alter table raw_captures  enable row level security;
alter table tasks         enable row level security;
alter table daily_logs    enable row level security;
alter table memory_chunks enable row level security;
alter table audit_log     enable row level security;
-- No policies created => all non-service-role access is denied by default.

-- ---------------------------------------------------------------------------
-- Cosine-similarity search RPC for the memory layer (Part 6).
-- ---------------------------------------------------------------------------
create or replace function match_memory_chunks (
  p_user_id     text,
  query_embedding vector(768),
  match_count   int default 20
)
returns table (
  id          uuid,
  source_type text,
  source_id   uuid,
  text        text,
  similarity  double precision,
  created_at  timestamptz
)
language sql stable
as $$
  select
    mc.id,
    mc.source_type,
    mc.source_id,
    mc.text,
    1 - (mc.embedding <=> query_embedding) as similarity,
    mc.created_at
  from memory_chunks mc
  where mc.user_id = p_user_id and mc.embedding is not null
  order by mc.embedding <=> query_embedding
  limit match_count;
$$;
