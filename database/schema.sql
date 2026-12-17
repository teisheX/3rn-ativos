create extension if not exists pgcrypto;

create table if not exists localizacoes (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  descricao text,
  ativo boolean default true,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists categorias (
  id uuid primary key default gen_random_uuid(),
  nome text not null unique,
  ativo boolean default true,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists marcas (
  id uuid primary key default gen_random_uuid(),
  nome text not null unique,
  ativo boolean default true,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists usuarios (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  email text not null unique,
  senha_hash text not null,
  role text not null default 'leitor' check (role in ('admin', 'supervisor', 'leitor')),
  ativo boolean default true,
  localizacao_id uuid references localizacoes(id),
  supervisor_pode_exportar boolean default false,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists itens (
  id uuid primary key default gen_random_uuid(),
  modelo text not null,
  patrimonio text not null unique,
  numero_serie text,
  codigo_barras text,
  categoria_id uuid references categorias(id),
  marca_id uuid references marcas(id),
  localizacao_id uuid references localizacoes(id),
  status text not null default 'disponivel' check (status in ('disponivel', 'em_uso', 'manutencao', 'baixado')),
  quantidade integer not null default 1,
  setor text,
  time text,
  tipo_item text,
  responsavel_atual text,
  fornecedor text,
  valor_estimado numeric(12,2),
  data_aquisicao date,
  garantia_ate date,
  observacoes text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists colaboradores (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  cpf text unique,
  email text,
  telefone text,
  cargo text,
  setor text,
  ativo boolean default true,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists termos_responsabilidade (
  id uuid primary key default gen_random_uuid(),
  colaborador_id uuid references colaboradores(id),
  status text default 'rascunho',
  zapsign_document_token text,
  zapsign_signer_token text,
  zapsign_sign_url text,
  pdf_original_url text,
  pdf_assinado_url text,
  whatsapp_url text,
  local_data text,
  criado_por uuid references usuarios(id),
  webhook_payload jsonb,
  signer_selfie_photo_url text,
  signature_image_url text,
  signer_auth_mode text,
  signer_signed_at timestamptz,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists termo_itens (
  id uuid primary key default gen_random_uuid(),
  termo_id uuid references termos_responsabilidade(id) on delete cascade,
  item_id uuid references itens(id),
  modelo text,
  marca text,
  patrimonio text,
  numero_serie text,
  setor text,
  time text,
  localizacao text,
  created_at timestamptz default now()
);

create table if not exists audit_logs (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid references usuarios(id),
  acao text not null,
  tabela_afetada text,
  registro_id uuid,
  detalhes jsonb,
  created_at timestamptz default now()
);

create index if not exists idx_itens_status on itens(status);
create index if not exists idx_itens_patrimonio on itens(patrimonio);
create index if not exists idx_itens_localizacao on itens(localizacao_id);
create index if not exists idx_termos_status on termos_responsabilidade(status);
create index if not exists idx_audit_usuario on audit_logs(usuario_id);
