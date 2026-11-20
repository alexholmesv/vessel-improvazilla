/* redeem-points.js — Improvazilla Prize Draw page (Phase 17.6, 2026-11-20).
 * Loads the student's prizes, runs the random draw, and shows the winner a modal with confetti and
 * the prize ticket (save as PNG, print). All text goes in with textContent (prize titles are staff-typed).
 * Strings through imT(); colours come from the CSS tokens (nothing hardcoded), also for the PNG. */
(function () {
  'use strict';
  const page = document.getElementById('rp-page');
  if (!page) return;

  const ICONS = { ticket: '🎟️', percent: '％', gift: '🎁', star: '⭐', friend: '🧑‍🤝‍🧑', drink: '🥤', mic: '🎤', heart: '❤️', bolt: '⚡', crown: '👑' };
  const reduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const $ = (id) => document.getElementById(id);
  const state = { balance: 0, eligible: [], locked: [], tickets: [], canDraw: true, nextDrawAt: '' };

  function node(tag, cls, text) {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text !== undefined) el.textContent = text;
    return el;
  }
  function token(name) { return getComputedStyle(document.documentElement).getPropertyValue(name).trim(); }
  function fill(msg, values) { return Object.keys(values || {}).reduce((s, k) => s.split('{' + k + '}').join(values[k]), msg); }
  function say(msg) { const el = $('rp-error'); el.textContent = msg || ''; el.hidden = !msg; }
  function fmtDate(iso) {
    const d = new Date(String(iso || '').replace(' ', 'T') + 'Z');   // SQLite CURRENT_TIMESTAMP is UTC
    return isNaN(d) ? String(iso || '') : d.toLocaleDateString(document.documentElement.lang || undefined, { year: 'numeric', month: 'short', day: 'numeric' });
  }
  function fmtWhen(iso) {   // the comeback moment, in the student's own time zone
    const d = new Date(String(iso || '').replace(' ', 'T') + 'Z');
    return isNaN(d) ? '' : d.toLocaleString(document.documentElement.lang || undefined, { dateStyle: 'medium', timeStyle: 'short' });
  }
  function wait(ms) { return new Promise((r) => setTimeout(r, ms)); }

  // ── Cards and lists ────────────────────────────────────────────────────────
  function prizeCard(p, locked) {
    const card = node('div', 'im-rp-card' + (locked ? ' is-locked' : ''));
    card.appendChild(node('span', 'im-rp-card-icon', ICONS[p.icon] || ICONS.ticket));
    card.appendChild(node('div', 'im-rp-card-badge', p.badge));
    card.appendChild(node('p', 'im-rp-card-title', p.title));
    if (p.description) card.appendChild(node('p', 'im-rp-card-desc', p.description));
    card.appendChild(node('div', 'im-rp-card-cost', locked
      ? fill(imT('{n} more points to go'), { n: p.points_needed })
      : fill(imT('{n} points'), { n: p.cost })));
    return card;
  }

  function render() {
    $('rp-balance').textContent = state.balance;
    $('rp-eligible').replaceChildren.apply($('rp-eligible'), state.eligible.map((p) => prizeCard(p, false)));
    $('rp-eligible-empty').hidden = state.eligible.length > 0;
    $('rp-locked').replaceChildren.apply($('rp-locked'), state.locked.map((p) => prizeCard(p, true)));
    $('rp-locked-wrap').hidden = state.locked.length === 0;
    const draw = $('rp-draw');
    draw.disabled = state.eligible.length === 0 || !state.canDraw;
    $('rp-draw-note').textContent = !state.canDraw
      ? fill(imT('The universe is resting. One draw per week. Your next draw opens {when}.'), { when: fmtWhen(state.nextDrawAt) })
      : state.eligible.length === 1
      ? imT('One prize in the draw. You will not know what it is until it lands.')
      : state.eligible.length
      ? fill(imT('{n} prizes in the draw. You will not know which until it lands.'), { n: state.eligible.length })
      : imT('Not enough points for a prize yet. Go earn some in a scene.');
    const list = $('rp-tickets');
    list.replaceChildren.apply(list, state.tickets.map(ticketRow));
    $('rp-tickets-wrap').hidden = state.tickets.length === 0;
  }

  function ticketRow(t) {
    const li = node('li');
    const main = node('div', 'im-rp-tk-main');
    main.appendChild(node('p', 'im-rp-tk-title', t.badge + ' · ' + t.title));
    main.appendChild(node('p', 'im-rp-tk-meta', fmtDate(t.created_at) + (t.used_at ? ' · ' + imT('USED') : '')));
    li.appendChild(main);
    li.appendChild(node('span', 'im-rp-tk-code', t.code_display));
    const open = node('button', 'im-btn-outline', imT('View ticket'));
    open.type = 'button';
    open.addEventListener('click', () => showTicket(t, false));
    li.appendChild(open);
    return li;
  }

  async function load() {
    try {
      const res = await fetch('/api/my/prizes');
      const data = await res.json();
      if (!res.ok || !data.ok) {
        say(res.status === 404 && data.code === 'no_student_record'
          ? imT('This account has no student record, so there is nothing to draw with. Switch to a student account.')
          : (data.error || imT('Action failed.')));
        return false;
      }
      Object.assign(state, { balance: data.balance, eligible: data.eligible, locked: data.locked, tickets: data.tickets, canDraw: data.can_draw !== false, nextDrawAt: data.next_draw_at || '' });
      say('');
      render();
      return true;
    } catch (e) { say(imT('Lost the signal. Try again in a moment.')); return false; }
  }

  // ── The ticket (modal + print share this DOM; the PNG below mirrors it) ────
  function buildTicket(t) {
    const box = node('div', 'im-rp-ticket');
    const head = node('div', 'im-rp-ticket-head');
    head.appendChild(node('p', 'im-rp-ticket-eyebrow', page.dataset.eyebrow || ''));
    head.appendChild(node('h3', '', imT('Prize ticket')));
    box.appendChild(head);
    box.appendChild(node('div', 'im-rp-ticket-stripe'));
    const body = node('div', 'im-rp-ticket-body');
    body.appendChild(node('div', 'im-rp-ticket-icon', ICONS[t.icon] || ICONS.ticket));
    body.appendChild(node('div', 'im-rp-ticket-prize', t.title));
    body.appendChild(node('span', 'im-rp-ticket-badge', t.badge));
    body.appendChild(node('p', 'im-rp-ticket-code', t.code_display));
    if (t.used_at) body.appendChild(node('p', 'im-rp-ticket-used', imT('Already used')));
    box.appendChild(body);
    const foot = node('div', 'im-rp-ticket-foot');
    foot.appendChild(node('p', '', t.student_name + ' · ' + fmtDate(t.created_at) + ' · ' + fill(imT('{n} points'), { n: t.cost })));
    foot.appendChild(node('p', '', imT('Show this ticket to a Stage Manager to collect your prize.')));
    box.appendChild(foot);
    return box;
  }

  function printTicket(t) {
    const holder = node('div');
    holder.id = 'rp-print';
    holder.appendChild(buildTicket(t));
    document.body.appendChild(holder);
    document.body.classList.add('im-rp-printing');
    const cleanup = () => {
      document.body.classList.remove('im-rp-printing');
      if (holder.parentNode) holder.parentNode.removeChild(holder);
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    window.print();
  }

  // Draws the same ticket onto a canvas and downloads it as a PNG (colours read from the tokens).
  async function saveTicketPng(t) {
    const display = token('--im-f-display') || 'Impact, sans-serif';
    const sans = token('--im-f-sans') || 'sans-serif';
    const mono = token('--im-f-mono') || 'monospace';
    try { await document.fonts.load('64px ' + display); await document.fonts.ready; } catch (e) { /* fall back to the stack */ }
    const W = 1200, H = 680, c = document.createElement('canvas');
    c.width = W; c.height = H;
    const g = c.getContext('2d');
    const ink = token('--im-ink-900'), line = token('--im-ink-500');
    const rect = (x, y, w, h, color) => { g.fillStyle = color; g.fillRect(x, y, w, h); };
    const text = (s, x, y, font, color, align) => { g.font = font; g.fillStyle = color; g.textAlign = align || 'center'; g.fillText(s, x, y); };

    rect(0, 0, W, H, token('--im-surface-100'));
    rect(40, 40, 1120, 600, token('--im-surface-200'));
    rect(40, 40, 1120, 130, token('--im-red-600'));
    text((page.dataset.eyebrow || '').toUpperCase(), 80, 92, '700 24px ' + mono, token('--im-gold-300'), 'left');
    text(imT('Prize ticket').toUpperCase(), 80, 148, '56px ' + display, token('--im-on-red'), 'left');
    rect(40, 170, 1120, 14, token('--im-gold-500'));
    g.strokeStyle = ink; g.lineWidth = 6; g.beginPath(); g.moveTo(40, 170); g.lineTo(1160, 170); g.moveTo(40, 184); g.lineTo(1160, 184); g.stroke();

    let size = 120;   // shrink the prize name until it fits the ticket
    const title = t.title.toUpperCase();
    do { g.font = size + 'px ' + display; size -= 4; } while (g.measureText(title).width > 1000 && size > 40);
    text(title, W / 2, 320, (size + 4) + 'px ' + display, ink);

    const badge = t.badge.toUpperCase();
    g.font = '800 36px ' + sans;
    const bw = g.measureText(badge).width + 64;
    rect(W / 2 - bw / 2, 352, bw, 64, token('--im-red-600'));
    g.strokeStyle = ink; g.lineWidth = 4; g.strokeRect(W / 2 - bw / 2, 352, bw, 64);
    text(badge, W / 2, 398, '800 36px ' + sans, token('--im-on-red'));

    text(t.code_display, W / 2, 492, '700 64px ' + mono, ink);
    g.setLineDash([16, 10]); g.strokeStyle = line; g.lineWidth = 3;
    g.beginPath(); g.moveTo(70, 528); g.lineTo(1130, 528); g.stroke(); g.setLineDash([]);
    text(t.student_name + ' · ' + fmtDate(t.created_at) + ' · ' + fill(imT('{n} points'), { n: t.cost }), W / 2, 574, '700 26px ' + sans, ink);
    text(imT('Show this ticket to a Stage Manager to collect your prize.'), W / 2, 612, '22px ' + sans, token('--im-ink-700'));
    g.strokeStyle = ink; g.lineWidth = 8; g.strokeRect(40, 40, 1120, 600);

    c.toBlob((blob) => {
      if (!blob) { say(imT('Could not make the picture. Try Print instead.')); return; }
      const url = URL.createObjectURL(blob), a = document.createElement('a');
      a.href = url; a.download = 'improvazilla-ticket-' + t.code + '.png';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    }, 'image/png');
  }

  // ── The win modal ──────────────────────────────────────────────────────────
  function confettiBursts(anchor) {
    if (reduced || typeof window.ndConfetti !== 'function') return;
    [0, 250, 550, 900].forEach((delay, i) => setTimeout(() => window.ndConfetti(anchor, 70 + i * 10), delay));
  }

  function showTicket(t, isNewWin) {
    const prev = document.activeElement;
    const overlay = node('div', 'im-rp-overlay');
    const modal = node('div', 'im-rp-modal');
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    const heading = node('h2', 'im-rp-modal-title', isNewWin ? imT('YES, AND... YOU WON!') : imT('YOUR TICKET'));
    heading.id = 'rp-modal-title';
    modal.setAttribute('aria-labelledby', heading.id);
    modal.appendChild(heading);
    modal.appendChild(buildTicket(t));
    const row = node('div', 'im-rp-modal-actions');
    const save = node('button', 'im-btn-primary', imT('Save ticket'));
    const print = node('button', 'im-btn-outline', imT('Print ticket'));
    const close = node('button', 'im-btn-outline', imT('Back to the stage'));
    [save, print, close].forEach((b) => { b.type = 'button'; row.appendChild(b); });
    modal.appendChild(row);
    overlay.appendChild(modal);
    document.body.appendChild(overlay);

    const done = () => { document.removeEventListener('keydown', onKey); overlay.remove(); if (prev && prev.focus) prev.focus(); };
    const onKey = (e) => { if (e.key === 'Escape') done(); };
    document.addEventListener('keydown', onKey);
    save.addEventListener('click', () => saveTicketPng(t));
    print.addEventListener('click', () => printTicket(t));
    close.addEventListener('click', done);
    save.focus();
    if (isNewWin) confettiBursts(heading);
  }

  // ── The draw ───────────────────────────────────────────────────────────────
  async function playReel(titles, finalTitle) {
    if (reduced || !titles.length) return;
    const reel = $('rp-reel'), label = $('rp-reel-text');
    reel.hidden = false;
    let delay = 70;
    for (let i = 0; delay < 420; i++) {
      label.textContent = i % 7 === 6 ? finalTitle : titles[Math.floor(Math.random() * titles.length)];
      await wait(delay);
      delay = Math.round(delay * 1.16);
    }
    label.textContent = finalTitle;
    await wait(700);
    reel.hidden = true;
  }

  async function draw() {
    if (!state.eligible.length || !state.canDraw) return;
    const costs = state.eligible.map((p) => p.cost), lo = Math.min.apply(null, costs), hi = Math.max.apply(null, costs);
    const price = lo === hi ? fill(imT('It will cost {n} Yes-And points.'), { n: hi })
      : fill(imT('It will cost between {lo} and {hi} Yes-And points.'), { lo: lo, hi: hi });
    const yes = await imConfirm({
      title: imT('Ready to say yes?'),
      message: imT('The draw picks one prize you can afford. You do not get a say.') + ' ' + price + ' ' + imT('No take-backs. That is the rule of improv.'),
      okLabel: imT('Yes, and... draw!'), cancelLabel: imT('Not yet')
    });
    if (!yes) return;
    const button = $('rp-draw');
    button.disabled = true;
    say('');
    try {
      const res = await fetch('/api/my/prizes/draw', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        say(data.code === 'weekly_limit'
          ? fill(imT('The universe is resting. One draw per week. Your next draw opens {when}.'), { when: fmtWhen(data.next_draw_at) })
          : (data.error || imT('Action failed.')));
        await load();
        return;
      }
      await playReel(state.eligible.map((p) => p.title), data.ticket.title);
      await load();
      showTicket(data.ticket, true);
    } catch (e) {
      say(imT('Lost the signal. Check My tickets before you draw again.'));
      await load();
    }
  }

  $('rp-draw').addEventListener('click', draw);
  load();
})();
