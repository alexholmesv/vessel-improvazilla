/* my-attendance.js — the student's own sessions, newest first (19.11, 2026-11-30, Claude).
 * Text via textContent; strings via imT(). */
(function () {
  'use strict';
  const root = document.getElementById('im-ma');
  if (!root) return;
  const list = document.getElementById('im-ma-list');
  const more = document.getElementById('im-ma-more');
  const FIRST_PAGE = 8;
  const MARKS = { present: 'PRESENT', late: 'LATE', absent: 'ABSENT' };

  function node(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }

  function row(entry) {
    const item = node('li', 'im-ma-row');
    const what = node('span', 'im-ma-what', entry.class_name);
    what.appendChild(node('span', 'im-ma-date', entry.date));
    item.append(what, node('span', 'im-ma-mark is-' + entry.status, imT(MARKS[entry.status])));
    return item;
  }

  function show(history) {
    list.replaceChildren.apply(list, history.slice(0, FIRST_PAGE).map(row));
    if (!history.length) list.appendChild(node('li', 'im-ma-empty', imT('No sessions on your record yet. Your first entrance awaits.')));
    more.hidden = history.length <= FIRST_PAGE;
    more.textContent = imT('Show all ({n})').replace('{n}', history.length);
    more.onclick = function () { list.replaceChildren.apply(list, history.map(row)); more.hidden = true; };
    root.hidden = false;
  }

  function load() {
    fetch('/api/my/attendance').then(function (res) { return res.json(); }).then(function (r) {
      if (r.ok) show(r.history);
    }).catch(function () { /* no section is better than a broken one */ });
  }
  document.addEventListener('im:checked-in', load);
  load();
})();
