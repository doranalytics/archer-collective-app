// Rebuilds db/archer.db from db/schema.sql and fills it with fake demo data.
// Run: npm run seed   (deterministic: same data every run)
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, rmSync, existsSync } from 'node:fs';
import { scryptSync } from 'node:crypto';
import { avatarFor, fetchAvatars } from './fetch-avatars.mjs';

const ROOT = new URL('../', import.meta.url).pathname;
const DB_PATH = ROOT + 'db/archer.db';
const NOW = new Date('2026-12-18T20:00:00Z'); // "today" for the demo
const DEMO_PASSWORD = 'archer-demo';

// ---------- deterministic random ----------
let seed = 20261218;
const rand = () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const int = (a, b) => a + Math.floor(rand() * (b - a + 1));
const pick = (arr) => arr[Math.floor(rand() * arr.length)];
const chance = (p) => rand() < p;
const shuffle = (arr) => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const sample = (arr, n) => shuffle(arr).slice(0, n);
const iso = (d) => d.toISOString().replace(/\.\d{3}Z$/, 'Z');
const addHours = (d, h) => new Date(d.getTime() + h * 3600e3);
const addDays = (d, n) => addHours(d, n * 24);

// Local wall time in a time zone -> UTC Date.
function tzOffsetMs(ts, tz) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' })
    .formatToParts(new Date(ts)).filter((x) => x.type !== 'literal').map((x) => [x.type, +x.value]));
  return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - ts;
}
function zoned(y, m, d, h, min, tz) {
  const guess = Date.UTC(y, m - 1, d, h, min);
  let t = guess - tzOffsetMs(guess, tz);
  t = guess - tzOffsetMs(t, tz);
  return new Date(t);
}

// ---------- reference data ----------
const CHAPTERS = [
  ['los-angeles', 'Los Angeles', 'America/Los_Angeles'],
  ['santa-barbara', 'Santa Barbara', 'America/Los_Angeles'],
  ['palm-springs', 'Palm Springs', 'America/Los_Angeles'],
  ['new-york', 'New York', 'America/New_York'],
];
const CATEGORIES = [
  ['arts', 'Arts, culture & ideas'], ['food', 'Food, dining & conversation'], ['travel', 'Travel & discovery'],
  ['outdoor', 'Outdoor adventure & nature'], ['health', 'Health, fitness & longevity'], ['learning', 'Learning & thought leadership'],
  ['philanthropy', 'Philanthropy & service'], ['gatherings', 'Intimate gatherings & friendship'], ['music', 'Music & performance'], ['other', 'Other'],
];
const catId = (slug) => CATEGORIES.findIndex((c) => c[0] === slug) + 1;
const chId = (slug) => CHAPTERS.findIndex((c) => c[0] === slug) + 1;

