# AGENTS.md

Guidance for AI coding assistants working in this repository.

## Project overview

- This is an npm workspace monorepo with two apps:
  - `client/`: React + TypeScript + Vite frontend
  - `server/`: Express + TypeScript + Prisma backend
- The root `package.json` orchestrates workspace commands and targets Node `18.x`.
- The app is a collaborative board. Boards contain sticky notes persisted in PostgreSQL and synchronized over WebSockets.

## Repository layout

```text
.
├── client/
│   ├── src/
│   │   ├── app/
│   │   ├── features/board/
│   │   ├── lib/api/
│   │   └── styles/
│   ├── .eslintrc.cjs
│   ├── package.json
│   ├── tsconfig.json
│   └── vite.config.ts
├── server/
│   ├── prisma/
│   │   ├── migrations/
│   │   └── schema.prisma
│   ├── src/
│   │   ├── config/
│   │   ├── contracts/
│   │   ├── db/
│   │   ├── realtime/
│   │   ├── routes/
│   │   └── services/
│   ├── .eslintrc.cjs
│   ├── package.json
│   └── tsconfig.json
├── README.md
├── package.json
└── tsconfig.base.json
```

## Primary commands

Run these from the repository root unless a task clearly belongs to one workspace only:

- `npm install`
- `npm run dev`
- `npm run dev:client`
- `npm run dev:server`
- `npm run build`
- `npm run lint`
- `npm run test`
- `npm run format`
- `npm run format:check`
- `npm run db:generate`
- `npm run db:migrate`
- `npm run db:studio`

## Frontend notes

- Routing lives in `client/src/app/router.tsx`.
  - `/` redirects to `/boards/new`
  - `/boards/:boardId` renders the board page
- `client/src/features/board/pages/BoardPage.tsx` creates boards and renders the main board UI.
- `client/src/features/board/components/BoardCanvas.tsx` is the core interactive client component. It currently owns:
  - initial board loading from `GET /api/boards/:boardId`
  - note creation, update, and deletion via REST
  - WebSocket connection setup
  - local note state, drag behavior, and optimistic UI updates
- API configuration is in `client/src/lib/api/config.ts`.
  - REST defaults to `http://localhost:4000/api`
  - WebSocket URL is derived by replacing `/api` with `/ws`
- Client env is optional and comes from `client/.env.example`:
  - `VITE_API_BASE_URL=http://localhost:4000/api`

## Backend notes

- `server/src/index.ts` creates the HTTP server and attaches the realtime transport.
- `server/src/app.ts` wires Express middleware and mounts `/api`.
- Current backend routes:
  - `GET /api/health`
  - `POST /api/boards`
  - `GET /api/boards/:boardId`
  - `POST /api/boards/:boardId/notes`
  - `PATCH /api/boards/:boardId/notes/:noteId`
  - `DELETE /api/boards/:boardId/notes/:noteId`
- Request/response types live in `server/src/contracts/api.ts`.
- Realtime event types live in `server/src/contracts/realtime.ts`.
- WebSocket transport lives in `server/src/realtime/boardRealtimeTransport.ts` and upgrades requests on `/ws`.

## Prisma and database notes

- Prisma is configured in `server/prisma/schema.prisma`.
- Database provider is PostgreSQL and reads `DATABASE_URL` from the server environment.
- Current schema:
  - `Board`
  - `Note`, related to `Board` with `onDelete: Cascade`
- `Note.version` is used for optimistic concurrency control.
  - If you change note update semantics, preserve or deliberately revise the version-conflict behavior across both API and UI.
- Migrations live under `server/prisma/migrations/`.
- When changing the Prisma schema:
  1. Update `schema.prisma`
  2. Create/apply a migration
  3. Regenerate Prisma client
  4. Update any affected REST contracts, services, and client code

## TypeScript and linting

- `tsconfig.base.json` enables strict mode for the repository.
- Client TypeScript:
  - extends the base config
  - uses bundler module resolution
  - uses `react-jsx`
  - has `noEmit: true`
- Server TypeScript:
  - extends the base config
  - compiles CommonJS from `src/` into `dist/`
  - enables `esModuleInterop`
- ESLint is configured separately per workspace:
  - `client/.eslintrc.cjs`: `eslint:recommended`, `@typescript-eslint/recommended`, `react-hooks`, `react-refresh`
  - `server/.eslintrc.cjs`: `eslint:recommended`, `@typescript-eslint/recommended`

## Testing expectations

- Server tests use Vitest.
- Existing test coverage is concentrated in:
  - `server/src/services/*.test.ts`
  - `server/src/routes/notes.test.ts`
  - `server/src/realtime/boardRealtimeTransport.test.ts`
- There is currently no client test script in `client/package.json`.
- For backend behavior changes, prefer adding or updating Vitest coverage near the affected service, route, or realtime module.

## Change guidance

- Keep client and server payload shapes synchronized manually. The client currently duplicates note/realtime types instead of importing shared contracts.
- Prefer updating existing service and normalization helpers instead of duplicating validation logic.
  - Note validation and patch normalization live in `server/src/services/noteService.ts`.
- Preserve existing error response patterns and error codes unless the task explicitly requires changing the API contract.
- Do not edit generated output directories such as `client/dist/` or `server/dist/` by hand.
- If you add environment requirements, update the relevant `.env.example` file and `README.md`.
