# Repository Guidelines

## Project shape

- pnpm workspace (Node >= 22, pnpm 10.18.0): `apps/web` is the React 19/Vite 7 storefront plus `/admin`; `apps/api` is the NestJS 11 API; `packages/api-contract/openapi.json` is the hand-maintained OpenAPI 3.1 contract (documentation only, no code generation).
- The API uses global prefix `api/v1`. Prisma schema, migrations, and seed live in `apps/api/prisma`; the datasource is MySQL 8.4, not PostgreSQL.
- Root `index.html`, `app.html`, `script.js`, `styles.css`, and `app.css` are a separate static prototype that calls the API directly. Do not edit them for changes to the React app.

## Setup and commands

- `pnpm install`, then create `apps/api/.env` and `apps/web/.env`. The web app needs `VITE_API_URL=http://localhost:3000`; there is no Vite proxy. API CORS defaults to `http://localhost:5173` and follows `WEB_ORIGIN`.
- Local DB: start MySQL 8.4, run `powershell -ExecutionPolicy Bypass -File apps/api/scripts/setup-mysql.ps1`, then `pnpm --filter @pangest/api exec prisma migrate dev --name <name>` and `pnpm --filter @pangest/api prisma:seed`. The setup script creates `pangest_cms` and `pangest_cms_shadow` and refuses to overwrite an existing `apps/api/.env`.
- The seed requires `ADMIN_PASSWORD` to be at least 12 characters; admin login uses `ADMIN_EMAIL` and `ADMIN_PASSWORD`.
- `pnpm dev` starts both apps (web on 5173, API on 3000). `pnpm build` and `pnpm typecheck` are verified to pass.
- CI (`.github/workflows/ci.yml`) runs `pnpm test:core`, `pnpm test:slow`, then `pnpm build`; it does not run lint or typecheck.
- `pnpm lint` is currently broken: `@pangest/web` has no eslint dependency, and the root `eslint.config.mjs` cannot resolve `@eslint/js` or `typescript-eslint` from the workspace root. Do not report lint as passing unless you repair that setup.

## Tests

- There is one Vitest config: `apps/web/vite.config.ts`. It also discovers `apps/api/src/**/*.test.ts`, so API tests have no test script of their own.
- Run one file with `pnpm --filter @pangest/web exec vitest run <path-inside-apps/web> --config vite.config.ts`.
- Suite selection is title-based: `test:core`, `test:cart`, `test:fast`, and `test:slow` pass `-t Core`, `-t Cart`, etc. Keep the `[Component: X][Core|Minor][Fast|Slow]` prefix in `describe` names.
- Web tests run in jsdom. Add `// @vitest-environment node` at the top of pure API/Node tests.
- Put tests next to the unit under test (`*.test.ts`, `*.test.tsx`), not in a separate test tree.

## Backend and data rules

- Keep the backend a modular monolith: code lives in `apps/api/src/modules/<area>`, and other modules should be imported only through their public entrypoint (`index.ts`). `domain` code must not import NestJS or Prisma. `.dependency-cruiser.cjs` records these rules but is not wired into a script.
- The global `ValidationPipe` uses `whitelist` and `forbidNonWhitelisted`; every new request field needs class-validator decorators.
- Admin auth is the HttpOnly `pangest_admin` cookie scoped to `/api/v1/admin`; admin fetches use `credentials: 'include'`. Do not add bearer-token auth.
- Recalculate order totals from database prices; never trust browser totals. Stock is decremented only when an order becomes `PAGADO` and restored on `CANCELADO`, guarded by `inventarioActualizado`. Preserve these transitions.
- Products and categories are archived (`activo`/`activa = false`), not deleted. Public catalog responses are mapped to the web's English `Product` shape (`name`, `price`, `image`, `tag`, `category`); admin endpoints expose Prisma/Spanish field names.
- Update `packages/api-contract/openapi.json` whenever routes, DTOs, order states, payments, or inventory behavior change. Its paths are relative to the `/api/v1` server URL.

## Style and docs

- Follow `.editorconfig` and `.prettierrc`: UTF-8, LF, two spaces, single quotes, semicolons, trailing commas, width 100.
- Use Conventional Commits (for example `feat(web): ...` or `fix(api): ...`); Commitlint config is present. UI copy and domain data are Spanish, while code identifiers mix Spanish and English.
- `docs/semana-9-abp.md` is a historical course report and is stale: it says PostgreSQL and describes an empty catalog module. Check current code and migrations instead.
- Keep credentials in ignored `.env` files. Do not edit applied migrations; add a new migration for schema changes, and verify the configured database before running database operations.
