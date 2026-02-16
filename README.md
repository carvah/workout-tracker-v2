# workout-tracker

Local-first workout tracker monorepo (React web + NestJS API + SQLite planned in later stories).

## Requirements

- Node.js 22+
- npm 10+

## Project structure

- `apps/web` — React app (Vite)
- `apps/api` — NestJS API

## Install

```bash
npm install
```

## Run both apps (LAN/Tailscale friendly)

```bash
npm run dev
```

This starts:

- Web: `http://0.0.0.0:5173`
- API: `http://0.0.0.0:3000`

## Environment variables

### Web

- `VITE_API_BASE_URL` (default: `http://localhost:3000`)

### API

- `API_HOST` (default: `0.0.0.0`)
- `API_PORT` (default: `3000`)

## Quality checks

```bash
npm run typecheck
npm test
npm run build
```
