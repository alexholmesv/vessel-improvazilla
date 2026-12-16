/* checkin-section.js — ImprovazApp student self check-in card (Phase 18.7, 2026-11-24).
 * GET /api/my/checkin lists today's classes whose window is open (the student's own, plus walk-in options folded
 * away); POST sends the teacher's improv word (case and spaces do not matter). A walk-in counts for that session only.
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
    const input = node('input', 'im-ci-input im-ci-input-word');
    input.type = 'text'; input.autocomplete = 'off'; input.maxLength = 40; input.required = true;
    input.setAttribute('autocapitalize', 'characters'); input.setAttribute('autocorrect', 'off'); input.spellcheck = false;
    input.placeholder = imT('Class word');
    input.setAttribute('aria-label', imT('Class word from your teacher'));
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
        document.dispatchEvent(new Event('im:checked-in'));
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

  function walkIns(classes) {
    const box = node('details', 'im-ci-walk');
    box.appendChild(node('summary', 'im-ci-walk-title', imT('Walking in to another class?')));
    box.appendChild(node('p', 'im-tb-hint', imT('Pick it, type the code, and you are in for today only.')));
    classes.forEach(function (c) { box.appendChild(card(c)); });
    box.open = classes.some(function (c) { return c.status === 'present' || c.status === 'late'; });
    return box;
  }

  fetch('/api/my/checkin').then(function (res) { return res.json(); }).then(function (r) {
    if (!r.ok || !r.classes.length) return;
    const mine = r.classes.filter(function (c) { return !c.walk_in; });
    const others = r.classes.filter(function (c) { return c.walk_in; });
    list.replaceChildren.apply(list, mine.map(card));
    if (others.length) list.appendChild(walkIns(others));
    root.hidden = false;
  }).catch(function () { /* no card is better than a broken one */ });
})();