const W_NAMES = ['Catherine', 'Diane', 'Margaret', 'Elaine', 'Joanna', 'Patricia', 'Lydia', 'Susan', 'Claire', 'Victoria', 'Renee', 'Helen', 'Andrea', 'Beatrice', 'Celeste', 'Nora', 'Miriam', 'Simone', 'Judith', 'Paula', 'Vivian', 'Rosalind', 'Ingrid', 'Marisol', 'Teresa', 'Gwen', 'Lorraine', 'Adele', 'Frances', 'Natalie', 'Yvonne', 'Carla', 'Eleanor', 'Priya', 'Amara', 'Keiko'];
const M_NAMES = ['Richard', 'Thomas', 'Michael', 'Daniel', 'Graham', 'Robert', 'Stephen', 'Philip', 'Anthony', 'Martin', 'Gregory', 'Leonard', 'Charles', 'Edward', 'Harold', 'Victor', 'Jonathan', 'Raymond', 'Samuel', 'Douglas', 'Andre', 'Rafael', 'Kenneth', 'Walter', 'Hiroshi', 'Omar', 'Peter', 'Alan'];
const SURNAMES = ['Hale', 'Whitaker', 'Ashford', 'Delgado', 'Morrow', 'Vance', 'Kendrick', 'Laurent', 'Prescott', 'Okafor', 'Bennett', 'Castellano', 'Sinclair', 'Hartley', 'Novak', 'Reyes', 'Lindqvist', 'Abernathy', 'Montrose', 'Takahashi', 'Ellison', 'Fairbanks', 'Grayson', 'Holloway', 'Iverson', 'Jardine', 'Kowalski', 'Mercer', 'Nakamura', 'Oduya', 'Pemberton', 'Quinlan', 'Rhodes', 'Sorensen', 'Thorne', 'Underwood', 'Valencia', 'Weston', 'Yardley', 'Zimmer', 'Calloway', 'Duarte', 'Ferrante', 'Galloway', 'Haddad', 'Langford', 'Marchetti', 'Ashby'];
const OCCUPATIONS = ['Retired architect', 'Film producer', 'Pediatrician', 'Gallery owner', 'Former litigator', 'Restaurateur', 'Interior designer', 'Venture investor', 'Professor of history', 'Landscape designer', 'Retired airline captain', 'Nonprofit director', 'Novelist', 'Executive coach', 'Wine importer', 'Cardiologist', 'Real estate developer', 'Composer', 'Photographer', 'Former tech executive', 'Yoga teacher', 'Philanthropist', 'Psychotherapist', 'Museum trustee', 'Chef', 'Documentary editor', 'Sailing instructor', 'Retired diplomat'];
const BIOS = [
  'Recently moved back to LA after twenty years in London. Happiest at a long dinner table.',
  'Splits time between Los Feliz and a cabin near Ojai. Always up for a hike that ends with coffee.',
  'Kids are grown and I finally have time for the things I kept postponing: opera, travel, tennis.',
  'Collector of first editions and bad puns. Looking for people who like a good question.',
  'Learning Italian, badly. Would love company for gallery openings and jazz nights.',
  'Former marathoner, current walker. I cook for friends most Sundays.',
  'Curious about almost everything. Ask me about my year living on a boat.',
  'I believe the best friendships start with a shared adventure.',
  'Grew up in Mexico City, live in Santa Monica. Food, art and long conversations.',
  'Spend winters in Palm Springs and summers wherever my grandchildren are.',
  'Started painting at 58. Still terrible, still delighted.',
  'Board member at a literacy nonprofit. Reader, swimmer, occasional ukulele.',
];
const DIETARY = ['Vegetarian', 'Gluten-free', 'No shellfish', 'Pescatarian', 'Dairy-free', 'Nut allergy (severe)'];
const ACCESS = ['Prefers seating with back support', 'Limited stairs, please', 'Hearing aid: quieter table if possible'];

