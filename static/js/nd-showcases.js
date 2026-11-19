/* nd-showcases.js — ND-mode step flows for the Showcases page. Phase 16, 2026-11-19.
   Tasks: look at showcases (everyone), add a unit / set showcase details / open or close sign-ups (stage manager, owner).
   Uses ndSteps (nd-steps.js) and the same routes as the standard page. Strings via imT(); textContent only. */
(function () {
  const root = document.getElementById('im-ndt');
  const canEdit = root.dataset.canEdit === 'true';
  const $ = function (id) { return document.getElementById(id); };
  const nd = ndSteps(function () { load(); });
  let classes = [];

  function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function fill(template, values) { return Object.keys(values).reduce(function (t, k) { return t.replace('{' + k + '}', values[k]); }, template); }
  async function post(url, body) {
    try {
      const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) });
      const data = await res.json().catch(function () { return {}; });
      return res.ok && data.ok ? { ok: true, data: data } : { ok: false, error: data.error };
    } catch (e) { return { ok: false, error: imT('Lost the signal. Try again in a moment.') }; }
  }
  async function load() {
    try { const res = await fetch('/api/showcases/overview'); const data = await res.json(); if (data.ok) classes = data.classes; } catch (e) { /* keep the old list */ }
  }

  // ── Step builders ─────────────────────────────────────────────────────────
  function choices(body, items, selected, onPick) {
    const wrap = el('div', 'im-ndt-choices');
    items.forEach(function (item) {
      const b = el('button', 'im-btn-outline im-ndt-choice' + (item.id === selected ? ' is-on' : ''), item.label); b.type = 'button';
      b.setAttribute('aria-pressed', item.id === selected ? 'true' : 'false');
      b.onclick = function () {
        onPick(item);
        wrap.querySelectorAll('.im-ndt-choice').forEach(function (x) { x.classList.remove('is-on'); x.setAttribute('aria-pressed', 'false'); });
        b.classList.add('is-on'); b.setAttribute('aria-pressed', 'true');
      };
      wrap.appendChild(b);
    });
    body.appendChild(wrap);
  }
  function input(body, S, key, type, label, refresh) {
    const field = el(type === 'textarea' ? 'textarea' : 'input', 'im-input im-ndt-field');
    if (type === 'textarea') field.rows = 3; else field.type = type;
    field.value = S[key] || ''; field.setAttribute('aria-label', label);
    field.oninput = function () { S[key] = field.value; refresh(); };
    body.appendChild(field); setTimeout(function () { field.focus(); }, 30);
  }
  function pickClass(onlyOn) {
    return { title: imT('Which class?'), ready: function (S) { return !!S.classId; }, build: function (body, S, refresh) {
      const list = classes.filter(function (c) { return !onlyOn || c.has_showcases; });
      if (!list.length) body.appendChild(el('p', 'im-ndt-sub', imT('No classes here yet.')));
      choices(body, list.map(function (c) { return { id: c.id, label: c.name }; }), S.classId, function (it) { S.classId = it.id; refresh(); });
    } };
  }
  function pickUnit() {
    return { title: imT('Which unit?'), ready: function (S) { return !!S.unitId; }, build: function (body, S, refresh) {
      const items = [];
      classes.forEach(function (c) { c.units.forEach(function (u) { items.push({ id: u.id, label: c.name + ' · ' + u.name }); }); });
      if (!items.length) body.appendChild(el('p', 'im-ndt-sub', imT('No units yet.')));
      choices(body, items, S.unitId, function (it) { S.unitId = it.id; refresh(); });
    } };
  }
  function findUnit(id) {
    for (let i = 0; i < classes.length; i++) { const u = classes[i].units.find(function (x) { return x.id === id; }); if (u) return u; }
    return null;
  }

  // ── Flows ─────────────────────────────────────────────────────────────────
  const FLOWS = {
    look: function () {
      nd.start({ doneTitle: imT('Showcases checked'), doneLine: function () { return imT('All clear.'); }, steps: [
        { title: imT('Which class?'), ready: function (S) { return !!S.classId; }, build: function (body, S, refresh) {
            if (!classes.length) body.appendChild(el('p', 'im-ndt-sub', imT('No classes here yet.')));
            choices(body, classes.map(function (c) { return { id: c.id, label: c.name }; }), S.classId, function (it) { S.classId = it.id; refresh(); });
          } },
        { title: imT('Units'), nextLabel: imT('DONE'), build: function (body, S) {
            const cls = classes.find(function (c) { return c.id === S.classId; });
            if (!cls.has_showcases) { body.appendChild(el('p', 'im-ndt-sub', imT('Showcases are off for this class.'))); return; }
            if (!cls.units.length) { body.appendChild(el('p', 'im-ndt-sub', imT('No units yet.'))); return; }
            cls.units.forEach(function (u) {
              const card = el('div', 'im-ndt-bigcard');
              card.appendChild(el('p', 'im-ndt-big', u.name));
              card.appendChild(el('p', 'im-ndt-sub', u.start_date + ' – ' + u.end_date));
              card.appendChild(el('p', 'im-ndt-sub', u.counts.eligible + ' ' + imT('eligible') + ' · ' + u.counts.can_qualify + ' ' + imT('can still qualify') + ' · ' + u.counts.cannot_qualify + ' ' + imT('cannot qualify')));
              card.appendChild(el('p', 'im-ndt-sub', (u.showcase.show_date || imT('Date to be announced')) + (u.showcase.venue ? ' · ' + u.showcase.venue : '')));
              card.appendChild(el('p', 'im-ndt-sub', u.counts.signed_up + ' ' + imT('signed up') + ' · ' + (u.showcase.signups_closed ? imT('Sign-ups are closed.') : imT('Sign-ups are open.'))));
              body.appendChild(card);
            });
          } }] });
    },

    addunit: function () {
      nd.start({ doneTitle: imT('Unit added'), doneLine: function () { return imT('Students can now work towards its showcase.'); }, steps: [
        pickClass(false),
        { title: imT('Name the unit'), ready: function (S) { return (S.name || '').trim().length > 0; }, build: function (body, S, refresh) { input(body, S, 'name', 'text', imT('Name the unit'), refresh); } },
        { title: imT('First day of the unit'), ready: function (S) { return !!S.start; }, build: function (body, S, refresh) { input(body, S, 'start', 'date', imT('First day of the unit'), refresh); } },
        { title: imT('Last day of the unit'), ready: function (S) { return !!S.end && S.end >= S.start; }, build: function (body, S, refresh) { input(body, S, 'end', 'date', imT('Last day of the unit'), refresh); } },
        { title: imT('How many sessions to attend?'), ready: function (S) { return S.type !== 'sessions' || Number(S.count) > 0; }, build: function (body, S, refresh) {
            S.type = S.type || 'percent';
            choices(body, [{ id: 'percent', label: imT('70 percent of the sessions') }, { id: 'sessions', label: imT('A fixed number of sessions') }], S.type, function (it) { S.type = it.id; refresh(); });
            const hint = el('p', 'im-ndt-sub', imT('If you choose a fixed number, type it here.')); body.appendChild(hint);
            input(body, S, 'count', 'number', imT('Number of sessions'), refresh);
          },
          commit: async function (S) {
            const cls = classes.find(function (c) { return c.id === S.classId; });
            if (!cls.has_showcases) { const on = await post('/api/class/' + S.classId + '/showcases/switch', { enabled: true }); if (!on.ok) return on; }
            const value = S.type === 'sessions' ? Number(S.count) : 70;
            return post('/api/class/' + S.classId + '/showcase-units', { name: S.name.trim(), start_date: S.start, end_date: S.end, threshold_type: S.type, threshold_value: value });
          } }] });
    },

    details: function () {
      nd.start({ doneTitle: imT('Showcase saved'), doneLine: function () { return imT('Date, venue and notes are saved.'); }, steps: [
        pickUnit(),
        { title: imT('Showcase date (optional)'), build: function (body, S, refresh) {
            if (S.date === undefined) { const u = findUnit(S.unitId); S.date = u.showcase.show_date || ''; S.venue = u.showcase.venue || ''; S.notes = u.showcase.notes || ''; }
            input(body, S, 'date', 'date', imT('Showcase date (optional)'), refresh);
          } },
        { title: imT('Venue'), build: function (body, S, refresh) { input(body, S, 'venue', 'text', imT('Venue'), refresh); } },
        { title: imT('Notes for students'), commit: function (S) { return post('/api/showcase-units/' + S.unitId + '/showcase', { show_date: S.date || '', venue: S.venue || '', notes: S.notes || '' }); },
          build: function (body, S, refresh) { input(body, S, 'notes', 'textarea', imT('Notes for students'), refresh); } }] });
    },

    signups: function () {
      nd.start({ doneTitle: imT('Sign-ups updated'), doneLine: function (S) { return S.closed ? imT('Sign-ups are closed.') : imT('Sign-ups are open.'); }, steps: [
        pickUnit(),
        { title: imT('Sign-ups'), ready: function (S) { return S.closed !== undefined; },
          commit: function (S) { return post('/api/showcase-units/' + S.unitId + '/signups/close', { closed: S.closed }); },
          build: function (body, S, refresh) {
            choices(body, [{ id: 'open', label: imT('Open for sign-ups') }, { id: 'closed', label: imT('Closed') }], S.closed === undefined ? null : (S.closed ? 'closed' : 'open'),
              function (it) { S.closed = it.id === 'closed'; refresh(); });
          } }] });
    }
  };

  const ACTIONS = [{ id: 'look', label: imT('Look at showcases') }].concat(canEdit ? [
    { id: 'addunit', label: imT('Add a unit') }, { id: 'details', label: imT('Set showcase date and venue') }, { id: 'signups', label: imT('Open or close sign-ups') }] : []);
  const grid = $('im-ndt-grid');
  ACTIONS.forEach(function (a) { const b = el('button', 'im-btn-outline', a.label); b.type = 'button'; b.onclick = function () { FLOWS[a.id](); }; grid.appendChild(b); });
  load();
})();
