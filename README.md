# 3RN Ativos

Sistema de gestão patrimonial: cadastro e controle de ativos, usuários com perfis de acesso e termos de responsabilidade com assinatura digital via ZapSign.

## Stack
- React + Vite
- Node.js + Express
- PostgreSQL
- JWT + bcrypt
- Vitest + Supertest
- Docker Compose

## Funcionalidades
- Autenticação com perfis admin, supervisor e leitor
- Gestão de itens por categoria, marca e localização
- Termos de responsabilidade com integração ZapSign e webhook
- Trilha de auditoria

## Como rodar
```bash
export POSTGRES_PASSWORD=escolha_uma_senha
docker compose up -d
cd backend
npm install
cp .env.example .env   # preencha as variáveis
npm run db:setup
npm run dev
```