// ---------- event templates ----------
// [title, category, chapter, venue, address, lat, lng, price $, capacity, dress code, hour, summary]
const T = [
  ['Candlelit supper at The Linden Room', 'food', 'los-angeles', 'The Linden Room', '812 N Highland Ave, Los Angeles, CA', 34.0868, -118.3386, 145, 16, 'Cocktail', 19, 'Six courses, one long table, and a chef who tells the story of every plate.'],
  ['Private tour: California modernism', 'arts', 'los-angeles', 'Silver Lake Modern House', '2300 Silver Ridge Ave, Los Angeles, CA', 34.0927, -118.2611, 85, 14, 'Smart casual', 11, 'A docent-led walk through three mid-century homes, then lunch on the terrace.'],
  ['Sunrise hike and breakfast in Griffith Park', 'outdoor', 'los-angeles', 'Griffith Observatory trailhead', '2800 E Observatory Rd, Los Angeles, CA', 34.1184, -118.3004, 45, 20, 'Hiking clothes', 7, 'An easy 3-mile loop with a view of the city waking up, then breakfast nearby.'],
  ['Jazz evening at the Blue Fern', 'music', 'los-angeles', 'The Blue Fern', '6421 Sunset Blvd, Los Angeles, CA', 34.0981, -118.3283, 95, 24, 'Evening', 20, 'A reserved section, a quartet that plays the standards, and small plates to share.'],
  ['Longevity talk with Dr. Ana Ruiz', 'health', 'los-angeles', 'Archer Salon, Brentwood', '11700 San Vicente Blvd, Los Angeles, CA', 34.0547, -118.4687, 60, 30, 'Smart casual', 18, 'A frank conversation on sleep, strength and staying curious, followed by a light supper.'],
  ['Wine and conversation: Sta. Rita Hills', 'food', 'los-angeles', 'Cellar 23', '1120 Abbot Kinney Blvd, Venice, CA', 33.9925, -118.4695, 120, 18, 'Smart casual', 18, 'Five pours with the winemaker and a question card at every seat.'],
  ['Volunteer morning at the community garden', 'philanthropy', 'los-angeles', 'Echo Park Community Garden', '1500 Echo Park Ave, Los Angeles, CA', 34.0809, -118.2591, 0, 20, 'Clothes that can get dirty', 9, 'Plant, weed and harvest alongside the garden team, then lunch together.'],
  ['Book salon: The Remains of the Day', 'learning', 'los-angeles', 'A member\u2019s home in Pasadena', 'Address shared after booking', 34.1478, -118.1445, 35, 12, 'Casual', 16, 'A small, unhurried discussion with tea and good cake.'],
  ['Opening night at the chamber orchestra', 'music', 'los-angeles', 'Zipper Hall', '200 S Grand Ave, Los Angeles, CA', 34.0531, -118.2505, 110, 20, 'Evening', 19, 'Reserved seats together, and a drink at intermission.'],
  ['Sunday supper club', 'gatherings', 'los-angeles', 'Archer Salon, Brentwood', '11700 San Vicente Blvd, Los Angeles, CA', 34.0547, -118.4687, 75, 14, 'Casual', 17, 'A relaxed home-style supper. New faces every time.'],
  ['Ceramics workshop', 'arts', 'los-angeles', 'Clay House Studio', '3400 Glendale Blvd, Los Angeles, CA', 34.1104, -118.2580, 90, 10, 'Clothes that can get dirty', 14, 'Learn to throw a bowl on the wheel. Pieces are fired and delivered two weeks later.'],
  ['Day trip: Huntington gardens', 'travel', 'los-angeles', 'The Huntington', '1151 Oxford Rd, San Marino, CA', 34.1290, -118.1145, 70, 16, 'Comfortable shoes', 10, 'A guided walk through the Japanese and desert gardens, with lunch in the rose garden.'],
  ['Pilates and brunch', 'health', 'los-angeles', 'Studio Meridian', '2425 Main St, Santa Monica, CA', 34.0037, -118.4855, 55, 12, 'Workout clothes', 9, 'A gentle mat class for all levels, then brunch across the street.'],
  ['Ideas dinner: what makes a good life', 'learning', 'los-angeles', 'The Linden Room', '812 N Highland Ave, Los Angeles, CA', 34.0868, -118.3386, 130, 16, 'Cocktail', 19, 'One big question, one long dinner. Moderated by a philosophy professor.'],
  ['Wine country weekend: Santa Ynez', 'travel', 'santa-barbara', 'Ballard Inn', '2436 Baseline Ave, Ballard, CA', 34.6345, -120.1133, 650, 12, 'Casual', 15, 'Two nights, three tastings, one memorable dinner. Lodging included.'],
  ['Sailing on the channel', 'outdoor', 'santa-barbara', 'Santa Barbara Harbor', '132 Harbor Way, Santa Barbara, CA', 34.4055, -119.6925, 180, 8, 'Layers and soft-soled shoes', 13, 'An afternoon sail toward the islands, with a captain and a picnic on board.'],
  ['Desert modern architecture walk', 'arts', 'palm-springs', 'Palm Springs Visitor Center', '2901 N Palm Canyon Dr, Palm Springs, CA', 33.8571, -116.5577, 65, 16, 'Sun hat', 10, 'A morning walk through famous mid-century neighborhoods, then lunch poolside.'],
  ['Stargazing in the desert', 'outdoor', 'palm-springs', 'Joshua Tree overlook', 'Keys View Rd, Joshua Tree, CA', 33.9254, -116.1876, 95, 14, 'Warm layers', 19, 'An astronomer, telescopes, blankets and hot cider under a very dark sky.'],
  ['Gallery walk in Chelsea', 'arts', 'new-york', 'Meet at 24th St & 10th Ave', 'W 24th St & 10th Ave, New York, NY', 40.7484, -74.0048, 50, 14, 'Smart casual', 17, 'Five galleries with a curator, then dinner around the corner.'],
  ['Supper at a West Village townhouse', 'food', 'new-york', 'A member\u2019s home in the West Village', 'Address shared after booking', 40.7358, -74.0036, 140, 12, 'Cocktail', 19, 'An intimate dinner hosted by a New York member, cooked by a private chef.'],
];

