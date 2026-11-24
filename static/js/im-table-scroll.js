/* Wrap every .im-table in a horizontal scroller so wide tables scroll on phones instead of squashing or
   pushing the page sideways. Runs once on load; tables added later can call window.imWrapTables(root). */
(function () {
  function wrap(root) {
    (root || document).querySelectorAll('table.im-table').forEach(function (t) {
      var p = t.parentNode;
      if (!p || (p.classList && p.classList.contains('im-table-scroll'))) return;
      var w = document.createElement('div');
      w.className = 'im-table-scroll';
      w.tabIndex = 0; // keyboard users can scroll it
      p.insertBefore(w, t);
      w.appendChild(t);
    });
  }
  window.imWrapTables = wrap;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { wrap(); });
  else wrap();
})();
