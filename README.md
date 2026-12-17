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
npm run db:seed
npm run dev:api
```

The API runs on http://localhost:3000. Check it with `GET /health`. Postgres runs on port 5434.

The website runs separately, on http://localhost:5173. It needs the API, so keep both running:

```sh
npm run dev:web
```

`npm run db:rollback` undoes the last migration.

The demo data is made relative to today, so it goes stale after a day. To start again with fresh data:

```sh
npm run db:reset
```

This deletes everything in the database, so it only works on a local one.

Never name a migration or seeder file by hand. These commands create one with a timestamp:

```sh
npm run db:create-migration -- create-patients.ts
npm run db:create-seeder -- patients.ts
```

## Log in

`npm run db:seed` adds the receptionist, Wambui Kariuki:

- Email: `wambui@dermacare.example`
- Password: `dermacare-demo`

`POST /api/auth/login` returns a token that is valid for 12 hours. Everything else under `/api` needs it in an `Authorization: Bearer <token>` header.

## The assistant

The assistant uses [DeepSeek](https://platform.deepseek.com). Put your own key in `.env` as `DEEPSEEK_API_KEY`. Without it, everything else still works.

What you type to the assistant is sent to DeepSeek, so never use this app with real patients. The tests use a pretend DeepSeek and cost nothing.

You can also speak to it: press the microphone, talk, then read what was written and press Send. The browser turns the speech into text, so it works in Chrome, which sends the audio to Google. Firefox has no microphone button, and Brave cannot do it.

## Insurance and payments

These rules are invented for the demo. They are not what SHA or any private insurer really pays.

| Payer   | Share of an insured service |
| ------- | --------------------------- |
| Self    | 0%                          |
| SHA     | 60%                         |
| Private | 80%                         |

Insurance pays nothing for laser sessions and chemical peels.

M-Pesa is simulated too: no money moves, and its payment references start with `SIM`.

## Messages

Text messages are simulated. They are saved and listed by `GET /api/messages`, but never leave this app.

## Checks

The tests use their own database, `dermacare_test`, in the same Postgres container.

```sh
npm run lint
npm run typecheck
npm test
```

Every module of the API (`apps/api/src/modules`) and every feature of the website (`apps/web/src/features`) has its own `tests` folder. Run one of them with a part of its path:

```sh
npm test -w apps/api -- modules/bills
npm test -w apps/web -- features/patients
```

What the tests share, such as logging in, is in `apps/api/testing` and `apps/web/testing`.
