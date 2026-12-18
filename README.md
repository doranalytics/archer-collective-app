# Archer Collective app: local backend (demo data)

A local SQLite database full of fake data for the Archer Collective member app demo.
Nothing here is real: names, emails, phones, events and payments are invented, and photos are free placeholder portraits from randomuser.me.

## Use it

```bash
npm run seed      # rebuild db/archer.db from scratch (same data every run)
npm run db        # open it in the sqlite3 shell
```

Needs Node 22.13+ (uses the built-in `node:sqlite`, no packages to install).

- Database: `db/archer.db`
- Schema: `db/schema.sql`
- Seed: `scripts/seed.mjs` ("today" is fixed at 2026-12-18 so the data always looks current for the demo)
- Profile photos: `public/avatars/*.jpg` (path stored in `members.avatar_path`)

## Demo logins

All accounts share the password `archer-demo` (stored as a hash in `members.password_hash`).

- Member: `catherine@archer.test` (Catherine Hale). Built for the Home screen: 2 of 3 attended this quarter, 2 upcoming reservations, 1 cancellation, 1 waitlist spot.
- Admin: `admin@archer.test` (Gina).

## Rules built in

- No onboarding in the app. Members apply on the website; accounts exist once approved (`verified_at`, `confidentiality_signed_at`).
- Each partner in a couple has their own account, linked by `partner_id`. They reserve, pay and are counted separately.
- 3 experiences per quarter is per person. Only check-ins count (`reservations.checked_in_at`). See `v_quarter_attendance`.
- One reservation is for one member. No guests. Full events have a waitlist.
- Events store times in UTC and show in their chapter's time zone (`chapters.timezone`).
- Dietary and accessibility notes live in `member_care_notes` (admin and venues only).
- Initiation ($1,500) and dues ($2,400/yr) are placeholder amounts until Gina sets them.

## Handy views

- `v_quarter_attendance`: attended vs required, per member per quarter
- `v_event_availability`: capacity, reserved, spots left, waitlist count
- `v_monthly_statements`: each member's monthly tickets, refunds and dues
- `v_roster`: what members see of each other, with privacy settings applied

## Clickable demo (no login)

`demo/` is a static, login-free version of the member app, using this data.
Live at https://archer-demo.vercel.app (Vercel project `archer-demo`).

```bash
npm run seed && node --no-warnings scripts/export-demo.mjs   # refresh demo/data.json and avatars
cd demo && npx vercel@latest deploy --prod --yes --scope doranalytics
```
