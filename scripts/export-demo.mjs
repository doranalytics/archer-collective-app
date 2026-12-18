// Exports the seeded database to demo/data.json and copies avatars, for the static demo app.
import { DatabaseSync } from 'node:sqlite';
import { writeFileSync, cpSync } from 'node:fs';
const ROOT = new URL('../', import.meta.url).pathname;
const db = new DatabaseSync(ROOT + 'db/archer.db', { readOnly: true });
const all = (sql, ...a) => db.prepare(sql).all(...a);
const ME = 2;
const data = {
  now: '2026-12-18T20:00:00Z',
  meId: ME,
  chapters: all('SELECT id, slug, name, timezone FROM chapters'),
  categories: all('SELECT id, slug, name FROM categories'),
  members: all(`SELECT m.id, m.first_name, m.last_name, m.role, m.bio, m.occupation, m.avatar_path, m.relationship, m.partner_id,
      m.primary_chapter_id, m.status, m.joined_at, p.show_photo, p.show_home_cities, p.show_interests, p.hide_from_roster,
      (SELECT json_group_array(chapter_id) FROM member_home_cities h WHERE h.member_id=m.id) AS cities,
      (SELECT json_group_array(category_id) FROM member_interests i WHERE i.member_id=m.id) AS interests
    FROM members m JOIN privacy_settings p ON p.member_id=m.id`).map((m) => ({ ...m, cities: JSON.parse(m.cities), interests: JSON.parse(m.interests) })),
  events: all(`SELECT e.*, a.reserved, a.spots_left, a.waitlisted FROM events e JOIN v_event_availability a ON a.event_id=e.id WHERE e.status IN ('published','pending_approval') ORDER BY starts_at`),
  reservations: all('SELECT id, event_id, member_id, status, show_on_attendee_list, reserved_at, checked_in_at FROM reservations'),
  waitlist: all('SELECT event_id, member_id, position FROM waitlist_entries'),
  myPayments: all('SELECT kind, amount_cents, description, paid_at, card_brand, card_last4, receipt_number FROM payments WHERE member_id=? ORDER BY paid_at DESC', ME),
  attendance: all('SELECT * FROM v_quarter_attendance'),
  letters: all('SELECT id, title, body, published_at FROM club_letters WHERE published_at IS NOT NULL ORDER BY published_at DESC'),
  ideas: all(`SELECT i.id, i.title, i.details, i.status, i.created_at, i.member_id, i.category_id, (SELECT COUNT(*) FROM idea_votes v WHERE v.idea_id=i.id) votes,
      EXISTS(SELECT 1 FROM idea_votes v WHERE v.idea_id=i.id AND v.member_id=?) mine FROM ideas i ORDER BY votes DESC`, ME),
};
writeFileSync(ROOT + 'demo/data.json', JSON.stringify(data));
cpSync(ROOT + 'public/avatars', ROOT + 'demo/avatars', { recursive: true });
console.log('events', data.events.length, 'members', data.members.length, 'bytes', JSON.stringify(data).length);
