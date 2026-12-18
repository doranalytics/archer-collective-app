// Archer member app: login-free click-through demo. All data is fake (see data.json).
(async function () {
  const D = await (await fetch('data.json')).json();
  const NOW = new Date(D.now);
  const ME = D.meId;
  const app = document.getElementById('app');
  const KEY = 'archer-demo-v1';

  // ---------- state (demo changes live in this browser only) ----------
  const fresh = () => ({ reserved: {}, cancelled: {}, waitlisted: {}, unwaitlisted: {}, votes: {}, prefs: {}, privacy: {}, referrals: [] });
  let S = Object.assign(fresh(), JSON.parse(localStorage.getItem(KEY) || '{}'));
  const save = () => localStorage.setItem(KEY, JSON.stringify(S));
  document.getElementById('reset').onclick = () => { S = fresh(); save(); toast('Demo reset'); go('#/'); render(); };

  // ---------- lookups ----------
  const byId = (arr) => Object.fromEntries(arr.map((x) => [x.id, x]));
  const M = byId(D.members), E = byId(D.events), CH = byId(D.chapters), CAT = byId(D.categories);
  const me = M[ME];
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const name = (m) => `${m.first_name} ${m.last_name}`;
  const ini = (m) => m.first_name[0] + m.last_name[0];
  const avatar = (m, cls = '') => (m.show_photo || m.id === ME) && m.avatar_path
    ? `<img class="av ${cls}" src="${esc(m.avatar_path)}" alt="">`
    : `<span class="av ${cls}" aria-hidden="true">${esc(ini(m))}</span>`;
  const money = (c) => (c < 0 ? '−' : '') + '$' + (Math.abs(c) / 100).toLocaleString('en-US', { minimumFractionDigits: Math.abs(c) % 100 ? 2 : 0 });
  const tz = (e) => CH[e.chapter_id].timezone;
  const fmt = (iso, zone, opts) => new Intl.DateTimeFormat('en-US', { timeZone: zone, ...opts }).format(new Date(iso));
  const when = (e) => `${fmt(e.starts_at, tz(e), { weekday: 'short', month: 'short', day: 'numeric' })} · ${fmt(e.starts_at, tz(e), { hour: 'numeric', minute: '2-digit', timeZoneName: 'short' })}`;
  const upcoming = (e) => new Date(e.starts_at) > NOW;

  // My reservation status for an event, with demo changes applied.
  function myStatus(e) {
    if (S.reserved[e.id]) return 'going';
    const r = D.reservations.find((x) => x.event_id === e.id && x.member_id === ME);
    if (r && r.status === 'confirmed' && !S.cancelled[e.id]) return r.checked_in_at ? 'attended' : 'going';
    if (S.waitlisted[e.id]) return 'waitlist';
    if (D.waitlist.some((w) => w.event_id === e.id && w.member_id === ME) && !S.unwaitlisted[e.id]) return 'waitlist';
    return null;
  }
  function spotsLeft(e) {
    let n = e.spots_left;
    if (S.reserved[e.id]) n--;
    if (S.cancelled[e.id]) n++;
    return Math.max(0, n);
  }
  const attendees = (e) => D.reservations.filter((r) => r.event_id === e.id && r.status !== 'cancelled' && r.member_id !== ME).map((r) => ({ m: M[r.member_id], show: !!r.show_on_attendee_list }));
  const quarterCount = () => {
    const a = D.attendance.find((x) => x.member_id === ME && x.quarter === '2026-Q4');
    return a ? a.attended : 0;
  };
  const myUpcoming = () => D.events.filter((e) => upcoming(e) && ['going', 'waitlist'].includes(myStatus(e)));

  // ---------- shell ----------
  const navTab = (tab) => `<nav class="nav" aria-label="Main">
    <a href="#/" ${tab === 'home' ? 'aria-current="page"' : ''}>HOME</a>
    <a href="#/feed" ${tab === 'feed' ? 'aria-current="page"' : ''}>FEED</a>
    <a href="#/menu" ${tab === 'menu' ? 'aria-current="page"' : ''}>MENU</a></nav>`;
  const backBar = (href, label = 'BACK') => `<div class="top"><a class="back" href="${href}"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>${label}</a></div>`;
  const chev = `<svg class="chev" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#6E6B3C" stroke-width="1.8" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>`;
  const page = (top, body, tab) => `${top}<main class="scroll">${body}</main>${navTab(tab)}`;

  function eventCard(e) {
    const st = myStatus(e), left = spotsLeft(e);
    const right = st === 'going' ? '<span class="status">You’re going</span>' : st === 'waitlist' ? '<span class="status muted">On the waitlist</span>'
      : left === 0 ? '<span class="status muted">Full · join waitlist</span>' : `<span class="status">${left} spot${left === 1 ? '' : 's'} left</span>`;
    return `<a class="ev" href="#/event/${e.id}">
      <div class="band"><span class="big">${esc(fmt(e.starts_at, tz(e), { day: 'numeric' }))}<br><span class="label" style="color:#C9C2B6">${esc(fmt(e.starts_at, tz(e), { month: 'short' }))}</span></span><span>${esc(CAT[e.category_id].name)}</span></div>
      <span class="label">${esc(when(e))}</span>
      <span class="title">${esc(e.title)}</span>
      <span style="font-size:14px">${esc(e.venue_name)} · ${esc(CH[e.chapter_id].name)} · ${e.price_cents ? money(e.price_cents) : 'Free'}</span>
      <span class="between small"><span class="muted">${e.host_member_id ? 'Hosted by ' + esc(M[e.host_member_id].first_name) : 'Club experience'}</span>${right}</span>
    </a>`;
  }

  // ---------- screens ----------
  const R = {};

  R.home = () => {
    const n = quarterCount();
    const mine = myUpcoming();
    const hour = 17; // demo "now" is an LA evening
    const items = mine.length ? mine.map((e) => `<li><a class="item" href="#/event/${e.id}">
        <span style="display:flex;flex-direction:column;gap:4px;min-width:0"><span class="label">${esc(when(e))}</span>
        <span class="serif" style="font-size:19px">${esc(e.title)}</span>
        <span class="small muted">${esc(e.venue_name)}${myStatus(e) === 'waitlist' ? ' · On the waitlist' : ''}</span></span>${chev}</a></li>`).join('')
      : '';
    return page(`<header class="top"><a class="wordmark" href="#/" aria-label="Archer home"><img src="brand/a-black.png" alt="" height="30"><span>ARCHER</span></a><a href="#/me" aria-label="My profile">${avatar(me)}</a></header>`, `
      <h1>Good ${hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : 'evening'}, ${esc(me.first_name)}</h1>
      <div style="display:flex;flex-direction:column;gap:10px" class="rule">
        <div class="between"><span class="label">This quarter</span><span class="serif" style="font-size:22px">${n} <span class="muted">of 3 attended</span></span></div>
        <div class="progress" aria-hidden="true">${[0, 1, 2].map((i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</div>
        <p class="small muted" style="margin:0 0 14px">${n >= 3 ? 'You’ve met this quarter’s commitment. Thank you.' : `${3 - n} more by December 31 to meet this quarter’s commitment.`}</p>
      </div>
      <section style="display:flex;flex-direction:column;gap:4px">
        <div class="between"><h2 class="label">My reservations</h2><a class="small" href="#/reservations">See all</a></div>
        ${mine.length ? `<ul class="list">${items}</ul>` : `<div class="empty"><span class="serif" style="font-size:20px">Nothing reserved yet</span><span class="small muted">Your upcoming experiences will show here.</span></div>`}
      </section>
      <a class="btn" href="#/experiences" style="align-self:center">Explore experiences</a>`, 'home');
  };

  R.experiences = (q) => {
    const mineCities = me.cities;
    const c = q.c ? +q.c : 0;
    const list = D.events.filter((e) => upcoming(e) && e.status === 'published' && (c ? e.chapter_id === c : mineCities.includes(e.chapter_id)));
    const chips = [[0, 'My cities'], ...D.chapters.map((x) => [x.id, x.name])];
    return page(backBar('#/', 'HOME'), `
      <h1>Experiences</h1>
      <div class="chips" role="group" aria-label="Choose a chapter">${chips.map(([id, l]) => `<button type="button" class="chip" aria-pressed="${id === c}" data-go="#/experiences${id ? '?c=' + id : ''}">${esc(l)}</button>`).join('')}</div>
      <span class="small muted" style="margin-top:-10px">Times are shown in each city’s local time.</span>
      ${list.length ? list.map(eventCard).join('') : '<div class="empty"><span class="serif" style="font-size:20px">No experiences scheduled yet</span><span class="small muted">New dates in this city will appear here.</span></div>'}`, 'home');
  };

  R.event = (q, id) => {
    const e = E[id];
    if (!e) return R.home();
    const st = myStatus(e), left = spotsLeft(e), past = !upcoming(e);
    const att = attendees(e);
    const shown = att.filter((a) => a.show).slice(0, 8), hidden = att.length - shown.length;
    const cancelBy = new Date(new Date(e.starts_at).getTime() - e.cancellation_deadline_hours * 3600e3);
    const refund = { full_before_deadline: 'Full refund', credit_only: 'Club credit', none: 'No refund' }[e.refund_rule];
    let action;
    if (past) action = `<p class="small muted" style="margin:0">This experience has ended.${st === 'attended' ? ' You checked in.' : ''}</p>`;
    else if (e.status !== 'published') action = `<p class="small muted" style="margin:0">Waiting for the club to approve this gathering.</p>`;
    else if (st === 'going') action = `<div style="display:flex;flex-direction:column;gap:10px"><p class="serif" style="margin:0;font-size:20px">You’re going.</p><button class="btn ghost block" data-act="ics" data-id="${e.id}">Add to my calendar</button><button class="link small" data-act="cancel" data-id="${e.id}">Cancel my reservation</button></div>`;
    else if (st === 'waitlist') action = `<div style="display:flex;flex-direction:column;gap:10px"><p class="serif" style="margin:0;font-size:20px">You’re on the waitlist.</p><p class="small muted" style="margin:0">We’ll tell you right away if a spot opens.</p><button class="link small" data-act="leave" data-id="${e.id}">Leave the waitlist</button></div>`;
    else if (left === 0) action = `<button class="btn block" data-act="waitlist" data-id="${e.id}">Join the waitlist</button>`;
    else action = `<button class="btn block" data-act="reserve" data-id="${e.id}">Reserve · ${e.price_cents ? money(e.price_cents) : 'Free'}</button>`;
    return page(backBar('#/experiences'), `
      <div class="ev" style="border:0;padding:0"><div class="band"><span class="big">${esc(fmt(e.starts_at, tz(e), { day: 'numeric' }))}<br><span class="label" style="color:#C9C2B6">${esc(fmt(e.starts_at, tz(e), { month: 'short' }))}</span></span><span>${esc(CAT[e.category_id].name)}</span></div></div>
      <div style="display:flex;flex-direction:column;gap:8px"><span class="label">${esc(when(e))}</span><h1 style="font-size:30px">${esc(e.title)}</h1>
      <p style="margin:0;line-height:1.55">${esc(e.description)}</p></div>
      <dl class="facts">
        <dt>Where</dt><dd>${esc(e.venue_name)}<br><span class="small muted">${esc(e.venue_address)}</span>${e.venue_lat ? `<br><a class="small" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${e.venue_lat},${e.venue_lng}">Open map</a>` : ''}</dd>
        <dt>Time</dt><dd>${esc(fmt(e.starts_at, tz(e), { weekday: 'long', month: 'long', day: 'numeric' }))}<br>${esc(fmt(e.starts_at, tz(e), { hour: 'numeric', minute: '2-digit' }))} to ${esc(fmt(e.ends_at, tz(e), { hour: 'numeric', minute: '2-digit', timeZoneName: 'short' }))}</dd>
        <dt>Ticket</dt><dd>${e.price_cents ? money(e.price_cents) : 'Free'} · for you only</dd>
        <dt>Dress</dt><dd>${esc(e.dress_code || 'Your choice')}</dd>
        <dt>Spots</dt><dd>${past ? e.capacity + ' guests' : left ? `${left} of ${e.capacity} left` : `Full · ${e.waitlisted + (S.waitlisted[e.id] ? 1 : 0)} on the waitlist`}</dd>
        <dt>Cancel by</dt><dd>${esc(fmt(cancelBy.toISOString(), tz(e), { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }))} · ${refund}</dd>
      </dl>
      <section style="display:flex;flex-direction:column;gap:10px">
        <h2 class="label">Who’s going</h2>
        ${att.length ? `<div class="row"><div class="stack">${shown.map((a) => `<a href="#/member/${a.m.id}" aria-label="${esc(name(a.m))}">${avatar(a.m, 'sm')}</a>`).join('')}</div></div>
        <p class="small" style="margin:0">${shown.map((a) => esc(a.m.first_name)).join(', ')}${hidden ? `${shown.length ? ' ' : ''}+ ${hidden} other member${hidden === 1 ? '' : 's'}` : ''}</p>` : '<p class="small muted" style="margin:0">Be the first to reserve.</p>'}
      </section>
      ${action}`, 'home');
  };

  R.feed = (q) => {
    const f = q.f || 'all';
    const filters = [['all', 'All'], ['events', 'Events'], ['letters', 'Club letters'], ['ideas', 'Member ideas'], ['statement', 'My statement']];
    const items = [];
    if (f === 'all' || f === 'statement') {
      const dec = D.myPayments.filter((p) => p.paid_at.startsWith('2026-12'));
      items.push({ t: '2026-12-18', html: `<a class="card" href="#/statements" style="text-decoration:none"><span class="label">December statement · private to you</span><span class="serif" style="font-size:22px">${money(dec.reduce((s, p) => s + p.amount_cents, 0))}</span><span class="small muted">${dec.length} charge${dec.length === 1 ? '' : 's'} so far this month</span></a>` });
    }
    if (f === 'all' || f === 'events') D.events.filter((e) => upcoming(e) && e.status === 'published' && me.cities.includes(e.chapter_id)).slice(0, f === 'all' ? 4 : 30)
      .forEach((e) => items.push({ t: e.published_at || e.starts_at, html: `<div style="display:flex;flex-direction:column;gap:6px"><span class="label">New experience</span>${eventCard(e)}</div>` }));
    if (f === 'all' || f === 'letters') D.letters.forEach((l) => items.push({ t: l.published_at, html: `<a class="card" href="#/letter/${l.id}" style="text-decoration:none"><span class="label">Club letter · ${esc(fmt(l.published_at, 'America/Los_Angeles', { month: 'long', day: 'numeric' }))}</span><span class="serif" style="font-size:21px">${esc(l.title)}</span><span class="small muted">${esc(l.body.slice(0, 110))}…</span></a>` }));
    if (f === 'all' || f === 'ideas') D.ideas.forEach((i) => {
      const mine = S.votes[i.id] ?? !!i.mine; const n = i.votes - (i.mine ? 1 : 0) + (mine ? 1 : 0);
      items.push({ t: i.created_at, html: `<div class="card"><span class="label">Member idea${i.status === 'planned' ? ' · Planned' : ''}</span><div class="between" style="align-items:center"><span class="serif" style="font-size:19px">${esc(i.title)}</span><button class="vote" aria-pressed="${mine}" aria-label="Plus one, ${n} votes" data-act="vote" data-id="${i.id}">+1 · ${n}</button></div><span class="small muted">${esc(i.details)} Suggested by ${esc(M[i.member_id].first_name)}.</span></div>` });
    });
    items.sort((a, b) => (b.t > a.t ? 1 : -1));
    return page(`<header class="top"><h1 style="font-size:32px">Feed</h1></header>`, `
      <div class="chips" role="group" aria-label="Filter the feed">${filters.map(([id, l]) => `<button type="button" class="chip" aria-pressed="${id === f}" data-go="#/feed${id === 'all' ? '' : '?f=' + id}">${l}</button>`).join('')}</div>
      ${items.map((i) => i.html).join('')}`, 'feed');
  };

  R.letter = (q, id) => {
    const l = D.letters.find((x) => x.id === +id);
    return page(backBar('#/feed?f=letters'), `<span class="label">Club letter · ${esc(fmt(l.published_at, 'America/Los_Angeles', { month: 'long', day: 'numeric', year: 'numeric' }))}</span>
      <h1 style="font-size:30px">${esc(l.title)}</h1><div class="letter"><p>${esc(l.body)}</p></div><p class="serif" style="margin:0;font-size:18px">Gina</p>`, 'feed');
  };

  R.menu = () => {
    const rows = [['#/reservations', 'My reservations'], ['#/roster', 'Members'], ['#/experiences', 'Upcoming by chapter'], ['#/feed?f=letters', 'Club letters'],
      ['#/statements', 'Statements and receipts'], ['#/refer', 'Refer someone'], ['#/settings', 'Notifications and privacy'], ['#/conduct', 'Code of conduct'], ['#/contact', 'Contact the club']];
    return page(`<header class="top"><h1 style="font-size:32px">Menu</h1></header>`, `
      <a href="#/me" class="row rule" style="text-decoration:none;padding-bottom:18px">${avatar(me, 'lg')}<span style="display:flex;flex-direction:column;gap:4px"><span class="serif" style="font-size:22px">${esc(name(me))}</span><span class="small muted">Member · ${me.cities.map((c) => CH[c].name).join(' · ')}</span><span class="small">View my profile</span></span></a>
      <ul class="list">${rows.map(([h, l]) => `<li><a class="item" href="${h}"><span style="font-size:16px">${l}</span>${chev}</a></li>`).join('')}</ul>
      <button class="link" data-act="signout" style="align-self:flex-start">Sign out</button>`, 'menu');
  };

  R.roster = (q) => {
    const c = q.c ? +q.c : 0, s = (q.s || '').toLowerCase();
    const people = D.members.filter((m) => m.role === 'member' && m.status !== 'ended' && !m.hide_from_roster && m.id !== ME)
      .filter((m) => !c || m.cities.includes(c))
      .filter((m) => !s || name(m).toLowerCase().includes(s) || m.cities.some((x) => CH[x].name.toLowerCase().includes(s)))
      .sort((a, b) => a.first_name.localeCompare(b.first_name));
    const chips = [[0, 'All chapters'], ...D.chapters.map((x) => [x.id, x.name])];
    return page(backBar('#/menu', 'MENU'), `
      <div class="between"><h1>Members</h1><span class="label">${people.length} shown</span></div>
      <label><span style="position:absolute;left:-9999px">Search members</span><input class="input" id="search" type="search" placeholder="Search by name or city" value="${esc(q.s || '')}"></label>
      <div class="chips" role="group" aria-label="Filter by chapter">${chips.map(([id, l]) => `<button type="button" class="chip" aria-pressed="${id === c}" data-go="#/roster${id ? '?c=' + id : ''}">${esc(l)}</button>`).join('')}</div>
      <ul class="list">${people.map((m) => `<li><a class="item" href="#/member/${m.id}">${avatar(m)}<span style="display:flex;flex-direction:column;gap:2px;min-width:0"><span class="serif" style="font-size:18px">${esc(m.first_name)} ${esc(m.last_name[0])}.</span><span class="small muted">${m.show_home_cities ? m.cities.map((x) => CH[x].name).join(' · ') : 'Member'}</span></span>${chev}</a></li>`).join('')}</ul>
      <p class="small muted" style="margin:0;text-align:center">Only signed-in members can see this list. Members who chose to hide aren’t shown.</p>`, 'menu');
  };

  function profile(m, own) {
    const together = D.events.filter((e) => upcoming(e) && myStatus(e) === 'going' && D.reservations.some((r) => r.event_id === e.id && r.member_id === m.id && r.status === 'confirmed'));
    const partner = m.partner_id ? M[m.partner_id] : null;
    return `<div style="display:flex;flex-direction:column;align-items:center;gap:10px;text-align:center">${avatar(m, 'lg')}
        <h1 style="font-size:30px">${esc(own ? name(m) : `${m.first_name} ${m.last_name[0]}.`)}</h1>
        <span class="small muted">${esc(m.occupation || '')}${m.show_home_cities || own ? ' · ' + m.cities.map((c) => CH[c].name).join(' · ') : ''}</span>
        ${partner ? `<a class="small" href="#/member/${partner.id}">Partner: ${esc(partner.first_name)}</a>` : ''}</div>
      ${m.bio ? `<p style="margin:0;line-height:1.6;font-size:16px;text-align:center">“${esc(m.bio)}”</p>` : ''}
      ${m.show_interests || own ? `<section><h2 class="label" style="margin-bottom:10px">Interests</h2>${m.interests.map((i) => `<span class="tag">${esc(CAT[i].name)}</span>`).join('')}</section>` : ''}
      <p class="small muted" style="margin:0">Member since ${esc(fmt(m.joined_at, 'America/Los_Angeles', { month: 'long', year: 'numeric' }))}</p>
      ${!own && together.length ? `<section><h2 class="label" style="margin-bottom:6px">You’ll both be at</h2><ul class="list">${together.map((e) => `<li><a class="item" href="#/event/${e.id}"><span>${esc(e.title)}<br><span class="small muted">${esc(when(e))}</span></span>${chev}</a></li>`).join('')}</ul></section>` : ''}`;
  }
  R.member = (q, id) => page(backBar('#/roster', 'MEMBERS'), profile(M[id], false) + `<button class="link small muted" data-act="report" style="align-self:center">Report a concern or block</button>`, 'menu');
  R.me = () => page(backBar('#/menu', 'MENU'), profile(me, true) + `<a class="btn ghost" href="#/settings" style="align-self:center">Privacy settings</a>`, 'menu');

  R.reservations = () => {
    const mine = D.events.filter((e) => myStatus(e));
    const up = mine.filter(upcoming), past = mine.filter((e) => !upcoming(e)).reverse();
    const li = (e) => `<li><a class="item" href="#/event/${e.id}"><span style="display:flex;flex-direction:column;gap:4px"><span class="label">${esc(when(e))}</span><span class="serif" style="font-size:18px">${esc(e.title)}</span><span class="small muted">${{ going: 'Reserved', waitlist: 'On the waitlist', attended: 'Attended · counts toward this quarter' }[myStatus(e)]}</span></span>${chev}</a></li>`;
    return page(backBar('#/menu', 'MENU'), `<h1>My reservations</h1>
      <section><h2 class="label" style="margin-bottom:6px">Coming up</h2>${up.length ? `<ul class="list">${up.map(li).join('')}</ul>` : '<p class="muted">Nothing coming up.</p>'}</section>
      <section><h2 class="label" style="margin-bottom:6px">This quarter · ${quarterCount()} of 3 attended</h2><ul class="list">${past.map(li).join('')}</ul></section>`, 'menu');
  };

  R.statements = () => {
    const groups = {};
    D.myPayments.forEach((p) => { const k = p.paid_at.slice(0, 7); (groups[k] = groups[k] || []).push(p); });
    return page(backBar('#/menu', 'MENU'), `<h1>Statements</h1><p class="small muted" style="margin:-10px 0 0">Private to you. Card on file: ${esc(D.myPayments[0]?.card_brand)} ending ${esc(D.myPayments[0]?.card_last4)}.</p>
      ${Object.entries(groups).map(([k, ps]) => `<section><div class="between rule" style="padding-bottom:8px"><h2 class="label">${esc(fmt(k + '-15T12:00:00Z', 'UTC', { month: 'long', year: 'numeric' }))}</h2><span class="serif" style="font-size:18px">${money(ps.reduce((s, p) => s + p.amount_cents, 0))}</span></div>
        <ul class="list" style="border-top:0">${ps.map((p) => `<li class="item between" style="min-height:52px"><span style="display:flex;flex-direction:column;gap:2px"><span style="font-size:15px">${esc(p.description)}</span><span class="small muted">${esc(fmt(p.paid_at, 'America/Los_Angeles', { month: 'short', day: 'numeric' }))} · Receipt ${esc(p.receipt_number)}</span></span><span>${money(p.amount_cents)}</span></li>`).join('')}</ul></section>`).join('')}`, 'menu');
  };

  R.settings = () => {
    const pref = (k, l, d) => `<label class="switch"><span>${l}</span><input type="checkbox" data-pref="${k}" ${(S.prefs[k] ?? d) ? 'checked' : ''}></label>`;
    return page(backBar('#/menu', 'MENU'), `<h1>Settings</h1>
      <section><h2 class="label" style="margin-bottom:6px">Notifications</h2>${pref('new_events', 'New events in my cities', 1)}${pref('reminders', 'Event reminders', 1)}${pref('waitlist', 'Waitlist openings', 1)}${pref('letters', 'Club letters', 1)}${pref('nudges', 'Attendance nudges', 1)}</section>
      <section><h2 class="label" style="margin-bottom:6px">What members see</h2>${pref('photo', 'Show my photo', 1)}${pref('cities', 'Show my home cities', 1)}${pref('interests', 'Show my interests', 1)}${pref('hide', 'Hide me from the roster', 0)}</section>
      <section><h2 class="label" style="margin-bottom:6px">Home cities</h2><p style="margin:0">${me.cities.map((c) => CH[c].name).join(' · ')}</p></section>
      <section><h2 class="label" style="margin-bottom:6px">Sign-in security</h2><p style="margin:0" class="small">Two-step codes go to the phone ending in 0101. This device is trusted until January 17.</p></section>`, 'menu');
  };

  R.refer = () => page(backBar('#/menu', 'MENU'), `<h1>Refer someone</h1>
    <p style="margin:0;line-height:1.55">Gina reviews every referral the same way as any application. Once approved, they can join you at an experience as your guest.</p>
    <form id="refer" style="display:flex;flex-direction:column;gap:12px">
      <label class="small">First name<input class="input" name="first" required></label>
      <label class="small">Last name<input class="input" name="last" required></label>
      <label class="small">Email<input class="input" name="email" type="email" required></label>
      <label class="small">Why they’d be a good fit<textarea class="input" name="note"></textarea></label>
      <button class="btn block" type="submit">Send referral</button>
    </form>${S.referrals.length ? `<p class="small muted">You’ve referred: ${S.referrals.map(esc).join(', ')} (in review)</p>` : ''}`, 'menu');

  R.conduct = () => page(backBar('#/menu', 'MENU'), `<h1>Code of conduct</h1>
    ${['Respect privacy. What happens at an Archer experience, and who was there, stays within the club.', 'This is not a dating app. Connection is welcome; pressure is not.', 'Show up. Every member commits to three experiences a quarter.', 'No guests on a reservation. Refer someone instead.', 'If something feels wrong, tell the club. Reports are private.']
      .map((t, i) => `<div class="row" style="align-items:flex-start"><span class="serif" style="font-size:22px;width:24px">${i + 1}</span><p style="margin:0;line-height:1.55">${t}</p></div>`).join('')}
    <button class="btn ghost" data-act="report" style="align-self:flex-start">Report a concern</button>`, 'menu');

  R.contact = () => page(backBar('#/menu', 'MENU'), `<h1>Contact the club</h1>
    <div class="row">${avatar(M[1])}<span><span class="serif" style="font-size:19px">Gina Stryker</span><br><span class="small muted">Founder · reviews applications and curates experiences</span></span></div>
    <p class="small muted" style="margin:0">In the real app these buttons open email and text. They do nothing in the demo.</p>
    <button class="btn ghost block" data-act="demo">Email the club</button><button class="btn ghost block" data-act="demo">Text the club</button>`, 'menu');

  // ---------- sheets ----------
  function sheet(html) {
    const w = document.createElement('div');
    w.className = 'sheet-wrap';
    w.innerHTML = `<div class="sheet" role="dialog" aria-modal="true">${html}</div>`;
    w.addEventListener('click', (ev) => { if (ev.target === w || ev.target.closest('[data-close]')) w.remove(); });
    app.appendChild(w);
    w.querySelector('button')?.focus();
    return w;
  }

  // ---------- actions ----------
  app.addEventListener('click', (ev) => {
    const g = ev.target.closest('[data-go]');
    if (g) { go(g.dataset.go); return; }
    const a = ev.target.closest('[data-act]');
    if (!a) return;
    const id = +a.dataset.id, e = E[id];
    const act = a.dataset.act;
    if (act === 'reserve') {
      const w = sheet(`<span class="label">Reserve</span><span class="serif" style="font-size:22px">${esc(e.title)}</span>
        <span class="small">${esc(when(e))}</span>
        <div class="between rule" style="padding:8px 0"><span>Ticket for you</span><span>${e.price_cents ? money(e.price_cents) : 'Free'}</span></div>
        <span class="small muted">Charged to ${esc(D.myPayments[0]?.card_brand)} ending ${esc(D.myPayments[0]?.card_last4)}. Demo: nothing is charged.</span>
        <label class="switch"><span>Show my name on the attendee list</span><input type="checkbox" id="showname" checked></label>
        <button class="btn block" data-confirm>Confirm and pay</button><button class="btn ghost block" data-close>Not now</button>`);
      w.querySelector('[data-confirm]').onclick = () => { S.reserved[id] = 1; delete S.cancelled[id]; save(); w.remove(); render(); toast('Reserved. See you there.'); };
    } else if (act === 'cancel') {
      const w = sheet(`<span class="serif" style="font-size:22px">Cancel this reservation?</span><span class="small muted">Before the deadline you get a ${e.refund_rule === 'credit_only' ? 'club credit' : 'full refund'}.</span>
        <button class="btn block" data-confirm>Cancel reservation</button><button class="btn ghost block" data-close>Keep it</button>`);
      w.querySelector('[data-confirm]').onclick = () => { if (S.reserved[id]) delete S.reserved[id]; else S.cancelled[id] = 1; save(); w.remove(); render(); toast('Reservation cancelled'); };
    } else if (act === 'waitlist') { S.waitlisted[id] = 1; delete S.unwaitlisted[id]; save(); render(); toast('You’re on the waitlist'); }
    else if (act === 'leave') { delete S.waitlisted[id]; S.unwaitlisted[id] = 1; save(); render(); toast('You left the waitlist'); }
    else if (act === 'vote') { const i = D.ideas.find((x) => x.id === id); S.votes[id] = !(S.votes[id] ?? !!i.mine); save(); render(); }
    else if (act === 'ics') {
      const t = (s) => s.replace(/[-:]/g, '').replace(/\.\d+/, '');
      const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Archer//Demo//EN', 'BEGIN:VEVENT', `UID:archer-${e.id}@demo`, `DTSTAMP:${t(D.now)}`, `DTSTART:${t(e.starts_at)}`, `DTEND:${t(e.ends_at)}`, `SUMMARY:${e.title}`, `LOCATION:${e.venue_name}, ${e.venue_address}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
      const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
      const l = document.createElement('a'); l.href = url; l.download = 'archer-experience.ics'; l.click();
    } else if (act === 'report') {
      sheet(`<span class="serif" style="font-size:22px">Tell the club privately</span><textarea class="input" aria-label="What happened"></textarea><button class="btn block" data-close>Send to Gina</button><button class="btn ghost block" data-close>Block this member instead</button>`);
    } else if (act === 'signout') toast('This demo has no sign-in. The real app returns to the sign-in screen.');
    else if (act === 'demo') toast('Not active in the demo');
  });
  app.addEventListener('change', (ev) => {
    const p = ev.target.dataset?.pref;
    if (p) { S.prefs[p] = ev.target.checked; save(); toast('Saved'); }
  });
  app.addEventListener('input', (ev) => {
    if (ev.target.id === 'search') {
      const q = parseQ(); q.s = ev.target.value; const pos = ev.target.selectionStart;
      history.replaceState(null, '', '#/roster?' + new URLSearchParams(Object.entries(q).filter(([, v]) => v)).toString());
      render(); const s = document.getElementById('search'); s.focus(); s.setSelectionRange(pos, pos);
    }
  });
  app.addEventListener('submit', (ev) => {
    if (ev.target.id === 'refer') {
      ev.preventDefault(); const f = new FormData(ev.target);
      S.referrals.push(`${f.get('first')} ${f.get('last')}`); save(); render(); toast('Referral sent to Gina for review');
    }
  });

  // ---------- router ----------
  function parseQ() { const h = location.hash.split('?')[1] || ''; return Object.fromEntries(new URLSearchParams(h)); }
  function go(h) { location.hash = h; }
  let lastPath = '';
  function render() {
    const [path] = (location.hash.slice(1) || '/').split('?');
    const [, screen, id] = path.split('/');
    const fn = R[screen || 'home'] || R.home;
    const keep = path === lastPath ? app.querySelector('.scroll')?.scrollTop : 0;
    app.innerHTML = fn(parseQ(), id);
    const sc = app.querySelector('.scroll'); if (sc) sc.scrollTop = keep || 0;
    if (path !== lastPath) app.querySelector('h1')?.setAttribute('tabindex', '-1');
    lastPath = path;
    document.title = 'Archer · ' + (app.querySelector('h1')?.textContent || 'Member app');
  }
  let tt;
  function toast(msg) { const t = document.getElementById('toast'); t.textContent = msg; t.hidden = false; clearTimeout(tt); tt = setTimeout(() => (t.hidden = true), 2600); }
  // ---------- splash ----------
  const splash = document.getElementById('splash');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let splashTimer;
  function hideSplash() { if (splash.classList.contains('gone')) return; splash.classList.add('leaving'); clearTimeout(splashTimer); setTimeout(() => splash.classList.add('gone'), 600); }
  function showSplash() {
    splash.classList.remove('gone', 'leaving');
    splash.style.animation = 'none'; void splash.offsetWidth; splash.style.animation = '';
    splash.querySelectorAll('*').forEach((el) => { el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; });
    clearTimeout(splashTimer);
    splashTimer = setTimeout(() => splash.classList.add('gone'), reduce.matches ? 2500 : 5300);
    if (reduce.matches) splash.style.animation = 'none';
  }
  splash.addEventListener('click', hideSplash);
  splash.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); hideSplash(); } });
  document.getElementById('replay').onclick = showSplash;
  showSplash();
  window.addEventListener('hashchange', render);
  render();
})();
