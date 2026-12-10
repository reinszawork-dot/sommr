-- Somer Confessions: anonymous summer stories, reviewed by an admin before Reins reposts them.
-- Nothing that identifies the sender is stored (rate limiting uses a hashed IP in auth_attempts).
create table confessions (
  id          uuid primary key default gen_random_uuid(),
  body        text not null,
  city        text,
  status      text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  number      int unique,
  created_at  timestamptz not null default now(),
  reviewed_at timestamptz
);
create index confessions_status_idx on confessions (status, created_at);
