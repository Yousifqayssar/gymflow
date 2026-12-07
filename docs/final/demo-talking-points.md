# GymFlow – Demonstration and Talking Points

No formal presentation: a short live demonstration of the website, explaining **(1) what I developed and accomplished, (2) the methods and technologies, (3) the challenges, (4) the remaining issues and limitations**. About 5–8 minutes. Use your own words – these are reminders, not a script.

## Before you start

- [ ] The day before: the online demo data must be fresh (demo classes only cover 14 days) – ask for the reseed, or use the local version.
- [ ] Open <https://gymflow-bw46.onrender.com> a minute early so the free server is awake.
- [ ] Two browser windows: **Elif** (`elif@demo.gymflow.local` / `demo1234`) and the **Admin** (private window).
- [ ] Backup: the local version (`docker compose up -d`, then `npm run dev` in `server/` and `client/`) and the screenshots in `docs/screenshots/`.

## 1. What I developed and accomplished (≈ 1 min) – show while talking

**Show:** the front page → log in as Elif → her home page.

- GymFlow is a web application that runs a gym for three roles: **admin, trainer and member**.
- Members buy a membership by card, check in with a **QR code**, **book classes**, collect **loyalty points** and follow **workout plans** from their trainer. The admin sees members, revenue and attendance on a **dashboard**.
- I built **all of it myself**: the website, the server with all the rules, the database, the tests and the online hosting.
- **Accomplished:** 26 pages, 61 API endpoints, 15 database tables; **732 automated tests, all passing**; running online; a clean install from GitHub works with the README alone.

## Live demo – the main use case (≈ 2–3 min)

1. **Elif → Classes →** pick a class → **Book this class** → "You're booked", one place less.
   *Say:* the server checks the login, the role, her membership on that day, double booking and capacity – inside one database transaction.
2. **Elif → My QR** – her code and member number.
3. **Admin → Check-in →** type her number → **Check in** → GymFlow shows her membership and points (or says why entry is refused).
4. **Admin → Home** – dashboard: members by status, revenue per month, class attendance.
5. *(If time)* **Can** (`can@demo.gymflow.local`) pays for a class: card `4000 0000 0000 0002` is declined, `4242 4242 4242 4242` is paid.

## 2. Methods and technologies (≈ 1 min) – show the architecture diagram in the README

- **Method:** step by step in stages, one week each; every feature built as a small slice (database + server + page + tests), small commits, a development log and a weekly report.
- **Website:** React (installs on a phone like an app). **Server:** Node.js with Express, a REST API in layers – route → checks → controller → service with the rules → database. **Database:** PostgreSQL with Prisma.
- **Security:** hashed passwords (bcrypt), login tokens (JWT), the role is checked on the server for every request, limit on wrong logins, security headers.
- **Testing:** three levels – API tests against a real database, screen tests, and end-to-end tests in Chrome; plus a test that tries every endpoint with every role.
- **Hosting:** Render + Neon; Docker for the local database.

## 3. Challenges and difficulties (≈ 1–2 min) – pick two or three

- **Two members, one last place.** Two bookings at the same moment could both see "1 place left". Solved with a **transaction and a row lock**; proved with a test that sends six bookings at once – exactly the free places are taken. My first version of that test passed even without the lock, so I rewrote it until it could fail.
- **Food scanner took 195 seconds.** The AI library silently retried five times when Google's model was busy. I set a 30-second budget with a fallback model and a Cancel button: now **9–19 seconds**.
- **No payment provider for Turkey** (Stripe isn't available, iyzico declined) → I built a **test payment gateway**: real card checks, declined cards, receipts, never charged twice – but no real money.
- **Reproducibility.** When I installed my own project from GitHub into an empty folder, it worked – but the README was out of date. I rewrote it and tested it again.
- **Smooth scrolling.** My first scroll animations made the page stutter (25% slow frames). I measured, found the cause and rebuilt them: 1.7% on a simulated phone.

## 4. Remaining issues and limitations (≈ 1 min) – be honest

- **Payments are test payments only** – no real money moves.
- **Not tested with real users** – the test script is ready, but no sessions were held.
- **Food scanner calories are AI estimates** – accuracy not measured.
- **Camera scanning and installing on a real phone** are not covered by automated tests.
- **One gym only**; **free hosting** sleeps when unused.
- **Next steps:** a real payment provider, user tests with a real gym, reminders before a membership expires.

## If you are asked …

| Question | Short answer and where to point |
| --- | --- |
| "Show me the code for that." | `server/src/services/booking.service.js` – `lockAndCheck` |
| "How do you know it works?" | 732 tests; `docs/traceability.md` links every requirement to its tests |
| "Can someone else run it?" | Yes – README; verified on a fresh clone (report section 6.6) |
| "What did you do yourself?" | Everything in the repository; Google Gemini, OpenStreetMap and the open-source libraries are used, not written |
| "Why no TypeScript?" | Simpler to read and explain; every input is still validated at runtime with Zod |
