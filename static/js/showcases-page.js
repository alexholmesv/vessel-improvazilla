/* showcases-page.js — Showcases dashboard (/showcases). Phase 16, 2026-11-19.
   One card per active class, its units inside. "Manage units" moves the units editor
   (#showcase-editor, partials/_showcase_units_editor.html) into the card; "Done" puts it back and refreshes.
   User-entered text is set with textContent only. Strings via imT(). */
(function () {
  const list = document.getElementById('scd-list');
  const canEdit = list.dataset.canEdit === 'true';
  const holder = document.getElementById('showcase-editor') ? document.getElementById('showcase-editor').parentNode : null;
  let open = null;  // { classId, button, body } while a card is being managed

  function node(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function say(text) { const e = document.getElementById('scd-error'); e.textContent = text || ''; e.hidden = !text; }
  const PHASE = { upcoming: ['Upcoming', 'im-badge-surface'], current: ['In progress', 'im-badge-teal'], past: ['Finished', 'im-badge-gold'] };

  function unitRow(unit) {
    const row = node('div', 'im-scd-unit');
    const head = node('div', 'im-scd-unit-head');
    head.appendChild(node('strong', 'im-scd-unit-name', unit.name));
    const phase = PHASE[unit.phase] || PHASE.upcoming;
    head.appendChild(node('span', 'im-badge ' + phase[1], imT(phase[0])));
    row.appendChild(head);
    row.appendChild(node('p', 'im-scd-line', unit.start_date + ' – ' + unit.end_date));
    const c = unit.counts;
    row.appendChild(node('p', 'im-scd-line', c.eligible + ' ' + imT('eligible') + ' · ' + c.can_qualify + ' ' + imT('can still qualify') + ' · ' + c.cannot_qualify + ' ' + imT('cannot qualify')));
    const show = unit.showcase;
    row.appendChild(node('p', 'im-scd-line', (show.show_date || imT('Date to be announced')) + (show.venue ? ' · ' + show.venue : '')));
    row.appendChild(node('p', 'im-scd-line', c.signed_up + ' ' + imT('signed up') + ' · ' + (show.signups_closed ? imT('Sign-ups are closed.') : imT('Sign-ups are open.'))));
    return row;
  }

  function classCard(cls) {
    const card = node('article', 'im-scd-card');
    card.dataset.classId = cls.id;
    const head = node('div', 'im-scd-card-head');
    const titles = node('div');
    titles.appendChild(node('h2', 'im-scd-class', cls.name));
    titles.appendChild(node('p', 'im-scd-line', [cls.schedule_day, cls.schedule_time, cls.instructor].filter(Boolean).join(' · ')));
    head.appendChild(titles);
    const badge = node('span');
    paintBadge(badge, cls.has_showcases);
    badge.dataset.role = 'badge';
    head.appendChild(badge);
    card.appendChild(head);

    const body = node('div', 'im-scd-body');
    if (!cls.has_showcases) body.appendChild(node('p', 'im-scd-line', imT('Showcases are off for this class.')));
    else if (!cls.units.length) body.appendChild(node('p', 'im-scd-line', imT('No units yet.')));
    else cls.units.forEach(function (u) { body.appendChild(unitRow(u)); });
    card.appendChild(body);

    if (canEdit) {
      const manage = node('div', 'im-scd-manage'); manage.hidden = true;
      const button = node('button', 'im-btn-outline', cls.has_showcases ? imT('Manage units') : imT('Enable showcases'));
      button.type = 'button';
      button.dataset.role = 'manage-button';
      button.addEventListener('click', function () { toggle(cls); });
      card.appendChild(button); card.appendChild(manage);
    }
    return card;
  }

  function paintBadge(badge, on) {
    badge.className = 'im-badge ' + (on ? 'im-badge-teal' : 'im-badge-surface');
    badge.textContent = on ? imT('Showcases on') : imT('Showcases off');
  }

  // "Enable showcases" really switches them on, then opens the units editor.
  async function enable(classId) {
    const result = await window.showcaseRequest('/api/class/' + classId + '/showcases/switch', 'POST', { enabled: true });
    say(result.ok ? '' : (result.data.error || imT('Action failed.')));
    return result.ok;
  }

  async function toggle(cls) {
    if (open && open.classId === cls.id) { await close(); return; }
    if (open) await close();   // redraws the cards, so the card is looked up again below
    if (!cls.has_showcases) {
      if (!(await enable(cls.id))) return;
      await load();
    }
    const card = list.querySelector('[data-class-id="' + cls.id + '"]');
    if (card) openEditor(cls.id, card);
  }

  function openEditor(classId, card) {
    const button = card.querySelector('[data-role="manage-button"]');
    const manage = card.querySelector('.im-scd-manage');
    manage.hidden = false; card.querySelector('.im-scd-body').hidden = true;
    manage.appendChild(document.getElementById('showcase-editor'));
    button.textContent = imT('Done');
    open = { classId: classId, badge: card.querySelector('[data-role="badge"]') };
    window.showcaseEditorLoad(classId);
  }

  document.addEventListener('showcase-switched', function (event) {
    if (open && open.classId === event.detail.classId) paintBadge(open.badge, event.detail.enabled);
  });

  async function close() {  // the editor goes back to its holder before the cards are redrawn
    if (holder) holder.appendChild(document.getElementById('showcase-editor'));
    open = null;
    await load();
  }

  async function load() {
    try {
      const res = await fetch('/api/showcases/overview');
      const data = await res.json();
      if (!res.ok || !data.ok) { say(data.error || imT('Action failed.')); return; }
      say('');
      list.replaceChildren.apply(list, data.classes.map(classCard));
      document.getElementById('scd-empty').hidden = data.classes.length > 0;
    } catch (e) { say(imT('Lost the signal. Try again in a moment.')); }
  }
  load();
})();
