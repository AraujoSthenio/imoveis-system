# Sistema de Venda e Aluguel de Imóveis

Esqueleto inicial **monorepo** com:

- **Backend**: Spring Boot 4.1 + Java 21 + Maven + Spring Data JPA + Flyway + Spring Security
- **Frontend**: Angular 22 (standalone components + signals)
- **Banco**: PostgreSQL
- **Auditoria**: campos `created_at`, `updated_at`, `updated_by`, `version` preenchidos por **triggers** no banco
- **CI**: GitHub Actions (build + testes backend e frontend)

---

## Estrutura

```
imoveis-system/
├── backend/                 # Spring Boot API
│   ├── src/main/java/...
│   ├── src/main/resources/db/migration/
│   └── Dockerfile
├── frontend/                # Angular SPA
├── docker-compose.yml       # Postgres + API local
└── .github/workflows/ci.yml
```

---

## Pré-requisitos

- Java 21+
- Maven 3.9+ (ou use o `./mvnw`)
- Node.js 20+ / 22+
- Docker (opcional, recomendado)

---

## Subir localmente

### 1. Banco + API (Docker)

```bash
docker compose up --build
```

API: http://localhost:8080  
Postgres: `localhost:5432` (user/pass/db: `imoveis`)

### 2. Ou só o banco e rodar a API manualmente

```bash
docker compose up db -d
cd backend
./mvnw spring-boot:run -Dspring-boot.run.profiles=dev
```

---

## Carga inicial para testes e homologação

A classe `TestDataSeeder` só é ativada nos perfis `dev`, `homolog` ou `test` (com `app.seed-enabled=true`), garantindo que **nunca rode em produção**. Quando o banco estiver vazio, ela cria automaticamente:

- **Aurora Imóveis** (`/aurora-imoveis`) — 6 imóveis (1 inativo), logotipo e fotos de exemplo:
  - Proprietário (`OWNER`): `admin@aurora.test` / senha `teste123`
  - Corretor (`AGENT`): `corretor@aurora.test` / senha `teste123`
- **Mar Azul Imóveis** (`/mar-azul`) — 3 imóveis, tema próprio, logotipo e fotos:
  - Proprietário (`OWNER`): `admin@marazul.test` / senha `teste123`

Para habilitar em um ambiente de homologação, defina `SPRING_PROFILES_ACTIVE=homolog` (no `docker-compose.yml` local o perfil padrão já é `dev`).

### 3. Frontend

```bash
cd frontend
npm install
npm start
```

Frontend: http://localhost:4200

---

## Auditoria (triggers)

Todas as entidades herdam de `AuditableEntity`:

| Campo        | Preenchimento                          |
|--------------|----------------------------------------|
| `created_at` | Trigger no INSERT                      |
| `updated_at` | Trigger no UPDATE (e INSERT)           |
| `updated_by` | Aplicação (quando houver usuário logado) |
| `version`    | Trigger incrementa no UPDATE (default 0) + `@Version` Hibernate |

A função `audit_trigger_func()` está na migration `V1__create_users_and_properties.sql`.

---

## Endpoints principais

| Método | Path                    | Descrição              |
|--------|-------------------------|------------------------|
| GET    | `/api/properties`       | Listagem / busca       |
| GET    | `/api/properties/{id}`  | Detalhe                |
| POST   | `/api/properties`       | Criar                  |
| PUT    | `/api/properties/{id}`  | Atualizar              |
| DELETE | `/api/properties/{id}`  | Soft delete (active=false) |

Query params de busca: `city`, `transactionType` (SALE|RENT), `propertyType`, `page`, `size`.

---

## Armazenamento de imagens (Cloudinary e provedores futuros)

O upload e a exclusão de fotos de imóveis e logotipos usam o contrato `MediaStorage` (`MediaStorageRouter`), permitindo trocar de provedor no futuro (ex.: S3, Cloudflare R2) apenas adicionando uma nova implementação de `MediaStorage` e ajustando `MEDIA_PROVIDER`.

Por padrão (`MEDIA_PROVIDER=cloudinary`), todas as imagens são enviadas para o **Cloudinary**. Configure uma das opções de credenciais:

- **URL única**: `CLOUDINARY_URL=cloudinary://<api_key>:<api_secret>@<cloud_name>`
- **Variáveis separadas**: `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` e `CLOUDINARY_API_SECRET`
- **Pasta raiz opcional**: `CLOUDINARY_FOLDER` (padrão `imoveis`)

Para desenvolvimento local totalmente offline sem conta Cloudinary, defina `MEDIA_PROVIDER=database`.

---

## Deploy gratuito (sugestão)

1. **Banco**: [Neon](https://neon.tech) ou Supabase (Postgres free)
2. **Backend**: [Render](https://render.com) (Web Service + Docker)  
   - Variáveis: `DATABASE_URL`, `DATABASE_USERNAME`, `DATABASE_PASSWORD`
3. **Frontend**: [Vercel](https://vercel.com) ou Netlify  
   - Ajuste `environment.prod.ts` com a URL do backend

---

## Próximos passos sugeridos

- [ ] Autenticação JWT + preenchimento de `updated_by`
- [ ] Upload de imagens (Cloudflare R2 / S3)
- [ ] Filtros avançados e paginação no frontend
- [ ] Testes de integração no backend
- [ ] Proteção de rotas de escrita

---

Gerado como esqueleto inicial para o projeto de imóveis.
