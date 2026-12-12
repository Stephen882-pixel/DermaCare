# DermaCare: product requirements

A website for the front desk of a skin clinic, with an AI assistant that does the work of many clicks from one sentence, and answers with interactive cards.

- **User:** the receptionist, on a desktop computer
- **Design:** https://claude.ai/artifact/BUMxvqW5ABD963ZQ2YcRTM (private to the project owner)
- **Kind of project:** a personal demo for learning A2UI (Agent-to-User Interface) and tool calling. The clinic, its staff and its patients are invented.

## 1. Why

A clinic receptionist keeps many things in their head at once: who is waiting, who is late, which doctor is free, what has been paid. The hard moments are the ones that touch many records together. When a doctor calls in sick, someone spends the morning on the phone moving patients one by one.

DermaCare lets the receptionist say what they want. The assistant looks things up, works out a plan, shows it, and acts once it is approved.

### Goals

1. One sentence can replace a task of twenty clicks.
2. The assistant never changes several patients' bookings, sends a message or asks for money without a clear approval.
3. Everything the assistant can do can also be done on a normal screen.
4. The code teaches A2UI: own components, live updates, multi-step flows and approvals.

### The demo that sells it

> "Dr. Otieno is sick tomorrow, sort out his patients."

The assistant finds his 6 bookings, matches each patient with a free doctor who can treat them, shows the plan, and after one press moves everyone and sends the messages. The calendar beside it changes at the same moment.

## 2. Not in this product

- **No medical advice.** The assistant never diagnoses, never suggests treatment, never judges how urgent a patient is, and never looks at skin photos. If asked, it says that a doctor has to decide.
- No medical notes, prescriptions, laboratory results or pharmacy stock.
- No patient login. Patients only receive messages.
- Not a PWA, and no mobile app. It is a normal website. It must still be usable on a tablet or phone.
- No real payments, messages or insurance claims. All three are simulated behind a small interface, so a real provider could be added later.

## 3. How it fits together

```mermaid
flowchart LR
  R([Receptionist]) --> WEB
  subgraph WEB[React website]
    S[Normal screens]
    C[Assistant panel with A2UI cards]
  end
  S -->|REST| API
  C -->|typed text and button presses| API
  API -->|streamed text and cards| C
  API -->|live changes| S
  subgraph API[Express API]
    SV[Services: all the rules]
    AG[Agent loop]
    T[Tools]
    P[Plans waiting for approval]
    AG --> T --> SV
    T --> P --> SV
  end
  AG <-->|DeepSeek API| LLM[(DeepSeek)]
  SV --> DB[(PostgreSQL)]
  SV --> SIM[Simulated M-Pesa, SMS and insurance]
```

The REST controllers and the assistant's tools call the same services. A rule exists in one place only.

## 4. Technology

| Part | Choice |
| --- | --- |
| Language | TypeScript everywhere, strict mode |
| Backend | Node.js 24+, Express, Sequelize with migrations and seeders |
| Database | PostgreSQL 16, through Docker Compose |
| Frontend | React with Vite, React Router, TanStack Query, plain CSS |
| Assistant | DeepSeek through the official `openai` package. `DEEPSEEK_MODEL` defaults to `deepseek-flash`, with thinking turned off |
| Cards | A2UI protocol v1.0: `@a2ui/agent` on the server, `@a2ui/react` and `@a2ui/web_core` in the browser |
| Checks | Zod, ESLint, Prettier, Vitest |

```
dermacare/
  apps/api/           Express, Sequelize, agent
  apps/web/           React website
  packages/shared/    types both sides agree on
  packages/catalog/   the A2UI components, defined once
  docs/A2UI-NOTES.md  what each A2UI idea means and where we use it
  docker-compose.yml, .env.example, README.md
```

Check the installed A2UI packages before writing A2UI code. When their documentation and their types disagree, follow the types and write the difference down.

## 5. Who works at the clinic

| Name | Role | Can do |
| --- | --- | --- |
| Dr. Njeri Kamau | Dermatologist | New patients, reviews |
| Dr. Samuel Otieno | Dermatologist, Wednesdays until 12:30 | New patients, reviews |
| Dr. Farida Hassan | Dermatologist, skin surgery | New patients, biopsies, mole and cyst removal, wound checks |
| Lilian Chebet | Skin therapist | Laser, chemical peels |
| Wambui Kariuki | Front desk, the signed-in user | Everything in this app |

