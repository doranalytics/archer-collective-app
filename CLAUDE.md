# The Archer Collective member app

Read `README.md` and `docs/` first. The owner is Gina, the club's founder. She isn't technical, so explain each step plainly and let her do any account sign-ups, passwords and verification codes herself.

- The **demo** in `demo/` is plain HTML, CSS and JavaScript with no build step. `demo/app.js` is a small hash router (`#/`, `#/experiences`, `#/event/:id`, `#/feed`, `#/menu`, `#/roster`, `#/member/:id`, ...). It reads `demo/data.json`. Changes a visitor makes are saved in their browser's localStorage.
- The **data** lives in `db/archer.db` (SQLite), built by `npm run seed` from `db/schema.sql` and `scripts/seed.mjs`. After changing the seed, run `node --no-warnings scripts/export-demo.mjs` and `node --no-warnings scripts/export-tables.mjs`. All data is fake, and "today" is fixed at 2026-12-18.
- **Designs:** `design/app-screens/*.dc.html` hold the spec for each screen, with notes in `canvas.json`. Treat them as a reference, since they don't run on their own. `docs/SCREENS.md` is the checklist of what's built.
- **Style ("Club"):** parchment `#F0EEEB`, ink `#1F160C`, olive `#6E6B3C`, sage `#C8C59E`, lines `#CFC7BB`. Marcellus for headings, PT Serif for body text. Square corners, pill buttons, and the text nav HOME · FEED · MENU. Logos are in `brand/logos/` and `demo/brand/`.
- **Rules:** there's no sign-up in the app. Each partner in a couple has their own account. The 3 experiences per quarter count per person, and only check-ins count. There are no guests on reservations. Event times show in the chapter's own time zone. Dietary and accessibility notes are visible only to the admin.
- **Deploy:** Vercel serves the `demo/` folder as a static site (set Root Directory to `demo`, with no build command).
- Never put real member data, keys or passwords in this repo.
