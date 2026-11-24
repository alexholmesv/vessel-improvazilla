/* trophies-section.js — Improvazilla student Trophies section (Phase 18.5, 2026-11-24).
 * Earned trophies (exclusives show how many times, x3), "Up for grabs" (3 random picks closest to earning,
 * exclusives only while a moment is open) and who recently took the exclusives. Data: GET /api/my/trophies.
 * All text via textContent; strings via imT(). Loaded only when the trophy_scheme module is on. */
(function () {
  'use strict';
  const root = document.getElementById('im-tr');
  if (!root) return;

  function node(tag, cls, text) {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text !== undefined) el.textContent = text;
    return el;
  }
  function when(iso) {
    const d = new Date(String(iso || '').replace(' ', 'T') + 'Z');
    return isNaN(d) ? '' : d.toLocaleDateString(document.documentElement.lang || undefined, { month: 'short', day: 'numeric' });
  }
  function points(n) { return n ? '+' + n + ' ' + imT('pts') : ''; }

  function renderEarned(list) {
    const box = $('#im-tr-earned');
    box.replaceChildren();
    if (!list.length) { box.appendChild(node('p', 'im-tr-empty', imT('No trophies yet. Keep showing up!'))); return; }
    list.forEach(function (t) {
      const cell = node('div', 'im-tr-earned');
      cell.title = t.description || '';
      const badge = node('div', 'im-achv', t.icon);
      badge.setAttribute('aria-hidden', 'true');
      if (t.count > 1) badge.appendChild(node('span', 'im-tr-count', '×' + t.count));
      cell.appendChild(badge);
      cell.appendChild(node('p', 'im-tr-name', t.name));
      box.appendChild(cell);
    });
  }

  function renderGrabs(list) {
    const box = $('#im-tr-grabs');
    box.replaceChildren();
    if (!list.length) { box.appendChild(node('p', 'im-tr-empty', imT('Nothing to grab right now. Check back soon.'))); return; }
    list.forEach(function (t) {
      const card = node('div', 'im-tr-card' + (t.kind === 'exclusive' ? ' is-exclusive' : ''));
      const head = node('div', 'im-tr-card-head');
      head.appendChild(node('span', 'im-tr-icon', t.icon));
      head.appendChild(node('span', 'im-tr-card-name', t.name));
      card.appendChild(head);
      card.appendChild(node('p', 'im-tr-trigger', t.trigger));
      if (t.kind === 'exclusive') {
        card.appendChild(node('p', 'im-tr-tag', imT('Only one winner each time')));
        (t.moments || []).forEach(function (m) { card.appendChild(node('p', 'im-tr-moment', imT('Open now') + ': ' + m)); });
      } else if (t.progress) {
        const bar = node('div', 'im-tr-bar');
        bar.setAttribute('role', 'progressbar');
        bar.setAttribute('aria-valuemin', '0');
        bar.setAttribute('aria-valuemax', String(t.progress.need));
        bar.setAttribute('aria-valuenow', String(t.progress.have));
        const fill = node('span', 'im-tr-bar-fill');
        fill.style.width = Math.round(100 * t.progress.have / t.progress.need) + '%';
        bar.appendChild(fill);
        card.appendChild(bar);
        card.appendChild(node('p', 'im-tr-progress', t.progress.have + ' / ' + t.progress.need));
      }
      if (t.points) card.appendChild(node('p', 'im-tr-pts', points(t.points)));
      box.appendChild(card);
    });
  }

  function renderTaken(list) {
    const box = $('#im-tr-taken');
    box.replaceChildren();
    if (!list.length) { box.appendChild(node('p', 'im-tr-empty', imT('No one has taken an exclusive trophy yet.'))); return; }
    list.forEach(function (t) {
      const row = node('p', 'im-tr-taken-row');
      row.appendChild(node('span', 'im-tr-icon', t.icon));
      row.appendChild(node('strong', null, t.name));
      row.appendChild(document.createTextNode(' · ' + (t.holder || '') + (t.moment ? ' · ' + t.moment : '') + (when(t.when) ? ' · ' + when(t.when) : '')));
      box.appendChild(row);
    });
  }

  function $(sel) { return root.querySelector(sel); }

  fetch('/api/my/trophies').then(function (r) { return r.ok ? r.json() : null; }).then(function (data) {
    if (!data || !data.ok) return;
    renderEarned(data.earned || []);
    renderGrabs(data.up_for_grabs || []);
    renderTaken(data.taken || []);
    root.hidden = false;
    const legacy = document.getElementById('im-tr-legacy');
    if (legacy) legacy.hidden = true;
  }).catch(function () { /* leave the classic ACHIEVEMENTS list in place */ });
})();