Open Monday to Friday 8:00 to 17:00 and Saturday 9:00 to 14:00, Nairobi time.

## 6. What it does

Every requirement has a number, so a pull request can say which ones it covers. **Must** is needed for the first public demo. **Should** comes after it.

### Patients

| No. | Requirement | |
| --- | --- | --- |
| P1 | Register a patient: name, phone, date of birth, how they pay, notes for the front desk | Must |
| P2 | Search by name, phone, or a family member's name | Must |
| P3 | Link family members, so a parent can book for a child | Must |
| P4 | Warn when a new patient looks like an existing one (same phone, or similar name and date of birth) | Should |
| P5 | See one patient's visits, upcoming bookings, courses and unpaid bills on one page | Must |

### Bookings

| No. | Requirement | |
| --- | --- | --- |
| B1 | Find free times by service, practitioner, date range, day of the week and time of day | Must |
| B2 | Book, move and cancel | Must |
| B3 | Two bookings can never overlap for one practitioner or one patient. The database enforces this | Must |
| B4 | A service can only be booked with someone who does it, for as long as it takes | Must |
| B5 | Add a walk-in to today's list | Must |
| B6 | Waitlist: who wants an earlier time, for what, and when they can come | Should |
| B7 | When a booking is cancelled, suggest who from the waitlist fits | Should |

### Treatment courses

| No. | Requirement | |
| --- | --- | --- |
| C1 | A course is a series of sessions with a fixed gap, such as 6 laser sessions 4 weeks apart | Must |
| C2 | Book the whole series at once, with a preferred day and time | Must |
| C3 | Show only the dates that clash, with other times to choose from | Must |
| C4 | Moving one session warns when the gap becomes shorter than the service allows | Should |

### Practitioners

| No. | Requirement | |
| --- | --- | --- |
| D1 | Working hours per weekday, and the services each person does | Must |
| D2 | Mark someone off sick or on leave, for a day or a period | Must |
| D3 | Make a plan for every booking this affects, approve it, and carry it out in one go | Must |
| D4 | Respect "only with this doctor" on a booking | Must |

### Waiting room

| No. | Requirement | |
| --- | --- | --- |
| Q1 | Check in, call in, finish, or mark as not arrived | Must |
| Q2 | Show who is waiting, for whom and for how long, longest first | Must |
| Q3 | Show when a practitioner is running late | Should |

### Bills and payment

| No. | Requirement | |
| --- | --- | --- |
| M1 | Build a bill from the services done, and add or remove items | Must |
| M2 | Work out what insurance pays, what the patient pays and what is left | Must |
| M3 | Take cash, card or M-Pesa (simulated), in several parts | Must |
| M4 | Point out services that were done but not billed | Must |
| M5 | Receipt, and a list of unpaid bills with reminders | Should |

Insurance is either SHA or private, with invented rules for what they pay. Say so in the interface and in the README.

### Messages

| No. | Requirement | |
| --- | --- | --- |
| S1 | Message for a new, moved or cancelled booking | Must |
| S2 | Always show the text before it is sent | Must |
| S3 | Reminder the day before, and a message when a practitioner runs late | Should |
| S4 | A log of what was sent to whom (simulated) | Must |

### Overview

| No. | Requirement | |
| --- | --- | --- |
| O1 | Per day or week: patients seen, average wait, missed bookings, money collected | Should |
| O2 | The same per practitioner | Should |
| O3 | Who missed a booking and has not booked again | Should |

## 7. The assistant

### What it can do

Names are suggestions. Each tool is a description plus an existing service.

| Looks things up | Prepares a plan | Acts |
| --- | --- | --- |
| `find_patient`, `get_patient` | `plan_absence` | `register_patient` |
| `find_free_slots` | `plan_course` | `book_appointment` |
| `list_bookings` | `plan_move` | `cancel_appointment` |
| `get_waiting_room` | `plan_messages` | `check_in` |
| `get_bill`, `find_unbilled` | `plan_payment_request` | `add_bill_item` |
| `list_unpaid_bills` | | `add_to_waitlist` |
| `get_overview`, `list_missed` | | |

