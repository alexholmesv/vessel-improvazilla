/* nd-steps.js — small step-flow engine for ND-mode task cards. Phase 16, 2026-11-19.
   Markup: the im-ndt-* ids used by partials/_nd_student_home.html (home / flow / done panels).
   Usage:  const nd = ndSteps();  nd.start({doneTitle, doneLine(S), steps:[{title, build(body,S,refresh), ready(S), commit(S), nextLabel}]});
   A step's commit() may return {ok:false, error} to stay on the step. Text via imT(); DOM via textContent only. */
(function () {
  const $ = function (id) { return document.getElementById(id); };
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  window.ndSteps = function (onHome) {
    let flow = null;
    function show(which) { ['home', 'flow', 'done'].forEach(function (k) { $('im-ndt-' + k).hidden = (k !== which); }); }
    function setErr(message) { $('im-ndt-err').textContent = message || ''; }
    function refresh() { const step = flow.steps[flow.i]; $('im-ndt-next').disabled = step.ready ? !step.ready(flow.S) : false; }
    function pop() { if (reduce) return; const bar = $('im-ndt-fill'); bar.classList.remove('im-ndt-pulse'); void bar.offsetWidth; bar.classList.add('im-ndt-pulse'); }

    function render() {
      const step = flow.steps[flow.i], pct = Math.round(flow.i / flow.steps.length * 100);
      $('im-ndt-fill').style.width = pct + '%';
      document.querySelector('.im-ndt-bar').setAttribute('aria-valuenow', pct);
      $('im-ndt-stepno').textContent = imT('STEP') + ' ' + (flow.i + 1) + ' / ' + flow.steps.length;
      $('im-ndt-steptitle').textContent = step.title;
      const body = $('im-ndt-body'); body.textContent = ''; setErr('');
      step.build(body, flow.S, refresh);
      $('im-ndt-next').textContent = step.nextLabel || (flow.i === flow.steps.length - 1 ? imT('FINISH') : imT('NEXT'));
      refresh();
    }

    async function advance() {
      const step = flow.steps[flow.i];
      if (step.ready && !step.ready(flow.S)) return;
      if (step.commit) {
        $('im-ndt-next').disabled = true;
        const result = await step.commit(flow.S);
        if (result && result.ok === false) { setErr(result.error || imT('That did not go through.')); refresh(); return; }
      }
      pop();
      if (flow.i >= flow.steps.length - 1) {
        $('im-ndt-donetitle').textContent = flow.doneTitle;
        $('im-ndt-doneline').textContent = flow.doneLine(flow.S);
        show('done');
        if (typeof ndCelebrate === 'function') ndCelebrate(flow.doneTitle);
        return;
      }
      flow.i += 1; render();
    }

    function home() { flow = null; show('home'); if (onHome) onHome(); }
    $('im-ndt-next').onclick = advance;
    $('im-ndt-back').onclick = function () { if (!flow || flow.i === 0) { home(); return; } flow.i -= 1; render(); };
    $('im-ndt-home-btn').onclick = home;
    return { start: function (def) { flow = Object.assign({ i: 0, S: {} }, def); show('flow'); render(); }, home: home };
  };
})();
