# workout-tracker

Local-first workout tracker monorepo (**React web + NestJS API + SQLite**).

## Features (MVP)

- Criar sessão de treino (data, duração, notas)
- Adicionar exercícios à sessão
- Adicionar sets por exercício (peso, reps)
- Histórico de treinos (mais recente primeiro)
- Detalhe por exercício com últimas 5 performances
- Persistência em SQLite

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

### Access examples

- Local: `http://localhost:5173`
- LAN: `http://<LAN_IP>:5173`
- Tailscale: `http://<TAILSCALE_IP>:5173`

## Environment variables

### Web

- `VITE_API_BASE_URL` (default: `http://localhost:3000`)

### API

- `API_HOST` (default: `0.0.0.0`)
- `API_PORT` (default: `3000`)
- `SQLITE_DB_PATH` (default: `apps/api/data/workout-tracker.sqlite` when running from repo root)

On startup, the API uses TypeORM `synchronize: true` to create/update the SQLite schema for:

- `workout_session`
- `workout_exercise`
- `exercise_set`

## Quality checks

```bash
npm run typecheck
npm test
npm run build
```

## Quick API smoke

```bash
# health
curl http://localhost:3000/health

# create workout session
curl -X POST http://localhost:3000/workouts/sessions \
  -H 'content-type: application/json' \
  -d '{"date":"2026-02-16T00:00:00.000Z","duration":60,"notes":"manual e2e"}'
```