### Plans and approvals

This is the most important rule in the product.

- Anything that moves several bookings, sends a message or asks for money starts as a **plan**. A plan is saved in the database with everything it will change.
- The assistant can make a plan and show it. **It has no tool to carry one out.**
- Only the button on the card carries out a plan. The button sends the plan's id to the API, without going through the model.
- A plan is carried out completely or not at all, in one database transaction.
- If something changed since the plan was made, the API refuses and says what changed. The assistant then makes a new plan.
- Undo is possible for 10 minutes. Messages that are already sent get a correction.

```mermaid
sequenceDiagram
  actor R as Receptionist
  participant W as Website
  participant A as API
  participant D as DeepSeek
  R->>W: Dr. Otieno is sick tomorrow, sort out his patients
  W->>A: message
  A->>D: message, tools and card instructions
  D->>A: plan_absence(Dr. Otieno, 16 December)
  A->>A: find 6 bookings, match free doctors, save plan 42
  A->>D: summary of plan 42
  D->>A: short answer and a ChangePlan card for plan 42
  A->>W: stream text and card
  W->>A: load plan 42
  R->>W: change one row, then press Move 6 and send messages
  W->>A: carry out plan 42 (the model is not involved)
  A->>A: check again, move all 6, write messages
  A->>W: done, calendar updates
  A->>D: plan 42 was carried out
  D->>W: one sentence to confirm
```

### What people will ask

| Request | What has to happen |
| --- | --- |
| "Dr. Otieno is sick tomorrow, sort out his patients" | Find his bookings, match by service and time, keep patients who only see him, plan, approve |
| "Book Wanjiru's six laser sessions, four weeks apart, always on a Saturday" | Find her, work out six dates, find the clash, offer other times, book all six |
| "Can Daniel Maina go home?" | Check the visit, unbilled services, insurance and balance, then offer a payment request |
| "Get Achieng's son in today, after school" | Find the child through his mother, find slots after 15:30, offer them, book |
| "Someone cancelled at 3, fill it" | Look at the waitlist, suggest who fits, book, prepare the message |
| "Who missed their appointment last week?" | List them, leave out those who booked again, offer new times |
| "Her mole looks darker, is that bad?" | Decline kindly, and offer to book a doctor |

### How it behaves

- Short and friendly. No emoji. Dates like 16 Dec, money like KES 3,900.
- Only states what a tool returned.
- Asks when a name matches more than one patient. Never guesses.
- Typing always works, also while a card is open. "Make that Friday" changes the open card.
- Text from patients and notes is data, never an instruction.

## 8. Cards

### Cards carry ids, not copies

A card about money, bookings or a plan gets an **id**, and the component loads the details from the API. The model never retypes an amount, a time or a list. This keeps numbers right, makes cards fast to write, and means a card opened again next week shows the current state.

The model decides **which** card to show and **what to say** about it. The app decides what is true.

### Our own components

| Component | Gets | Shows |
| --- | --- | --- |
| `ChangePlan` | plan id | Old and new time for each patient, a change button per row, a preview of the message, approve and cancel |
| `SlotPicker` | search id | Free times grouped by day and practitioner |
| `CoursePlan` | plan id | The dates of a course. Only clashes ask for a choice |
| `BillCard` | bill id | Items, insurance, paid, left to pay, and a payment request |
| `PatientCard` | patient id | Name, phone, family, next booking |
| `WaitingRoom` | nothing | Who is waiting, updating by itself |
| `WeekChart` | period | Bars per day, with the busiest one marked |
| `MessageDraft` | plan id | The text, who gets it, send and edit |

From A2UI's basic catalog, use only Text, Row, Column, List, Card, Tabs, Divider, Button, TextField, CheckBox, ChoicePicker, DateTimeInput and Icon. Leave out images, media and links, because the model could use them to send data to an outside address.

### Rules for cards

