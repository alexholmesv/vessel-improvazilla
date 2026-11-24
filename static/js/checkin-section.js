/* checkin-section.js — Improvazilla student self check-in card (Phase 18.7, 2026-11-24).
 * GET /api/my/checkin lists today's classes whose window is open; POST sends the teacher's 4-digit code.
 * Text via textContent; strings via imT(). Loaded only when the self_checkin module is on. */
(function () {
  'use strict';
  const root = document.getElementById('im-ci');
  if (!root) return;
  const list = document.getElementById('im-ci-list');

  function node(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }
  function say(p, text, ok) { p.textContent = text; p.dataset.ok = ok ? '1' : '0'; }

  const REFUSALS = {
    already_checked_in: 'You are already checked in.',
    marked_absent: 'Your teacher marked you absent. Ask them to change it.',
    locked: 'Too many wrong codes. Ask your teacher to check you in.',
  };
  function refusal(r) {
    if (r.code === 'wrong_code') return imT('That code is not right. {n} tries left.').replace('{n}', r.tries_left);
    return imT(REFUSALS[r.code] || 'Check-in is closed for this class.');
  }

  function card(c) {
    const box = node('div', 'im-ci-class');
    const name = node('p', 'im-ci-name', c.name);
    name.appendChild(node('span', 'im-ci-time', c.time || ''));
    box.appendChild(name);
    const msg = node('p', 'im-ci-msg');
    msg.setAttribute('role', 'status');
    if (c.status === 'present' || c.status === 'late') { say(msg, imT('You are already checked in.'), true); box.appendChild(msg); return box; }
    const form = node('form', 'im-ci-form');
    const input = node('input', 'im-ci-input');
    input.type = 'text'; input.inputMode = 'numeric'; input.autocomplete = 'one-time-code'; input.maxLength = 4; input.pattern = '[0-9]{4}';
    input.setAttribute('aria-label', imT('4-digit class code'));
    const btn = node('button', 'im-btn-primary', imT('Check in'));
    btn.type = 'submit';
    form.append(input, btn);
    form.addEventListener('submit', async function (ev) {
      ev.preventDefault();
      btn.disabled = true;
      let r;
      try {
        const res = await fetch('/api/my/checkin', { method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ class_id: c.class_id, code: input.value.trim() }) });
        r = await res.json();
      } catch (e) { r = { ok: false, code: 'network' }; }
      btn.disabled = false;
      if (r.ok) {
        form.remove();
        say(msg, imT('You are in! Welcome to the stage.') + (r.front_row ? ' ' + imT('FRONT ROW! You were first through the door.') : ''), true);
      } else if (r.code === 'network') {
        say(msg, imT('Lost the signal. Try again in a moment.'), false);
      } else {
        say(msg, refusal(r), false);
        if (r.code !== 'wrong_code') form.remove();
      }
    });
    box.append(form, msg);
    return box;
  }

  fetch('/api/my/checkin').then(function (res) { return res.json(); }).then(function (r) {
    if (!r.ok || !r.classes.length) return;
    list.replaceChildren.apply(list, r.classes.map(card));
    root.hidden = false;
  }).catch(function () { /* no card is better than a broken one */ });
})();
