# The Archer Collective · member app

Everything built so far for The Archer Collective's member app: a clickable demo, a local SQLite database full of fake data, the screen designs, the brand logos, and the decisions made along the way.

- **Live demo (no login):** https://archer-demo.vercel.app
- **Demo database, read-only:** https://archer-demo.vercel.app/data
- **Starting with Claude Code?** Open [`docs/START-HERE.md`](docs/START-HERE.md).

Nothing in this repo is real member data. Every name, photo, event and payment is invented, and the profile photos are free placeholder portraits from randomuser.me.

## What's in here

| Folder | What it is |
| --- | --- |
| `demo/` | The clickable demo app (plain HTML, CSS and JavaScript, no build step). This is what's live on Vercel. |
| `db/` | `schema.sql` (the database design) and `archer.db` (SQLite, filled with fake data). |
| `scripts/` | `seed.mjs` rebuilds the database. `export-demo.mjs` and `export-tables.mjs` copy it into the demo. |
| `public/avatars/` | Placeholder profile photos used by the seed data. |
| `brand/logos/` | Gina's logos: the arch "A" mark and "The Archer Collective" wordmark, in black and ivory, full size and trimmed. |
| `design/app-screens/` | Source of the 21 designed app screens (sign-in through receipts), with notes on each. |
| `design/brand-file/` | The brand board, the rebuilt website home page, and the five style directions that were explored. |
| `docs/` | The project brief, the decisions so far, the screen list, and what's left to build. |

## Run it on your computer

You need Node.js 22.13 or newer.

```bash
npm run seed                                   # rebuild db/archer.db (same fake data every time)
node --no-warnings scripts/export-demo.mjs     # copy the data and photos into demo/
node --no-warnings scripts/export-tables.mjs   # refresh the /data table browser
npx serve demo                                 # open the demo at http://localhost:3000
```

## Deploy the demo to Vercel

```bash
cd demo
npx vercel@latest deploy --prod
```

The first time, Vercel asks you to sign in and name the project.

## Demo logins (for the real app later)

The demo doesn't need a login. The database still has sign-in details for when real sign-in gets built. Every account uses the password `archer-demo`.

- Member: `catherine@archer.test` (Catherine Hale). She has 2 of 3 experiences attended this quarter, 2 upcoming reservations, 1 cancellation and 1 waitlist spot.
- Admin: `admin@archer.test` (Gina).

## Rules built into the data

- There's no sign-up or onboarding in the app. People apply on the website, and an account exists once Gina approves them.
- Each partner in a couple has their own account. The two accounts are linked by `partner_id`.
- The 3 experiences per quarter count per person, and only check-ins count. See `v_quarter_attendance`.
- A reservation is for one member only, so there are no guests. Full events have a waitlist.
- Event times are stored in UTC and shown in the chapter's own time zone.
- Dietary and accessibility notes are visible only to the admin and venues.
- Initiation ($1,500) and dues ($2,400 a year) are placeholder amounts.