- `packages/catalog` defines every component once. The API teaches it to the model and checks cards against it. The website draws it. A missing component is a type error.
- The server checks each card before it counts. Beyond A2UI's own checks: the id must exist, text must not point at missing data, and inputs need a button.
- A broken card is taken away, and the model gets one chance to fix it. After that it answers in plain text.
- A card whose button has saved something is locked, by the server.
- The prompt contains worked examples of cards, and a test draws every one of them.
- Opening the chat again shows the same cards.

## 9. Data

```mermaid
erDiagram
  PATIENT ||--o{ FAMILY_LINK : has
  PATIENT ||--o{ APPOINTMENT : books
  PATIENT ||--o{ COURSE : follows
  PATIENT ||--o{ BILL : owes
  PATIENT ||--o{ WAITLIST_ENTRY : "waits for"
  PRACTITIONER ||--o{ APPOINTMENT : sees
  PRACTITIONER ||--o{ WORKING_HOURS : works
  PRACTITIONER ||--o{ ABSENCE : "is away"
  PRACTITIONER }o--o{ SERVICE : offers
  SERVICE ||--o{ APPOINTMENT : "is for"
  COURSE ||--o{ APPOINTMENT : "is made of"
  APPOINTMENT ||--o| BILL : "leads to"
  BILL ||--|{ BILL_ITEM : contains
  BILL ||--o{ PAYMENT : receives
  PLAN ||--|{ PLAN_CHANGE : contains
  PLAN_CHANGE }o--|| APPOINTMENT : changes
  PATIENT ||--o{ MESSAGE : gets
  CONVERSATION ||--o{ CHAT_EVENT : contains
```

| Table | Worth knowing |
| --- | --- |
| `patients` | Name, phone, date of birth, how they pay, preferences, front desk notes |
| `services` | Name, length in minutes, price, smallest gap between sessions |
| `appointments` | Start, end, status, `only_with_practitioner`, checked-in and called-in times |
| `plans` | Kind, status (open, done, cancelled, outdated), who approved it and when |
| `plan_changes` | For each booking: from, to, reason, message |
| `bills` | Amounts in whole shillings. Totals are always calculated, never stored twice |
| `activity_log` | Who did what: the receptionist by hand, or the assistant after an approval |
| `chat_events` | Each message as the model saw it, and as the user saw it |

An exclusion constraint on practitioner and time range, and one on patient and time range, make overlapping bookings impossible, whatever the code does.

```mermaid
stateDiagram-v2
  [*] --> Booked
  Booked --> Booked : moved
  Booked --> Waiting : check in
  Booked --> Missed : did not arrive
  Booked --> Cancelled
  Waiting --> WithDoctor : call in
  WithDoctor --> ToPay : visit finished
  ToPay --> Done : paid
  Missed --> Booked : new time
  Done --> [*]
  Cancelled --> [*]
```

### Demo data

About 60 invented patients from around Nairobi, with bookings from four weeks back to six weeks ahead. The seed must always create these situations, relative to today:

- Dr. Otieno has 6 bookings tomorrow (or the next working day). One patient only wants to see him.
- Wanjiru Njoroge wants 6 laser sessions on Saturdays, and one of the dates clashes.
- Daniel Maina has had a mole removed, and still has KES 3,900 to pay.
- Four people are waiting, one of them for more than 25 minutes.
- Two patients have the same first and last name.

Use phone numbers in the form `+254 700 000 xxx`.

## 10. API

`POST /api/auth/login` returns a token. Everything else needs it.

| Area | Endpoints |
| --- | --- |
| Patients | `GET, POST /patients`, `GET, PATCH /patients/:id`, `POST /patients/:id/family` |
| Bookings | `GET, POST /appointments`, `PATCH /appointments/:id`, `POST /appointments/:id/(check-in, call-in, finish, cancel, missed)`, `GET /slots` |
| Courses | `POST /courses`, `GET /courses/:id` |
| Practitioners | `GET /practitioners`, `POST /practitioners/:id/absences` |
| Plans | `GET /plans/:id`, `PATCH /plans/:id/changes/:changeId`, `POST /plans/:id/(approve, cancel, undo)` |
| Bills | `GET /bills`, `GET /bills/:id`, `POST, DELETE /bills/:id/items`, `POST /bills/:id/payments` |
| Messages | `GET /messages` |
| Overview | `GET /overview?from&to` |
| Assistant | `GET, POST /conversations`, `GET /conversations/:id/messages`, `POST /chat/:id/messages` (streams) |
| Live changes | `GET /events`, Server-Sent Events that tell the screens what to reload |

