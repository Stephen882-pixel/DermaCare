# DermaCare

A website for the front desk of a skin clinic, with an AI assistant. It is a personal demo for learning A2UI and tool calling. The clinic, its staff and its patients are invented, and it must not be used with real patients.

The full requirements are in [PROMPT.md](PROMPT.md).

## Run it locally

Needs Node.js 24 or newer.

```sh
npm install
npm run dev:api
```

The API runs on http://localhost:3000. Check it with `GET /health`.

## Checks

```sh
npm run lint
npm run typecheck
npm test
```
