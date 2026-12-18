# Project brief and decisions

## What The Archer Collective is

The Archer Collective is a private, verified community that helps adults widen their social circle through curated, in-person experiences. It is not a dating app and not a networking group. It launches in Los Angeles, and the members are mostly uncoupled adults aged 50 and over. Coupled people who share the same spirit are welcome too.

The core loop is: discover an experience, reserve and pay, show up, come back. In the club's words, it verifies before the door, curates the experience, and gets out of the way.

There are two roles. **Members** use the app, and the **Admin** (Gina) reviews applicants and curates experiences.

## Decisions made so far

| Decision | What we chose |
| --- | --- |
| Platform | A mobile-first web app that members can add to their home screen. No App Store for version one. |
| Sign-up | None in the app. People apply on archer-collective.com, and Gina creates the account once she approves them. |
| Couples | Each partner gets their own account, and the two accounts are linked. |
| 3 experiences per quarter | Counted per person. Only check-ins count, whether by QR scan or the admin marking someone present. |
| Guests | No guests on a reservation. Members refer people instead, and Gina vets them. |
| Sign-in | Email and password plus a 6-digit text code. A device can be trusted for 30 days. |
| Visual style | "Club": a parchment background, Marcellus headings, PT Serif body text, square corners, a single pill button and a plain text nav (Home · Feed · Menu). |
| Splash screen | A light Archer-green gradient. The "A" rises in, then "The Archer Collective" appears, then "You've arrived." |
| Privacy | No public directory. The roster is for members only, and members choose what others see. Verification documents never go into the app. |

## Brand

- **Logos:** in `brand/logos/`, in black for light backgrounds and ivory for dark ones.
- **Colors** (pulled from the live site): parchment `#F0EEEB`, ink `#1F160C`, olive `#6E6B3C` / `#7E7B46`, light green (sage) `#C8C59E`, line `#CFC7BB`.
- **Fonts:** Marcellus for headings and PT Serif for body text. Both are free Google Fonts.
- **Voice:** thoughtful, inviting, premium, human, optimistic.
- **Lines:** "A higher standard for connection." and "Built for the connections no algorithm could make."

## Suggested stack for the real app

The build plan recommends Next.js for the app, Supabase for the database, sign-in and storage, Stripe for payments, Resend for email, Twilio or similar for sign-in codes, and Vercel for hosting. The SQLite schema in `db/schema.sql` maps directly onto Postgres in Supabase.

## Phase 1 (launch)

Home, events and event pages, reservations and payments, monthly statements, check-in and attendance tracking, member roster and profiles, notifications, referrals, and the core admin tools.

## Phase 2

Voting on member ideas, post-event feedback, tools for member-hosted gatherings, membership pauses, and the admin dashboard.

## Still to be decided by Gina

- Membership fee and dues amounts, and whether dues are paid in the app or invoiced
- Whether the 3-per-quarter rule is enforced in the app or only tracked
- The cancellation deadline and refund rule, and whether a no-show counts
- Whether members can message each other
- The event photo policy
- Guest details: who pays and how often a guest can come
- The terms of service and privacy policy, needed before launch

## Working files on Claude.ai

These were made in Brian's Claude account, so Brian needs to share them before anyone else can open them:

- Build plan: https://claude.ai/artifact/Finuqes9FczWL7xdpduwuf
- Design file (brand board and style directions): https://claude.ai/artifact/61Bxg7acq5GC2qpV1BvLGC
- App screens canvas: https://claude.ai/artifact/UVfvtu2bUfea6bQXJMj8V2

Copies of the design and screens source are in `design/`.