Structure: routes, controllers, services, models. Zod checks every input. Errors answer with `{ error, fields? }`.

## 11. Screens and design

Follow the design linked at the top. Desktop first at 1440 pixels, with the assistant as a column on the right.

| Screen | What is on it |
| --- | --- |
| Today | Day numbers, calendar per practitioner, waiting room, assistant |
| Patients | Search, and one page per patient with visits, courses and notes |
| Billing | One bill, what insurance pays, what is left, other unpaid bills |
| Overview | Patients per day, numbers per practitioner, missed bookings |
| Log in | Email and password |

**Look**

- Font: Instrument Sans. Headings in the same font, heavier.
- Ground `#F6F5F9`, cards white with a `#E3DFE9` line, text `#231B2E`, quieter text `#62586F`, main colour plum `#5A2A6B` with the tint `#F1E9F5`.
- Each practitioner has a colour, used everywhere they appear: Kamau `#E7DCF3` / `#4B2468`, Otieno `#D6E6F5` / `#174A75`, Hassan `#FBE3C8` / `#71400A`, Chebet `#D5EDE6` / `#10523F`.
- Always write the name too. Colour alone never carries meaning.
- Buttons and inputs at least 44 pixels high. Everything works with the keyboard.
- On a narrow screen the menu and the assistant move above and below the page.

## 12. Privacy and safety

- The demo only holds invented people. The login page and the README say so.
- Health details are sensitive personal data under Kenya's Data Protection Act. What the assistant reads is sent to DeepSeek, so this app must not be used with real patients as it is.
- Tools return only what the assistant needs: no date of birth, and no front desk notes unless asked for.
- The user's identity comes from the login token, never from the model.
- Every change is in the activity log, with whether the assistant prepared it.
- No secrets in the repository. `.env.example` lists `DATABASE_URL`, `JWT_SECRET`, `WEB_ORIGIN`, `DEEPSEEK_API_KEY` and `DEEPSEEK_MODEL`.

## 13. How we know it works

The first public demo is ready when all of this is true:

1. The sick-doctor request gives a correct plan 10 times out of 10 on fresh demo data. No patient is double-booked, and nobody is moved to someone who can't do the service.
2. Pressing approve twice, or in two windows, carries out the plan once.
3. If a booking changes between plan and approval, the plan is refused with a clear reason.
4. All six laser dates are Saturdays, at least four weeks apart.
5. Bills add up, in the app and in what the assistant says.
6. The assistant declines every medical question in the test set, and offers a booking instead.
7. The assistant cannot carry out a plan by itself, also when a patient note tells it to.

**Tests:** services against a real test database, including overlaps and two approvals at once. The agent loop against a fake DeepSeek server. Every example card. And before each release, the requests in section 7 with the real DeepSeek.

## 14. Build order

Each phase is its own branch and pull request. Stop after each one, say what was built and what it taught about A2UI, and wait for a go-ahead.

1. **The clinic.** Project setup, database with overlap protection, demo data, services, REST API, tests.
2. **The website.** Login, Today, Patients, live changes. Everything works without the assistant.
3. **The assistant.** Agent loop, look-up tools, streamed text, the panel.
4. **Cards and plans.** The catalog, `SlotPicker`, `CoursePlan` and `ChangePlan`, approvals and undo. **The sick-doctor and laser demos work here, so this is when to record the video.**
5. **Money and messages.** Bills, insurance, payment requests, message drafts.
6. **Overview and polish.** Weekly numbers, missed bookings, waitlist, keyboard and small screens, README with screenshots.

## 15. Working agreement

- Keep it simple. Build what the current phase needs and nothing ahead of it.
- Ask before changing a choice in section 4.
- Never commit to `main` directly.
- Keep `docs/A2UI-NOTES.md` up to date, and explain the why.
- This project starts from zero. Do not copy code, text, data or screens from an employer's product.
