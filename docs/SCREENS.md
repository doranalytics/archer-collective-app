# Screens: what's designed, what's in the demo, what's left

The source for every designed screen is in `design/app-screens/` (one `.dc.html` file per screen, plus `canvas.json` with the notes). These files were made in Claude's design canvas, so they don't open on their own in a browser. Read them as a spec for layout, copy and behavior.

Status key: **Demo** means it's built and clickable at https://archer-demo.vercel.app. **Design** means it's designed but not yet in the demo. **To do** means it's neither.

## Set 1 · Sign-in and app shell
| Screen | File | Status |
| --- | --- | --- |
| Sign in | Main.dc.html | Design. The demo skips sign-in. |
| Enter your 6-digit code | Verify.dc.html | Design |
| Reset password | Reset.dc.html | Design |
| Home | Home.dc.html | Demo |
| Feed | Feed.dc.html | Demo |
| Menu | Menu.dc.html | Demo |
| Splash screen | (demo only) | Demo |

## Set 2 · Profiles, privacy and roster
| Screen | File | Status |
| --- | --- | --- |
| My profile | Profile.dc.html | Demo |
| Edit profile | EditProfile.dc.html | Design |
| Privacy | Privacy.dc.html | Demo (as Settings) |
| Member roster | Roster.dc.html | Demo |
| Another member's profile | MemberProfile.dc.html | Demo |

## Set 3 · Experiences and calendar
| Screen | File | Status |
| --- | --- | --- |
| Upcoming experiences | Experiences.dc.html | Demo |
| Event detail | EventDetail.dc.html | Demo |
| My reservations calendar | Calendar.dc.html | Design. The demo has a list view. |
| Admin: new experience | AdminEvent.dc.html | Design |

## Set 4 · Reservations, payments and waitlist
| Screen | File | Status |
| --- | --- | --- |
| Reserve and pay | Reserve.dc.html | Demo (as a bottom sheet) |
| You're going | Confirmed.dc.html | Design. The demo shows "You're going" on the event. |
| Full: join the waitlist | SoldOut.dc.html | Demo |
| A spot opened | SpotOpen.dc.html | Design |
| My reservation | ReservationDetail.dc.html | Design |
| Receipt | Receipt.dc.html | Design. The demo has statements. |

## Not designed yet (from Gina's doc)
- Monthly statement detail and dues renewal
- Club letter reader (the demo has a simple version)
- Refer someone (the demo has a simple form)
- Notifications settings (the demo has a simple version)
- Code of conduct and report a concern (the demo has simple versions)
- Check-in: the member's QR code and the admin scanner
- Admin tools: applications and referrals, attendance by member, waitlists, writing the club letter, reports, exports, pauses, and the dashboard
- Phase 2: voting on ideas, post-event feedback, member-hosted gatherings, membership pause
