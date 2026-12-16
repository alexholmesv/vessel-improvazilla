/* checkin-code.js — ImprovazApp staff "attendance code" card (18.7; reworked 2026-12-16).
 * GET /api/checkin-codes/today lists today's classes until check-in closes. From 1 hour before the start the
 * class's improv word is shown big; students can use it from 15 minutes before the start until 15 minutes after
 * the end. Refreshes every 30 s so a code appears without a reload. "Show big" fills the screen for the room.
 * Text via textContent; strings via imT(). Loaded only when the self_checkin module is on. */
(function () {
  'use strict';
  const root = document.getElementById('im-cc');
  if (!root) return;
  const list = document.getElementById('im-cc-list');
  const big = document.getElementById('im-cc-big');
  document.body.appendChild(big);   // out of any stacking context so it covers the header too
  function node(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }
  function hhmm(iso) { return (iso || '').slice(11, 16); }   // ISO times are already in the school's timezone

  function showBig(c) {
    document.getElementById('im-cc-big-name').textContent = c.name + ' · ' + (c.time || '');
    document.getElementById('im-cc-big-code').textContent = c.code;
    big.hidden = false;
    document.getElementById('im-cc-big-close').focus();
  }
  function hideBig() { big.hidden = true; }
  document.getElementById('im-cc-big-close').addEventListener('click', hideBig);
  big.addEventListener('click', function (e) { if (e.target === big) hideBig(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !big.hidden) hideBig(); });

  function item(c) {
    const box = node('div', 'im-cc-item');
    box.dataset.state = c.state;
    const head = node('div', 'im-cc-head');
    const name = node('span', 'im-ci-name', c.name);
    name.appendChild(node('span', 'im-ci-time', c.time || ''));
    head.appendChild(name);
    if (c.mine) head.appendChild(node('span', 'im-badge im-badge-red', imT('YOUR CLASS')));
    if (c.state === 'open') head.appendChild(node('span', 'im-badge im-badge-teal', imT('OPEN NOW')));
    if (c.state === 'staff_only') head.appendChild(node('span', 'im-badge im-badge-surface', imT('STAFF PREVIEW')));
    box.appendChild(head);
    let when;
    if (c.state === 'later') {
      when = imT('The code appears at {t}, one hour before class.').replace('{t}', hhmm(c.shows_at));
    } else {
      box.appendChild(node('p', 'im-cc-code', c.code));
      when = c.state === 'open'
        ? imT('Open now: students can check in until {close}.').replace('{close}', hhmm(c.closes_at))
        : imT('Only staff can see this for now. Students can use it from {open} until {close}.')
            .replace('{open}', hhmm(c.opens_at)).replace('{close}', hhmm(c.closes_at));
    }
    box.appendChild(node('p', 'im-cc-when', when));
    if (c.code) {
      const b = node('button', 'im-btn-outline', imT('Show big'));
      b.type = 'button';
      b.addEventListener('click', function () { showBig(c); });
      box.appendChild(b);
    }
    return box;
  }

  function load() {
    fetch('/api/checkin-codes/today').then(function (r) { return r.json(); }).then(function (r) {
      if (!r.ok) return;
      root.hidden = !r.classes.length;
      list.replaceChildren.apply(list, r.classes.map(item));
    }).catch(function () { /* keep what is on screen */ });
  }
  load();
  setInterval(function () { if (!document.hidden) load(); }, 30000);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) load(); });
})();
