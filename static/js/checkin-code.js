/* checkin-code.js — Improvazilla teacher "class code" panel (Phase 18.7, 2026-11-24).
 * Lists today's classes for this teacher (GET /api/attendance-sheet/week); "Show class code" fetches
 * GET /api/class/<id>/checkin-code and shows the 4-digit code big. Loaded only when self_checkin is on. */
(function () {
  'use strict';
  const root = document.getElementById('im-cc');
  if (!root) return;
  const list = document.getElementById('im-cc-list');
  function node(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }

  function row(s) {
    const box = node('div', 'im-cc-row');
    const name = node('span', 'im-ci-name', s.title);
    name.appendChild(node('span', 'im-ci-time', s.time || ''));
    const out = node('div');
    const btn = node('button', 'im-btn-outline', imT('Show class code'));
    btn.type = 'button';
    btn.addEventListener('click', async function () {
      if (out.childNodes.length) { out.replaceChildren(); btn.textContent = imT('Show class code'); return; }
      btn.disabled = true;
      let r;
      try { r = await (await fetch('/api/class/' + encodeURIComponent(s.class_id) + '/checkin-code')).json(); } catch (e) { r = { ok: false }; }
      btn.disabled = false;
      if (!r.ok) { out.replaceChildren(node('p', 'im-ci-msg', imT('Could not load the code.'))); return; }
      out.replaceChildren(node('div', 'im-cc-code', r.code),
        node('p', 'im-ci-msg', imT('Students type this in to check themselves in. It works from 15 minutes before class until 15 minutes after it ends.')));
      btn.textContent = imT('Hide code');
    });
    box.append(name, btn, out);
    out.style.flexBasis = '100%';
    return box;
  }

  fetch('/api/attendance-sheet/week').then(function (r) { return r.json(); }).then(function (w) {
    if (!w.ok) return;
    const today = (w.sessions || []).filter(function (s) { return s.date === w.today; });
    if (!today.length) return;
    list.replaceChildren.apply(list, today.map(row));
    root.hidden = false;
  }).catch(function () {});
})();
