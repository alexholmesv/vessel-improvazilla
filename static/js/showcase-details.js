/* showcase-details.js — the Showcase box inside a saved unit row (Phase 16.7b, 2026-11-19).
   Loaded by templates/partials/_showcase_units_editor.html. Uses imT() for text and the editor's
   window.showcaseRequest(url, method, body). Shows date / venue / notes, the sign-up list, and
   the close / reopen button. Nothing is written to innerHTML: names are set with textContent. */
(function () {
  const role = (row, name) => row.querySelector('[data-role="' + name + '"]');
  const act = (row, name) => row.querySelector('[data-action="' + name + '"]');
  const sfield = (row, name) => row.querySelector('[data-sfield="' + name + '"]');

  function say(node, text) { node.textContent = text || ''; node.hidden = !text; }

  function summaryText(showcase, count) {
    const when = showcase.show_date || imT('Date to be announced');
    return when + ' · ' + count + ' ' + imT('signed up');
  }

  function renderSignups(row, signups, unitId) {
    const list = role(row, 'signups');
    list.replaceChildren.apply(list, signups.map(function (person) {
      const item = document.createElement('li');
      const name = document.createElement('span');
      name.textContent = person.full_name || person.client_id;
      const remove = document.createElement('button');
      remove.type = 'button'; remove.className = 'im-btn-outline im-showcase-mini';
      remove.textContent = imT('Take off the list');
      remove.addEventListener('click', function () { removeSignup(row, unitId, person); });
      item.append(name, remove);
      return item;
    }));
    say(role(row, 'signups-empty'), signups.length ? '' : imT('Nobody has signed up yet.'));
  }

  function render(row, unitId, data) {
    const showcase = data.showcase;
    sfield(row, 'show_date').value = showcase.show_date || '';
    sfield(row, 'venue').value = showcase.venue || '';
    sfield(row, 'notes').value = showcase.notes || '';
    role(row, 'show-summary').textContent = summaryText(showcase, data.signups.length);
    const closed = !!showcase.signups_closed;
    row.dataset.signupsClosed = closed ? '1' : '';
    role(row, 'signups-state').textContent = closed ? imT('Sign-ups are closed.') : imT('Sign-ups are open.');
    act(row, 'toggle-close').textContent = closed ? imT('Reopen sign-ups') : imT('Close sign-ups');
    renderSignups(row, data.signups, unitId);
  }

  async function load(row, unitId) {
    const result = await window.showcaseRequest('/api/showcase-units/' + unitId + '/overview', 'GET');
    if (!result.ok) { say(role(row, 'show-error'), result.data.error || imT('Could not load the showcase.')); return; }
    say(role(row, 'show-error'), '');
    render(row, unitId, result.data);
  }

  async function save(row, unitId) {
    const body = { show_date: sfield(row, 'show_date').value, venue: sfield(row, 'venue').value, notes: sfield(row, 'notes').value };
    const result = await window.showcaseRequest('/api/showcase-units/' + unitId + '/showcase', 'POST', body);
    if (!result.ok) { say(role(row, 'show-error'), result.data.error || imT('Could not save changes.')); return; }
    await load(row, unitId);
    say(role(row, 'show-error'), '');
    say(role(row, 'show-saved'), imT('Showcase saved.'));
  }

  async function toggleClose(row, unitId) {
    const result = await window.showcaseRequest('/api/showcase-units/' + unitId + '/signups/close', 'POST',
      { closed: !row.dataset.signupsClosed });
    if (!result.ok) { say(role(row, 'show-error'), result.data.error || imT('Action failed.')); return; }
    await load(row, unitId);
  }

  async function removeSignup(row, unitId, person) {
    const confirmed = await imConfirm({
      title: imT('Take this student off the list?'), message: person.full_name || '',
      okLabel: imT('Take off the list'), danger: true,
    });
    if (!confirmed) return;
    const result = await window.showcaseRequest('/api/showcase-units/' + unitId + '/signups/remove', 'POST',
      { client_id: person.client_id });
    if (!result.ok) { say(role(row, 'show-error'), result.data.error || imT('Action failed.')); return; }
    await load(row, unitId);
  }

  // Called by the editor whenever a unit row is (re)drawn as saved.
  window.showcaseDetailsAttach = function (row, unitId) {
    role(row, 'show').hidden = false;
    if (!row.dataset.showWired) {
      row.dataset.showWired = '1';
      act(row, 'save-showcase').addEventListener('click', function () { save(row, row.dataset.unitId); });
      act(row, 'toggle-close').addEventListener('click', function () { toggleClose(row, row.dataset.unitId); });
      sfield(row, 'show_date').closest('details').addEventListener('input', function () { say(role(row, 'show-saved'), ''); });
    }
    load(row, unitId);
  };
})();
