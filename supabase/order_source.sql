-- Run this once in your Supabase project's SQL editor (Database > SQL Editor > New query).
-- Adds a `source` column to orders: where the customer came from (e.g. "Search – Google", "AI – ChatGPT").
alter table orders add column if not exists source text not null default '';
