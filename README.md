<div align="center">

# 3RN Ativos

[![CI](https://github.com/teisheX/3rn-ativos/actions/workflows/ci.yml/badge.svg)](https://github.com/teisheX/3rn-ativos/actions/workflows/ci.yml)

**API de gestão patrimonial com termos de responsabilidade assinados digitalmente**

![Node.js](https://img.shields.io/badge/Node.js-339933?style=flat-square&logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-000000?style=flat-square&logo=express&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL_16-4169E1?style=flat-square&logo=postgresql&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?style=flat-square&logo=docker&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest-6E9F18?style=flat-square&logo=vitest&logoColor=white)

</div>

---

## Sobre

Backend em PostgreSQL próprio para o sistema de patrimônio do Grupo 3RN, evolução da versão em Supabase ([almoxarifado-ti](https://github.com/teisheX/almoxarifado-ti)). Controla quem está com qual equipamento, onde ele está e o termo que a pessoa assinou.

## Funcionalidades

| | |
|:--|:--|
| 💻 **Ativos** | Patrimônio, número de série, categoria, marca, localização e status |
| 👥 **Perfis de acesso** | `admin`, `supervisor` e `leitor` |
| ✍️ **Termos** | Termo de responsabilidade com assinatura via ZapSign e retorno por webhook |
| 🧾 **Auditoria** | Registro de ações e de logins |
| 📊 **Dashboard** | Indicadores do patrimônio |

## Como funciona, na prática

Um exemplo do começo ao fim: chegou um colaborador novo e ele vai receber um notebook.

1. O **supervisor** faz login e a API devolve um token JWT válido por 8 horas.
2. Ele cadastra o notebook com patrimônio, número de série, marca e localização.
3. Cria o **termo de responsabilidade** com os dados do colaborador e os equipamentos entregues.
4. A API envia o termo para a **ZapSign**, que gera o link de assinatura.
5. O colaborador assina. A ZapSign avisa a API por **webhook** e o status do termo é atualizado.
6. As ações ficam registradas na **auditoria**.

## Quem pode o quê

| Ação | Admin | Supervisor | Leitor |
|:--|:-:|:-:|:-:|
| Consultar ativos | ✅ | ✅ | ✅ |
| Cadastrar e editar ativos | ✅ | ✅ | ❌ |
| Excluir ativos | ✅ | ❌ | ❌ |
| Criar e listar termos | ✅ | ✅ | ❌ |
| Gerenciar usuários | ✅ | ❌ | ❌ |

## Modelo de dados

```mermaid
erDiagram
    localizacoes ||--o{ itens : contem
    categorias ||--o{ itens : classifica
    marcas ||--o{ itens : identifica
    colaboradores ||--o{ termos_responsabilidade : assina
    termos_responsabilidade ||--o{ termo_itens : lista
    itens ||--o{ termo_itens : aparece_em
    usuarios ||--o{ audit_logs : gera
```

## Arquitetura

```mermaid
flowchart LR
    FE["React + Vite"] -->|REST + JWT| API["Express"]
    API --> PG[("PostgreSQL 16")]
    API --> ZS["ZapSign"]
    ZS -->|webhook| API
```

## Endpoints

| Prefixo | Responsabilidade |
|:--|:--|
| `/api/auth` | Login e usuário autenticado |
| `/api/ativos` | Gestão de ativos |
| `/api/usuarios` | Gestão de usuários |
| `/api/cadastros` | Categorias, marcas e localizações |
| `/api/termos` | Termos de responsabilidade |
| `/api/webhooks` | Retorno da ZapSign |
| `/api/auditoria` | Trilha de auditoria |
| `/api/dashboard` | Indicadores |

## Como rodar

```bash
# 1. Banco (a senha precisa ser a mesma do DATABASE_URL)
export POSTGRES_PASSWORD=ativos3rn_pass
docker compose up -d

# 2. Schema
docker compose exec -T postgres psql -U ativos3rn_user -d ativos3rn < database/schema.sql

# 3. Primeiro admin (troque e-mail e senha)
docker compose exec postgres psql -U ativos3rn_user -d ativos3rn -c \
  "insert into usuarios (nome, email, senha_hash, role) values ('Admin', 'voce@exemplo.com', crypt('uma_senha_forte', gen_salt('bf')), 'admin');"

# 4. API  →  http://localhost:3001/api
cd backend
npm install
cp .env.example .env
npm run dev
```

> Com `ZAPSIGN_MOCK=true` dá para testar os termos sem conta na ZapSign.

## Estrutura

```text
├── backend/
│   ├── src/controllers/   Regras de cada recurso
│   ├── src/routes/        Rotas HTTP
│   ├── src/middlewares/   Autenticação e perfis
│   ├── src/services/      Auditoria e ZapSign
│   └── tests/             Vitest + Supertest
├── database/              Schema PostgreSQL
├── frontend/              Cliente da API e guia de integração
└── docker-compose.yml
```

---

<div align="center">Feito por <a href="https://github.com/teisheX">Victor Lino</a></div>
