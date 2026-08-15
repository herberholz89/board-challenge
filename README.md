## Local workspace development (client + server)

This repository now includes a split app skeleton:

- `client/` — React + TypeScript + Vite frontend
- `server/` — Express + TypeScript + Prisma backend

### Common workspace commands

Run from the repository root:

```bash
npm install
npm run dev
npm run build
npm run lint
npm run test
npm run format
npm run format:check
```

Target a single workspace when needed:

```bash
npm run dev:client
npm run dev:server
```

### PostgreSQL + Prisma setup

1. Start a local Postgres instance.
2. Copy server env config:

   ```bash
   cp server/.env.example server/.env
   ```

3. Update `server/.env` if your DB credentials differ.
4. Generate Prisma client:

   ```bash
   npm run db:generate
   ```

5. Create/apply migrations:

   ```bash
   npm run db:migrate
   ```

6. Optional DB UI:

   ```bash
   npm run db:studio
   ```

### Running frontend and backend together

Use two terminals:

```bash
# terminal 1
npm run dev:server

# terminal 2
npm run dev:client
```

Defaults:
- API: `http://localhost:4000`
- Client: `http://localhost:5173`
