/* boot: search index, search box, theme, menu, routing */
(function () {
  const { $, $$, S, esc } = App;
  const strip = h => { const d = document.createElement('div'); d.innerHTML = h; return d.textContent.replace(/\s+/g, ' ').trim(); };
  const chName = id => (App.chapters.find(c => c.id === id) || {}).short || id;

  /* ---------- search index ---------- */
  App.buildChapterIndex();
  App.tools.forEach(t => App.addIndex({ t: t.title, sub: 'Study tool', txt: t.title.toLowerCase(), r: t.id }));
  (App.CHEAT || []).forEach(e => App.addIndex({ t: e.h, sub: 'Cheat sheet · ' + chName(e.ch), txt: (e.h + ' ' + strip(e.b)).toLowerCase(), r: 'cheat', el: 'ce-' + e.id }));
  App.CARDS.forEach(c => App.addIndex({ t: c.f, sub: 'Glossary · ' + chName(c.ch), txt: (c.f + ' ' + c.b).toLowerCase(), r: 'cheat', el: 'g-' + c.id }));
  App.BANK.forEach(q => { const t = strip(q.q); App.addIndex({ t: t.length > 96 ? t.slice(0, 94) + '…' : t, sub: 'Practice · ' + chName(q.ch), txt: (t + ' ' + (q.o || []).join(' ') + ' ' + strip(q.why || q.model || '')).toLowerCase(), r: 'practice', el: 'pq-' + q.id }); });

  /* ---------- search box ---------- */
  const q = $('#q'), res = $('#results'); let items = [], sel = -1;
  function draw() {
    const on = q.value.trim().length >= 2;
    res.classList.toggle('open', on);
    if (!on) { res.innerHTML = ''; return; }
    res.innerHTML = items.length ? items.map((it, i) => `<a href="#${esc(it.r)}" data-i="${i}" role="option" aria-selected="${i === sel}" class="${i === sel ? 'sel' : ''}">${esc(it.t)}<small>${esc(it.sub)}</small></a>`).join('') : '<p class="refs" style="padding:10px 12px;margin:0">No matches. Try a shorter term.</p>';
  }
  function pick(i) { const it = items[i]; if (!it) return; res.classList.remove('open'); q.value = ''; q.blur(); App.go(it.r, it.el || null); }
  q.addEventListener('input', () => { items = App.search(q.value); sel = items.length ? 0 : -1; draw(); });
  q.addEventListener('focus', () => { if (q.value.trim().length >= 2) draw(); });
  q.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault(); if (!items.length) return;
      sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length; draw();
      const a = $(`a[data-i="${sel}"]`, res); if (a) a.scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter') { e.preventDefault(); pick(sel < 0 ? 0 : sel); }
    else if (e.key === 'Escape') { q.value = ''; items = []; draw(); q.blur(); }
  });
  res.addEventListener('click', e => { const a = e.target.closest('a[data-i]'); if (!a) return; e.preventDefault(); pick(+a.dataset.i); });
  document.addEventListener('click', e => { if (!e.target.closest('.searchbox')) res.classList.remove('open'); });
  document.addEventListener('keydown', e => {
    if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return;
    const t = e.target; if (t.closest && t.closest('input,textarea,select,[contenteditable]')) return;
    e.preventDefault(); q.focus();
  });

  /* ---------- theme ---------- */
  const cur = () => document.documentElement.dataset.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  const btn = $('#themeBtn');
  const label = () => { const t = cur(); btn.setAttribute('aria-label', t === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'); btn.title = btn.getAttribute('aria-label'); };
  btn.addEventListener('click', () => { const t = cur() === 'dark' ? 'light' : 'dark'; document.documentElement.dataset.theme = t; S.set('theme', t); label(); App.toast(t === 'dark' ? 'Dark mode' : 'Light mode'); });
  label();

  /* ---------- menu drawer ---------- */
  const side = $('#side');
  $('#menuBtn').addEventListener('click', e => { e.stopPropagation(); side.classList.toggle('open'); });
  document.addEventListener('click', e => { if (side.classList.contains('open') && !e.target.closest('#side')) side.classList.remove('open'); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') side.classList.remove('open'); });

  /* ---------- routing ---------- */
  window.addEventListener('hashchange', App.route);
  App.route();
  if (App.SQL && App.SQL.ready) App.SQL.ready().catch(() => { });
})();
