-- 0001_generations.sql
--
-- Historique des générations, scopé par utilisateur. À exécuter dans
-- Supabase → SQL Editor (ou via `supabase db push` si la CLI est utilisée).
--
-- Sécurité : Row Level Security (RLS) activé avec des policies strictes
-- par auth.uid() — un utilisateur ne peut jamais lire, insérer ou
-- supprimer les lignes d'un autre utilisateur, même en devinant un id.
-- C'est la couche de défense qui manquait dans l'audit initial (section
-- "DATA AUDIT" de docs/AUDIT.md : "un utilisateur ne doit jamais pouvoir
-- accéder au projet d'un autre en modifiant un ID").

create table if not exists public.generations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  prompt text not null,
  slug text,
  html text not null,
  project_files jsonb not null,      -- [{ path, content }, ...] — voir api/_lib/projectFiles.js
  security_report jsonb,             -- sortie de SecurityAssessmentService.assess()
  created_at timestamptz not null default now()
);

create index if not exists generations_user_id_created_at_idx
  on public.generations (user_id, created_at desc);

alter table public.generations enable row level security;

create policy "Users can read their own generations"
  on public.generations for select
  using (auth.uid() = user_id);

create policy "Users can insert their own generations"
  on public.generations for insert
  with check (auth.uid() = user_id);

create policy "Users can delete their own generations"
  on public.generations for delete
  using (auth.uid() = user_id);

-- Pas de policy UPDATE : l'historique est immuable une fois enregistré
-- (une génération représente un instantané de ce qui a été produit et
-- scanné à un instant T — la modifier a posteriori serait trompeur).