function main() {
  if (existsSync(DB_PATH)) rmSync(DB_PATH);
  const db = new DatabaseSync(DB_PATH);
  db.exec(readFileSync(ROOT + 'db/schema.sql', 'utf8'));
  db.exec('BEGIN');

  const ins = (table, row) => {
    const keys = Object.keys(row);
    const r = db.prepare(`INSERT INTO ${table} (${keys.join(',')}) VALUES (${keys.map(() => '?').join(',')})`).run(...keys.map((k) => row[k] ?? null));
    return Number(r.lastInsertRowid);
  };

  CHAPTERS.forEach(([slug, name, tz]) => ins('chapters', { slug, name, timezone: tz }));
  CATEGORIES.forEach(([slug, name]) => ins('categories', { slug, name }));

  // ---------- members ----------
  const pw = 'scrypt$demo$' + scryptSync(DEMO_PASSWORD, 'archer-demo-salt', 32).toString('hex');
  const usedNames = new Set();
  const avatars = [];
  const avatarIdx = { w: shuffle([...Array(99).keys()]), m: shuffle([...Array(99).keys()]) };
  const members = [];
  let phoneN = 100;

  function makeMember(o) {
    let first = o.first, last = o.last;
    while (!first || usedNames.has(first + last)) { first = pick(o.g === 'w' ? W_NAMES : M_NAMES); last = last && !usedNames.has(first + last) ? last : pick(SURNAMES); }
    usedNames.add(first + last);
    const av = avatarFor(o.g, avatarIdx[o.g].pop());
    avatars.push(av);
    const joined = o.joined ?? addDays(NOW, -int(20, 420));
    const id = ins('members', {
      role: o.role ?? 'member', first_name: first, last_name: last,
      email: o.email ?? `${first}.${last}@example.com`.toLowerCase(),
      phone: `+1 310 555 0${phoneN++}`, password_hash: pw,
      birth_year: o.birthYear ?? int(1950, 1975), bio: o.bio ?? pick(BIOS), occupation: o.occupation ?? pick(OCCUPATIONS),
      avatar_path: av.path, avatar_source_url: av.url,
      relationship: o.relationship ?? 'uncoupled', primary_chapter_id: o.chapter ?? 1,
      status: o.status ?? 'active',
      verified_at: iso(addDays(joined, -int(3, 10))), confidentiality_signed_at: iso(addDays(joined, -1)), code_of_conduct_accepted_at: iso(addDays(joined, -1)),
      joined_at: iso(joined),
    });
    const m = { id, first, last, g: o.g, joined, chapters: [o.chapter ?? 1], role: o.role ?? 'member', status: o.status ?? 'active' };
    // home cities: everyone has their primary; ~40% have a second
    const extra = o.extraChapters ?? (chance(0.4) ? [pick([2, 3, 4].filter((c) => c !== (o.chapter ?? 1)))] : []);
    m.chapters.push(...extra);
    m.chapters.forEach((c) => ins('member_home_cities', { member_id: id, chapter_id: c }));
    sample([...Array(9).keys()].map((i) => i + 1), int(2, 5)).forEach((c) => ins('member_interests', { member_id: id, category_id: c }));
    ins('privacy_settings', { member_id: id, show_photo: chance(0.92) ? 1 : 0, show_home_cities: chance(0.85) ? 1 : 0, show_interests: 1, hide_from_roster: chance(0.06) ? 1 : 0 });
    ins('notification_prefs', { member_id: id, new_events: 1, event_reminders: 1, waitlist_openings: chance(0.9) ? 1 : 0, club_letters: 1, attendance_nudges: chance(0.8) ? 1 : 0 });
    if (chance(0.3)) ins('member_care_notes', { member_id: id, dietary: chance(0.8) ? pick(DIETARY) : null, accessibility: chance(0.25) ? pick(ACCESS) : null });
    members.push(m);
    return m;
  }

  const admin = makeMember({ role: 'admin', g: 'w', first: 'Gina', last: 'Stryker', email: 'admin@archer.test', occupation: 'Founder, The Archer Collective', bio: 'Founder of the Archer Collective.', joined: new Date('2025-09-01T17:00:00Z'), extraChapters: [] });
  // The demo account used on the Home screen.
  const demo = makeMember({ g: 'w', first: 'Catherine', last: 'Hale', email: 'catherine@archer.test', occupation: 'Retired architect', bio: BIOS[0], birthYear: 1961, joined: new Date('2026-03-12T18:00:00Z'), extraChapters: [2] });

  for (let i = 0; i < 56; i++) {
    const g = chance(0.58) ? 'w' : 'm';
    const chapter = chance(0.82) ? 1 : pick([2, 3, 4]);
    makeMember({ g, chapter, status: i === 7 || i === 23 ? 'paused' : 'active' });
  }
  // Couples: each partner has their own account, linked both ways.
  const couples = [];
  for (let i = 0; i < 5; i++) {
    const last = pick(SURNAMES);
    const a = makeMember({ g: 'w', last, relationship: 'coupled' });
    const b = makeMember({ g: i === 3 ? 'w' : 'm', last, relationship: 'coupled', email: undefined, extraChapters: a.chapters.slice(1) });
    db.prepare('UPDATE members SET partner_id=? WHERE id=?').run(b.id, a.id);
    db.prepare('UPDATE members SET partner_id=? WHERE id=?').run(a.id, b.id);
    couples.push([a, b]);
  }
  const memberList = members.filter((m) => m.role === 'member');
  const active = memberList.filter((m) => m.status === 'active');
  const partnerOf = new Map(couples.flatMap(([a, b]) => [[a.id, b], [b.id, a]]));

  // ---------- payments: initiation + dues ----------
  let receipt = 10001;
  const card = new Map(memberList.map((m) => [m.id, [pick(['Visa', 'Mastercard', 'Amex']), String(int(1000, 9999))]]));
  const pay = (m, kind, cents, at, description, reservation_id) => ins('payments', {
    member_id: m.id, kind, amount_cents: cents, reservation_id, description, paid_at: iso(at),
    card_brand: card.get(m.id)?.[0], card_last4: card.get(m.id)?.[1], receipt_number: 'AR-' + receipt++,
  });
  for (const m of memberList) {
    pay(m, 'initiation', 150000, m.joined, 'Initiation fee (placeholder amount)');
    pay(m, 'dues', 240000, addHours(m.joined, 1), 'Annual dues (placeholder amount)');
    const renew = addDays(m.joined, 365);
    if (renew < NOW) pay(m, 'dues', 240000, renew, 'Annual dues renewal (placeholder amount)');
  }

  // ---------- events ----------
  const events = [];
  const tzOf = (chapter) => CHAPTERS[chapter - 1][2];
  function makeEvent(t, day, extra = {}) {
    const [title, cat, chap, venue, address, lat, lng, price, cap, dress, hour, summary] = t;
    const chapter = chId(chap);
    const starts = zoned(day.getUTCFullYear(), day.getUTCMonth() + 1, day.getUTCDate(), hour, hour === 7 || hour === 9 ? 30 : 0, tzOf(chapter));
    const len = price >= 600 ? 48 : cat === 'travel' ? 6 : cat === 'outdoor' && hour === 7 ? 3 : 3;
    const id = ins('events', {
      chapter_id: chapter, category_id: catId(cat), title, summary,
      description: summary + ' Spots are limited so every table stays small. Your reservation is for you only.',
      starts_at: iso(starts), ends_at: iso(addHours(starts, len)), venue_name: venue, venue_address: address, venue_lat: lat, venue_lng: lng,
      price_cents: price * 100, capacity: cap, dress_code: dress,
      cancellation_deadline_hours: price >= 600 ? 336 : price >= 100 ? 72 : 48,
      refund_rule: price >= 600 ? 'credit_only' : 'full_before_deadline',
      status: extra.status ?? 'published', host_member_id: extra.host ?? null, created_by_id: extra.host ?? admin.id,
      published_at: extra.status === 'pending_approval' ? null : iso(addDays(starts, -int(18, 40))),
    });
    const e = { id, title, chapter, price, cap, starts, status: extra.status ?? 'published', deadlineH: price >= 600 ? 336 : price >= 100 ? 72 : 48 };
    events.push(e);
    return e;
  }

  // Past: Oct 1 – Dec 16, 2026. Upcoming: Dec 19, 2026 – Mar 28, 2027.
  const laT = T.filter((t) => t[2] === 'los-angeles');
  const otherT = T.filter((t) => t[2] !== 'los-angeles');
  const dayList = (from, to, step) => { const out = []; for (let d = new Date(from); d <= to; d = addDays(d, step)) out.push(new Date(d)); return out; };
  dayList(new Date('2026-10-02T12:00:00Z'), new Date('2026-12-16T12:00:00Z'), 3).forEach((d, i) => makeEvent(laT[i % laT.length], d));
  dayList(new Date('2026-10-10T12:00:00Z'), new Date('2026-12-12T12:00:00Z'), 11).forEach((d, i) => makeEvent(otherT[i % otherT.length], d));
  dayList(new Date('2026-12-19T12:00:00Z'), new Date('2027-03-28T12:00:00Z'), 4).forEach((d, i) => makeEvent(laT[(i + 5) % laT.length], d));
  dayList(new Date('2027-01-09T12:00:00Z'), new Date('2027-03-20T12:00:00Z'), 12).forEach((d, i) => makeEvent(otherT[(i + 2) % otherT.length], d));
  // Member-hosted gatherings (Phase 2): one approved, one waiting for Gina.
  const hostA = active[4], hostB = active[11];
  makeEvent(['Morning swim and coffee at Will Rogers Beach', 'health', 'los-angeles', 'Will Rogers State Beach', '17700 Pacific Coast Hwy, Pacific Palisades, CA', 34.0369, -118.5385, 15, 10, 'Swimwear and a warm layer', 7, `Hosted by ${hostA.first}: a short ocean swim, then coffee and pastries on the sand.`], new Date('2027-01-17T12:00:00Z'), { host: hostA.id });
  makeEvent(['Piano and poetry evening', 'music', 'los-angeles', 'A member\u2019s home in Hancock Park', 'Address shared after booking', 34.0686, -118.3290, 40, 12, 'Smart casual', 19, `Hosted by ${hostB.first}: a living-room recital with readings between pieces.`], new Date('2027-02-06T12:00:00Z'), { host: hostB.id, status: 'pending_approval' });

  // ---------- reservations, check-ins, waitlists ----------
  const eligible = (e) => active.filter((m) => m.chapters.includes(e.chapter));
  // Some members are keen, some fall behind on the 3-per-quarter rule.
  const keen = new Map(memberList.map((m) => [m.id, rand()]));
  let resCount = 0;
  const reserve = (e, m, opts = {}) => {
    const reservedAt = addDays(e.starts, -int(3, 25));
    const cancelled = opts.cancel ?? chance(0.05);
    const past = e.starts < NOW;
    const noShow = !cancelled && past && chance(0.05);
    const checkedIn = !cancelled && !noShow && past;
    const id = ins('reservations', {
      event_id: e.id, member_id: m.id,
      status: cancelled ? 'cancelled' : noShow ? 'no_show' : 'confirmed',
      show_on_attendee_list: chance(0.7) ? 1 : 0, reserved_at: iso(reservedAt),
      cancelled_at: cancelled ? iso(addDays(reservedAt, 1)) : null,
      checked_in_at: checkedIn ? iso(addHours(e.starts, (int(-10, 25)) / 60)) : null,
      check_in_method: checkedIn ? (chance(0.75) ? 'qr' : 'admin') : null,
    });
    resCount++;
    if (e.price > 0) {
      pay(m, 'ticket', e.price * 100, reservedAt, `Ticket: ${e.title}`, id);
      if (cancelled) pay(m, 'refund', -e.price * 100, addDays(reservedAt, 1), `Refund: ${e.title}`, id);
    }
    return id;
  };

  for (const e of events.filter((x) => x.status === 'published')) {
    const past = e.starts < NOW;
    const pool = eligible(e).filter((m) => m.id !== demo.id).sort((a, b) => (keen.get(b.id) * rand()) - (keen.get(a.id) * rand()));
    const fill = past ? int(Math.ceil(e.cap * 0.35), Math.ceil(e.cap * 0.7)) : chance(0.25) ? e.cap : int(Math.ceil(e.cap * 0.2), Math.ceil(e.cap * 0.8));
    const chosen = new Set();
    for (const m of pool) {
      if (chosen.size >= fill) break;
      if (chosen.has(m.id)) continue;
      chosen.add(m.id);
      const p = partnerOf.get(m.id); // partners often go together, but each holds their own reservation
      if (p && chance(0.7) && chosen.size < fill && p.status === 'active' && p.chapters.includes(e.chapter)) chosen.add(p.id);
    }
    for (const id of chosen) reserve(e, members.find((m) => m.id === id));
    // Full upcoming events get a waitlist.
    if (!past && chosen.size >= e.cap) {
      pool.filter((m) => !chosen.has(m.id)).slice(0, int(2, 6)).forEach((m, i) =>
        ins('waitlist_entries', { event_id: e.id, member_id: m.id, position: i + 1, joined_at: iso(addDays(e.starts, -int(1, 6))) }));
    }
  }

  // Demo member (Catherine): 2 of 3 this quarter, 2 upcoming reservations, 1 waitlist.
  const laPast = events.filter((e) => e.chapter === 1 && e.starts < NOW && e.starts > new Date('2026-10-01'));
  const laNext = events.filter((e) => e.chapter === 1 && e.starts > NOW && e.status === 'published');
  const demoBook = (e, cancel = false) => {
    if (!db.prepare('SELECT 1 FROM reservations WHERE event_id=? AND member_id=?').get(e.id, demo.id)) reserve(e, demo, { cancel });
  };
  [laPast[3], laPast[12]].forEach((e) => demoBook(e));
  demoBook(laPast[18], true);
  [laNext[0], laNext[2]].forEach((e) => demoBook(e));
  const fullNext = laNext.find((e) => db.prepare('SELECT COUNT(*) c FROM waitlist_entries WHERE event_id=?').get(e.id).c > 0 && e.id !== laNext[0].id && e.id !== laNext[2].id);
  if (fullNext) {
    const n = db.prepare('SELECT COUNT(*) c FROM waitlist_entries WHERE event_id=?').get(fullNext.id).c;
    ins('waitlist_entries', { event_id: fullNext.id, member_id: demo.id, position: n + 1, joined_at: iso(addDays(NOW, -1)) });
  }

  // ---------- feedback on past events ----------
  for (const r of db.prepare("SELECT r.event_id, r.member_id, e.ends_at FROM reservations r JOIN events e ON e.id=r.event_id WHERE r.checked_in_at IS NOT NULL").all()) {
    if (chance(0.35)) ins('event_feedback', { event_id: r.event_id, member_id: r.member_id, rating: pick([5, 5, 5, 4, 4, 3]), comment: pick([null, 'Loved the long table format.', 'Great mix of people.', 'Would do this again.', 'A bit loud, but wonderful food.', 'The host was fantastic.']), created_at: iso(addDays(new Date(r.ends_at), 1)) });
  }

  // ---------- club letters ----------
  const letters = [
    ['October letter: a season of firsts', '2026-10-01T16:00:00Z', 'Welcome to autumn. This quarter we are trying three things for the first time: a sunrise hike, a ceramics afternoon, and our first gathering in New York. A reminder that every member commits to three experiences a quarter. It is the heart of what makes this work.'],
    ['November letter: gratitude, and a long table', '2026-11-02T16:00:00Z', 'Thank you to everyone who came out in October. Over sixty of you met someone new. This month: wine with a winemaker, a volunteer morning in Echo Park, and our Sunday supper club returns.'],
    ['December letter: closing the year', '2026-12-01T16:00:00Z', 'The year ends with jazz, an ideas dinner and the orchestra. If you are short of three experiences this quarter, there is still time. Winter in Palm Springs and a Santa Ynez weekend open for booking in January.'],
  ];
  letters.forEach(([title, at, body]) => ins('club_letters', { title, body, author_id: admin.id, published_at: at }));
  ins('club_letters', { title: 'January letter (draft)', body: 'Draft: new year, new chapters...', author_id: admin.id, published_at: null });

  // ---------- member ideas + votes ----------
  const IDEAS = [
    ['Salsa lessons for beginners', 'music', 'A four-week series so nobody has to be good on day one.'],
    ['Tide-pooling at Leo Carrillo', 'outdoor', 'Low tide in February is perfect for this.'],
    ['Cooking class: handmade pasta', 'food', 'Small group, one teacher, a lot of flour.'],
    ['Behind the scenes at the opera', 'arts', 'A backstage tour before a matinee.'],
    ['Weekend in Ojai', 'travel', 'Hot springs, a farm lunch, and a sound bath for the brave.'],
    ['Wills, trusts and estate planning talk', 'learning', 'Not glamorous, but useful. An expert Q&A.'],
    ['Food bank packing morning', 'philanthropy', 'Give back together once a quarter.'],
    ['Pickleball round robin', 'health', 'Mixed levels with a coach.'],
  ];
  IDEAS.forEach(([title, cat, details], i) => {
    const author = pick(active);
    const id = ins('ideas', { member_id: author.id, chapter_id: 1, category_id: catId(cat), title, details, status: i === 2 ? 'planned' : 'open', created_at: iso(addDays(NOW, -int(2, 60))) });
    sample(active.filter((m) => m.id !== author.id), int(3, 26)).forEach((m) => ins('idea_votes', { idea_id: id, member_id: m.id, created_at: iso(addDays(NOW, -int(0, 30))) }));
  });

  // ---------- referrals ----------
  const REF_STATUS = ['submitted', 'submitted', 'in_review', 'in_review', 'approved_guest', 'approved_guest', 'invited_to_apply', 'became_member', 'declined', 'submitted'];
  REF_STATUS.forEach((status) => {
    const g = chance(0.55) ? 'w' : 'm';
    const first = pick(g === 'w' ? W_NAMES : M_NAMES), last = pick(SURNAMES);
    const referrer = pick(active);
    const joinedMember = status === 'became_member' ? memberList.find((m) => m.id !== referrer.id && m.joined > addDays(NOW, -60)) : null;
    if (joinedMember) db.prepare('UPDATE members SET referred_by_id=? WHERE id=?').run(referrer.id, joinedMember.id);
    ins('referrals', {
      referrer_id: referrer.id, first_name: joinedMember?.first ?? first, last_name: joinedMember?.last ?? last,
      email: `${joinedMember?.first ?? first}.${joinedMember?.last ?? last}@example.com`.toLowerCase(),
      note: pick(['Old friend from college, just moved to LA.', 'We met hiking. Very curious person.', 'Recently widowed and looking for community.', 'My neighbor, loves food and art.']),
      status, created_at: iso(addDays(NOW, -int(3, 90))), member_id: joinedMember?.id,
    });
  });

  // ---------- pauses ----------
  memberList.filter((m) => m.status === 'paused').forEach((m) =>
    ins('membership_pauses', { member_id: m.id, quarter: '2026-Q4', reason: pick(['Spending the season in Lisbon', 'Recovering from knee surgery']), status: 'approved', requested_at: '2026-09-20T17:00:00Z', decided_at: '2026-09-22T17:00:00Z' }));
  ins('membership_pauses', { member_id: active[20].id, quarter: '2027-Q1', reason: 'Living at our place in Mexico through March', status: 'requested', requested_at: iso(addDays(NOW, -2)) });

  // ---------- reports + blocks ----------
  ins('reports', { reporter_id: active[9].id, subject_id: active[30].id, details: 'Kept pressing for my phone number after I declined.', status: 'reviewed', created_at: '2026-11-08T05:00:00Z' });
  ins('reports', { reporter_id: active[15].id, event_id: laPast[6].id, details: 'Venue was hard to find and there was no signage.', status: 'open', created_at: iso(addDays(NOW, -4)) });
  ins('blocks', { blocker_id: active[9].id, blocked_id: active[30].id, created_at: '2026-11-08T05:05:00Z' });

  db.exec('COMMIT');

  // ---------- summary ----------
  const count = (t) => db.prepare(`SELECT COUNT(*) c FROM ${t}`).get().c;
  console.log('Seeded', DB_PATH);
  for (const t of ['chapters', 'categories', 'members', 'events', 'reservations', 'waitlist_entries', 'payments', 'club_letters', 'ideas', 'idea_votes', 'referrals', 'membership_pauses', 'event_feedback', 'reports']) console.log(`  ${t.padEnd(18)} ${count(t)}`);
  console.log(`  demo login: catherine@archer.test / ${DEMO_PASSWORD}   admin: admin@archer.test / ${DEMO_PASSWORD}`);
  db.close();
  return avatars;
}

const avatars = main();
const r = await fetchAvatars(avatars);
console.log(`Avatars: ${r.fetched} downloaded, ${r.skipped} already on disk, ${r.failed} failed (public/avatars/)`);
