# DermaCare

A website for the front desk of a skin clinic, with an AI assistant. It is a personal demo for learning A2UI and tool calling. The clinic, its staff and its patients are invented, and it must not be used with real patients.

The full requirements are in [PROMPT.md](PROMPT.md).

## Run it locally

Needs Node.js 24 or newer and Docker.

```sh
npm install
cp .env.example .env
docker compose up -d --wait
npm run db:migrate
npm run dev:api
```

The API runs on http://localhost:3000. Check it with `GET /health`. Postgres runs on port 5434.

`npm run db:rollback` undoes the last migration.

## Checks

The tests use their own database, `dermacare_test`, in the same Postgres container.

```sh
npm run lint
npm run typecheck
npm test
```
