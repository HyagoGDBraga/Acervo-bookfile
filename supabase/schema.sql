-- Rode uma vez no Supabase: SQL Editor > New query > Run.

create table if not exists public.usuarios (
  id         uuid primary key default gen_random_uuid(),
  nome       text not null,
  email      text not null unique,
  senha_hash text not null,
  criado_em  timestamptz not null default now()
);

create table if not exists public.arquivos (
  id         uuid primary key default gen_random_uuid(),
  usuario_id uuid not null references public.usuarios(id) on delete cascade,
  nome       text not null,
  nome_busca text not null,
  categoria  text not null,
  serie      text not null,
  tamanho    bigint not null,
  hash       text not null,
  caminho    text not null unique,
  criado_em  timestamptz not null default now(),
  unique (usuario_id, hash)
);

create index if not exists arquivos_usuario_idx on public.arquivos (usuario_id, criado_em desc);

-- RLS ligado e sem políticas: só o servidor (chave secreta) acessa.
alter table public.usuarios enable row level security;
alter table public.arquivos enable row level security;
grant select, insert, update, delete on public.usuarios, public.arquivos to service_role;

-- Bucket privado, limite de 50 MB por arquivo.
insert into storage.buckets (id, name, public, file_size_limit)
values ('materiais', 'materiais', false, 52428800)
on conflict (id) do nothing;
