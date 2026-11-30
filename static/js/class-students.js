/* class-students.js — Improvazilla. Students of one class: enroll or remove, one or many.
 *   imClassStudents.mount(element, classId)   draw the manager inside any element
 *   imClassStudents.open(classId, className)  open it in the shared slide-over
 * Every successful load or change fires document event "im:class-students"
 * with detail {classId, capacity, enrolled, changed}. Markup: partials/_class_students_panel.html. */
(function () {
  const VIEWS = {
    enrolled: { action: 'remove', one: 'Remove', many: 'Remove selected ({n})', cls: 'im-btn-outline',
                done: '{n} left the class.', empty: 'Nobody is in this class yet. Open “Add students” to cast it.' },
    available: { action: 'enroll', one: 'Add', many: 'Enroll selected ({n})', cls: 'im-btn-primary',
                 done: '{n} joined the cast.', empty: 'Everyone is already in this class. Full house!' },
  };
  const ROLE_LABELS = { teacher: 'Teacher', stage_manager: 'Stage Manager' };

  function say(msg, values) {
    return Object.keys(values || {}).reduce((text, k) => text.replace('{' + k + '}', values[k]), imT(msg));
  }
  function part(state, name) { return state.root.querySelector('[data-cst="' + name + '"]'); }
  function url(state, action) {
    return '/api/classes/' + encodeURIComponent(state.classId) + '/students' + (action ? '/' + action : '');
  }
  function shown(state) {
    const q = part(state, 'search').value.trim().toLowerCase();
    return ((state.data || {})[state.view] || []).filter(s => !q || s.name.toLowerCase().includes(q));
  }
  function setStatus(state, text, isError) {
    const line = part(state, 'status');
    line.textContent = text;
    line.classList.toggle('is-error', !!isError);
  }
  async function request(address, body) {
    try {
      const options = body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {};
      const res = await fetch(address, options);
      return await res.json();
    } catch (e) {
      return { ok: false, offline: true };
    }
  }

  // ── Drawing ─────────────────────────────────────────────
  function row(state, student) {
    const item = document.createElement('li'); item.className = 'im-cst-row';
    const label = document.createElement('label'); label.className = 'im-cst-pick';
    const box = document.createElement('input'); box.type = 'checkbox'; box.checked = state.picked.has(student.id);
    box.addEventListener('change', () => {
      if (box.checked) state.picked.add(student.id); else state.picked.delete(student.id);
      drawTools(state);
    });
    const name = document.createElement('span'); name.className = 'im-cst-name'; name.textContent = student.name;
    label.append(box, name);
    if (ROLE_LABELS[student.identity]) {
      const role = document.createElement('span'); role.className = 'im-cst-role';
      role.textContent = imT(ROLE_LABELS[student.identity]); label.appendChild(role);
    }
    const view = VIEWS[state.view];
    const one = document.createElement('button'); one.type = 'button'; one.className = view.cls + ' im-cst-one';
    one.textContent = imT(view.one); one.disabled = state.busy;
    one.setAttribute('aria-label', imT(view.one) + ': ' + student.name);
    one.addEventListener('click', () => change(state, [student.id]));
    item.append(label, one);
    return item;
  }
  function drawTools(state) {
    const view = VIEWS[state.view], rows = shown(state), count = state.picked.size;
    const bulk = part(state, 'bulk');
    bulk.textContent = say(view.many, { n: count });
    bulk.className = view.cls;
    bulk.disabled = state.busy || !count;
    const all = part(state, 'all');
    const picked = rows.filter(s => state.picked.has(s.id)).length;
    all.checked = !!rows.length && picked === rows.length;
    all.indeterminate = picked > 0 && picked < rows.length;
    all.disabled = !rows.length;
  }
  function draw(state) {
    if (!state.data) return;
    const total = state.data.enrolled.length, cap = state.data.capacity;
    part(state, 'count').textContent = cap ? say('Enrolled: {n} of {cap}', { n: total, cap }) : say('Enrolled: {n}', { n: total });
    state.root.querySelectorAll('[data-view]').forEach(tab => {
      const on = tab.dataset.view === state.view;
      tab.classList.toggle('active', on);
      tab.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    const rows = shown(state), list = part(state, 'list'), empty = part(state, 'empty');
    list.replaceChildren(...rows.map(s => row(state, s)));
    const searching = !!part(state, 'search').value.trim();
    empty.textContent = imT(searching ? 'Nobody matches. Try another name.' : VIEWS[state.view].empty);
    empty.hidden = !!rows.length;
    drawTools(state);
  }

  // ── Loading and saving ──────────────────────────────────
  function accept(state, reply) {
    state.data = reply;
    document.dispatchEvent(new CustomEvent('im:class-students', { detail: {
      classId: state.classId, capacity: reply.capacity, enrolled: reply.enrolled, changed: reply.changed } }));
  }
  async function load(state) {
    setStatus(state, imT('Gathering the cast…'));
    const reply = await request(url(state));
    if (!reply.ok) { setStatus(state, imT('Could not load the students. Reload the page and try again.'), true); return; }
    state.data = reply;
    setStatus(state, '');
    draw(state);
  }
  async function confirmRemoval(state, ids) {
    const names = state.data.enrolled.filter(s => ids.includes(s.id)).map(s => s.name).join(', ');
    return imConfirm({ title: imT('Remove from class?'), okLabel: imT('Remove'), cancelLabel: imT('Keep them'),
                       message: names + ' — ' + imT('Their attendance history stays.'), danger: true });
  }
  async function send(state, action, ids) {
    const reply = await request(url(state, action), { student_ids: ids });
    if (reply.code !== 'over_capacity') return reply;
    const yes = await imConfirm({ title: imT('Over capacity'), okLabel: imT('Squeeze them in'), cancelLabel: imT('Never mind'),
      message: say('That puts the class {over} over its limit of {cap}. Enroll anyway?', { over: reply.over, cap: reply.capacity }) });
    if (!yes) return null;
    return request(url(state, action), { student_ids: ids, allow_over_capacity: true });
  }
  async function change(state, ids) {
    if (state.busy || !ids.length) return;
    const view = VIEWS[state.view];
    if (view.action === 'remove' && !(await confirmRemoval(state, ids))) return;
    state.busy = true; setStatus(state, imT('Saving…')); draw(state);
    const reply = await send(state, view.action, ids);
    state.busy = false;
    if (!reply) { setStatus(state, ''); draw(state); return; }
    if (!reply.ok) {
      setStatus(state, imT(reply.offline ? 'Lost the signal. Try again in a moment.' : 'That didn’t take. Reload the page and try again.'), true);
      draw(state); return;
    }
    ids.forEach(id => state.picked.delete(id));
    accept(state, reply);
    setStatus(state, say(view.done, { n: reply.changed }));
    if (view.action === 'enroll' && reply.changed && typeof ndCelebrate === 'function') ndCelebrate(say(view.done, { n: reply.changed }));
    draw(state);
  }

  // ── Public ──────────────────────────────────────────────
  function bind(state) {
    state.root.querySelectorAll('[data-view]').forEach(tab => tab.addEventListener('click', () => {
      state.view = tab.dataset.view; state.picked.clear(); part(state, 'search').value = '';
      setStatus(state, ''); draw(state);
    }));
    part(state, 'search').addEventListener('input', () => draw(state));
    part(state, 'all').addEventListener('change', e => {
      shown(state).forEach(s => { if (e.target.checked) state.picked.add(s.id); else state.picked.delete(s.id); });
      draw(state);
    });
    part(state, 'bulk').addEventListener('click', () => change(state, Array.from(state.picked)));
  }
  function mount(element, classId) {
    const root = document.getElementById('im-cst-template').content.firstElementChild.cloneNode(true);
    element.replaceChildren(root);
    const state = { root, classId, view: 'enrolled', picked: new Set(), data: null, busy: false };
    bind(state);
    drawTools(state);
    load(state);
  }
  function open(classId, className) {
    const panel = document.getElementById('modal-class-students');
    document.getElementById('cst-title').textContent = className || imT('Students');
    mount(document.getElementById('cst-panel-root'), classId);
    document.body.appendChild(panel); // last in the page = on top of any panel already open
    openModal('modal-class-students');
  }
  function close() {
    closeModal('modal-class-students');
    if (document.querySelector('.im-slideover.open')) document.body.style.overflow = 'hidden';
  }
  window.imClassStudents = { mount, open, close };
})();
