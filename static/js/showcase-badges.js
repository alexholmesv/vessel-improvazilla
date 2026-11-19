/* showcase-badges.js — showcase status on attendee rows (Phase 16.8, 2026-11-19).
   Used by the class summary slide-over and the Attendance page. Both get `data.showcase` from
   GET /api/class/<id>/summary?date=... (null when there is nothing to show). Names are user-entered:
   everything is set with textContent. Override = staff make a student eligible by hand (no points). */
(function () {
  const STATUS = {
    eligible: { badge: 'im-badge-teal', label: 'ELIGIBLE', plain: 'eligible' },
    can_qualify: { badge: 'im-badge-gold', label: 'CAN STILL QUALIFY', plain: 'can still qualify' },
    cannot_qualify: { badge: 'im-badge-red', label: 'CANNOT QUALIFY', plain: 'cannot qualify' },
  };

  function node(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  // One line above the list: "January · 3 eligible · 2 can still qualify · 1 cannot qualify · 4 signed up".
  window.imShowcaseHeader = function (container, block) {
    if (!block) return;
    const c = block.counts;
    const parts = [block.unit.name,
      c.eligible + ' ' + imT('eligible'), c.can_qualify + ' ' + imT('can still qualify'),
      c.cannot_qualify + ' ' + imT('cannot qualify'), c.signed_up + ' ' + imT('signed up')];
    const box = node('div', 'im-sc-header');
    box.appendChild(node('strong', null, imT('Showcase') + ': '));
    box.appendChild(document.createTextNode(parts.join(' · ')));
    container.appendChild(box);
  };

  async function setOverride(unitId, clientId, enabled) {
    try {
      const res = await fetch('/api/showcase-units/' + encodeURIComponent(unitId) + '/override', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ client_id: clientId, enabled: enabled }) });
      const data = await res.json().catch(function () { return {}; });
      return { ok: res.ok && data.ok, error: data.error };
    } catch (e) { return { ok: false, error: imT('Lost the signal. Try again in a moment.') }; }
  }

  // Adds a status line under an attendee row. `refresh` redraws the caller after an override.
  window.imShowcaseBadge = function (container, afterRow, block, clientId, name, refresh) {
    const s = block && block.students[clientId];
    if (!s) return;
    const meta = STATUS[s.status] || STATUS.can_qualify;
    const line = node('div', 'im-sc-line');
    line.appendChild(node('span', 'im-badge ' + meta.badge, imT(meta.label)));
    line.appendChild(node('span', 'im-sc-count', s.attended + ' / ' + s.required));
    if (s.overridden) line.appendChild(node('span', 'im-sc-note', imT('set by staff')));
    if (s.signed_up) line.appendChild(node('span', 'im-sc-note', imT('signed up')));
    if (block.can_override && (s.overridden || s.status !== 'eligible')) {
      const button = node('button', 'im-btn-outline im-sc-btn', s.overridden ? imT('Remove override') : imT('Make eligible'));
      button.type = 'button';
      button.addEventListener('click', async function () {
        if (!s.overridden) {
          const sure = await imConfirm({
            title: imT('Make this student eligible?'), message: name || '',
            okLabel: imT('Make eligible'), cancelLabel: imT('Never mind') });
          if (!sure) return;
        }
        button.disabled = true;
        const result = await setOverride(block.unit.id, clientId, !s.overridden);
        if (!result.ok) { button.disabled = false; line.appendChild(node('span', 'im-sc-error', result.error || imT('Action failed.'))); return; }
        refresh();
      });
      line.appendChild(button);
    }
    afterRow.insertAdjacentElement('afterend', line);
  };
})();
