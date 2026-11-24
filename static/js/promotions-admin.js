/* promotions-admin.js — Improvazilla Prize Shelf, the Stage Manager's maintainer (Phase 17.5, 2026-11-23).
 * Lists prizes (table, or one card at a time in ND mode), adds/edits them in the slide-over, shows who won what,
 * and checks a ticket by its code. Everything typed by staff goes in with textContent. Strings through imT(). */
(function () {
  'use strict';
  const page = document.getElementById('pa-page');
  if (!page) return;

  const ICONS = { ticket: '🎟️', percent: '％', gift: '🎁', star: '⭐', friend: '🧑‍🤝‍🧑', drink: '🥤', mic: '🎤', heart: '❤️', bolt: '⚡', crown: '👑' };
  const $ = (id) => document.getElementById(id);
  const state = { promos: [], icons: Object.keys(ICONS), wins: [], ticket: null, nd: 0 };

  function node(tag, cls, text) {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text !== undefined) el.textContent = text;
    return el;
  }
  function button(label, cls, onClick) { const b = node('button', cls, label); b.type = 'button'; b.addEventListener('click', onClick); return b; }
  function fill(msg, values) { return Object.keys(values || {}).reduce((s, k) => s.split('{' + k + '}').join(values[k]), msg); }
  function say(msg, ok) { const el = $('pa-status'); el.textContent = msg || ''; el.classList.toggle('is-ok', !!ok); el.hidden = !msg; }
  function fmtDate(iso) {
    const d = new Date(String(iso || '').replace(' ', 'T') + 'Z');   // SQLite CURRENT_TIMESTAMP is UTC
    return isNaN(d) ? String(iso || '') : d.toLocaleDateString(document.documentElement.lang || undefined, { year: 'numeric', month: 'short', day: 'numeric' });
  }
  async function api(url, body) {
    try {
      const options = body === undefined ? {} : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) };
      const res = await fetch(url, options);
      if (res.status === 404 && !(res.headers.get('content-type') || '').includes('json')) {
        return { ok: false, error: imT('The crew hasn’t heard that cue yet. Restart the server, then reload this page.') };
      }
      return await res.json();
    } catch (e) { return { ok: false, error: imT('Lost the signal. Try again in a moment.') }; }
  }
  const limitText = (p) => (p.limit_type === 'repeat' ? imT('As often as they like') : imT('Once each'));
  const leftText = (p) => (p.stock == null ? imT('No limit')
    : fill(imT('{left} of {total} left'), { left: Math.max(0, p.stock - (p.redeemed_count || 0)), total: p.stock }));

  // ── Prizes ──────────────────────────────────────────────────
  async function refresh() {
    const [prizes, wins] = await Promise.all([api('/api/promotions'), api('/api/promotions/redemptions')]);
    if (!prizes.ok) { say(prizes.error || imT('That didn’t land'), false); return; }
    state.promos = prizes.promotions || []; if (prizes.icons) state.icons = prizes.icons;
    state.wins = wins.ok ? (wins.redemptions || []) : [];
    say('');
    renderPrizes(); renderWins();
  }
  function renderPrizes() {
    $('pa-empty').hidden = state.promos.length > 0;
    if ($('pa-nd')) { $('pa-nd').hidden = !state.promos.length; renderNd(); return; }
    const table = $('pa-table'), body = $('pa-body');
    table.hidden = !state.promos.length; body.textContent = '';
    state.promos.forEach((p) => {
      const tr = node('tr');
      const first = node('td'), wrap = node('div', 'im-pa-prize');
      wrap.appendChild(node('span', 'im-pa-icon', ICONS[p.icon] || ICONS.ticket));
      const names = node('div'); names.appendChild(node('strong', '', p.title)); names.appendChild(node('span', 'im-pa-sub', p.badge));
      wrap.appendChild(names); first.appendChild(wrap); tr.appendChild(first);
      tr.appendChild(node('td', '', String(p.cost)));
      tr.appendChild(node('td', '', limitText(p)));
      tr.appendChild(node('td', '', leftText(p)));
      tr.appendChild(node('td', '', p.active ? imT('IN PLAY') : imT('BENCHED')));
      const actions = node('td'), row = node('div', 'im-pa-actions');
      row.appendChild(button(imT('EDIT'), 'im-btn-outline im-pa-btn', () => openForm(p)));
      row.appendChild(button(p.active ? imT('BENCH') : imT('PUT IN PLAY'), 'im-btn-outline im-pa-btn', () => toggle(p)));
      row.appendChild(button(imT('CUT'), 'im-btn-outline im-pa-btn im-pa-danger', () => cut(p)));
      actions.appendChild(row); tr.appendChild(actions); body.appendChild(tr);
    });
  }
  function renderNd() {
    const card = $('pa-nd-card'); card.textContent = '';
    const n = state.promos.length;
    if (state.nd >= n) state.nd = Math.max(0, n - 1);
    $('pa-nd-count').textContent = n ? (state.nd + 1) + ' / ' + n : '';
    $('pa-nd-prev').disabled = state.nd === 0 || !n; $('pa-nd-next').disabled = state.nd >= n - 1;
    if (!n) return;
    const p = state.promos[state.nd];
    card.appendChild(node('p', 'im-pa-icon', ICONS[p.icon] || ICONS.ticket));
    card.appendChild(node('p', 'im-ndt-sub', (p.active ? imT('IN PLAY') : imT('BENCHED')) + ' · ' + p.cost + ' · ' + limitText(p)));
    card.appendChild(node('p', 'im-ndt-big', p.title));
    card.appendChild(node('p', 'im-ndt-sub', p.badge + ' · ' + leftText(p)));
    const row = node('div'); row.style.cssText = 'display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-top:12px;';
    row.appendChild(button(imT('EDIT'), 'im-btn-primary', () => openForm(p)));
    row.appendChild(button(p.active ? imT('BENCH') : imT('PUT IN PLAY'), 'im-btn-outline', () => toggle(p)));
    row.appendChild(button(imT('CUT'), 'im-btn-outline im-pa-danger', () => cut(p)));
    card.appendChild(row);
  }
  async function toggle(p) {
    const r = await api('/api/promotions/' + encodeURIComponent(p.id) + '/active', { active: !p.active });
    if (!r.ok) { say(r.error || imT('That didn’t land'), false); return; }
    refresh();
  }
  async function cut(p) {
    if (!await imConfirm({ title: imT('Cut this prize?'), message: '“' + p.title + '” ' + imT('leaves the shelf for good. Tickets already won stay valid.'),
                           okLabel: imT('Cut it'), cancelLabel: imT('Keep it'), danger: true })) return;
    const r = await api('/api/promotions/' + encodeURIComponent(p.id) + '/delete', {});
    if (!r.ok) { say(r.error || imT('That didn’t land'), false); return; }
    refresh();
  }

  // ── Add / edit form ──────────────────────────────────────────
  function setIcon(key) {
    $('pa-icons').dataset.value = key;
    Array.from($('pa-icons').children).forEach((b) => b.setAttribute('aria-pressed', b.dataset.key === key ? 'true' : 'false'));
  }
  function buildIconPicker() {
    const box = $('pa-icons'); box.textContent = '';
    state.icons.forEach((key) => {
      const b = button(ICONS[key] || key, 'im-pa-icon-btn', () => setIcon(key));
      b.dataset.key = key; b.setAttribute('aria-label', key); box.appendChild(b);
    });
  }
  function openForm(p) {
    $('pa-form-title').textContent = p ? imT('Edit Prize') : imT('Add Prize');
    $('pa-id').value = p ? p.id : '';
    $('pa-title').value = p ? p.title : '';
    $('pa-badge').value = p ? p.badge : '';
    $('pa-cost').value = p ? p.cost : '';
    $('pa-desc').value = p ? (p.description || '') : '';
    $('pa-limit').value = p ? p.limit_type : 'once';
    $('pa-stock').value = p && p.stock != null ? p.stock : '';
    buildIconPicker(); setIcon(p ? p.icon : 'ticket');
    $('pa-form-error').classList.add('hidden');
    openModal('modal-prize');
  }
  async function save() {
    const id = $('pa-id').value, stock = $('pa-stock').value.trim(), cost = $('pa-cost').value.trim();
    const body = {
      title: $('pa-title').value, badge: $('pa-badge').value, description: $('pa-desc').value,
      icon: $('pa-icons').dataset.value || 'ticket', limit_type: $('pa-limit').value,
      cost: cost === '' ? '' : Number(cost), stock: stock === '' ? null : Number(stock),
    };
    const r = await api(id ? '/api/promotions/' + encodeURIComponent(id) + '/update' : '/api/promotions/create', body);
    if (!r.ok) { const el = $('pa-form-error'); el.textContent = r.error || imT('That did not save.'); el.classList.remove('hidden'); return; }
    closeModal('modal-prize');
    refresh();
  }

  // ── Who won what ───────────────────────────────────────────
  function renderWins() {
    const table = $('pa-wins'); if (!table) return;
    $('pa-wins-empty').hidden = state.wins.length > 0; table.hidden = !state.wins.length;
    const body = $('pa-wins-body'); body.textContent = '';
    state.wins.forEach((w) => {
      const tr = node('tr');
      tr.appendChild(node('td', '', w.student_name || w.student_email || '—'));
      const prize = node('td'); prize.appendChild(node('strong', '', w.title)); prize.appendChild(node('span', 'im-pa-sub', w.badge)); tr.appendChild(prize);
      tr.appendChild(node('td', 'im-pa-mono', w.code_display || ''));
      tr.appendChild(node('td', '', fmtDate(w.created_at)));
      tr.appendChild(node('td', '', w.used_at ? imT('Used') : imT('Not used yet')));
      const act = node('td'), row = node('div', 'im-pa-actions');
      row.appendChild(button(w.used_at ? imT('UNDO') : imT('MARK USED'), 'im-btn-outline im-pa-btn', () => setUsed(w.id, !w.used_at)));
      act.appendChild(row); tr.appendChild(act); body.appendChild(tr);
    });
  }
  async function setUsed(ticketId, used) {
    const r = await api('/api/promotions/tickets/' + encodeURIComponent(ticketId) + '/used', { used: used });
    if (!r.ok) { say(r.error || imT('That didn’t land'), false); return null; }
    say('');
    const wins = await api('/api/promotions/redemptions');
    if (wins.ok) { state.wins = wins.redemptions || []; renderWins(); }
    return r;
  }

  // ── Ticket check at the desk ─────────────────────────────────
  function renderTicket() {
    const box = $('pa-ticket-result'), t = state.ticket;
    box.textContent = ''; box.hidden = !t;
    if (!t) return;
    box.appendChild(node('p', '', imT('Won by') + ' ' + (t.student_name || t.student_email || '—')));
    const prize = node('p'); prize.appendChild(node('strong', '', (ICONS[t.icon] || ICONS.ticket) + ' ' + t.title)); prize.appendChild(node('span', 'im-pa-sub', t.badge));
    box.appendChild(prize);
    box.appendChild(node('p', 'im-pa-mono', imT('Ticket') + ' ' + t.code_display));
    box.appendChild(node('p', '', t.used_at ? imT('Used on') + ' ' + fmtDate(t.used_at) : imT('Not used yet')));
    box.appendChild(button(t.used_at ? imT('UNDO') : imT('MARK USED'), t.used_at ? 'im-btn-outline' : 'im-btn-primary', async () => {
      const r = await setUsed(t.id, !t.used_at);
      if (r && r.ticket) { state.ticket = Object.assign({}, state.ticket, r.ticket); renderTicket(); }
    }));
  }
  async function check() {
    const code = $('pa-code').value.trim();
    if (!code) { say(imT('Enter the code first.'), false); return; }
    const r = await api('/api/promotions/tickets/lookup?code=' + encodeURIComponent(code));
    if (!r.ok) { state.ticket = null; renderTicket(); say(r.error || imT('That didn’t land'), false); return; }
    say(''); state.ticket = r.ticket; renderTicket();
  }

  $('pa-add').addEventListener('click', () => openForm(null));
  $('pa-save').addEventListener('click', save);
  $('pa-check').addEventListener('click', check);
  $('pa-code').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); check(); } });
  if ($('pa-nd')) {
    $('pa-nd-prev').addEventListener('click', () => { if (state.nd > 0) { state.nd -= 1; renderNd(); } });
    $('pa-nd-next').addEventListener('click', () => { if (state.nd < state.promos.length - 1) { state.nd += 1; renderNd(); } });
  }
  refresh();
})();
