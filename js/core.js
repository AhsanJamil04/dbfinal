/* core: store, router, helpers, shared components */
window.App = (function () {
  const KEY = 'cis3530.v1';
  let mem = {};
  function load() { try { mem = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { mem = {}; } }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch (e) { } }
  load();
  const S = {
    get(k, d) { return mem[k] === undefined ? d : mem[k]; },
    set(k, v) { mem[k] = v; save(); },
    map(k) { if (!mem[k] || typeof mem[k] !== 'object') mem[k] = {}; return mem[k]; },
    put(k, id, v) { const m = S.map(k); if (v === undefined || v === null) delete m[id]; else m[id] = v; save(); },
    reset() { mem = { theme: mem.theme }; save(); }
  };

  const esc = s => String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 1800); }

  /* ---------- relation rendering ---------- */
  // rel = {name, cols:[..], rows:[[..]], pk:[..]}; opts: {rowCls(i,row), cellCls(i,j), cap}
  function relHTML(rel, opts) {
    opts = opts || {};
    const pk = rel.pk || [];
    const head = rel.cols.map(c => `<th class="${pk.includes(c) ? 'pk' : ''}">${esc(c)}</th>`).join('');
    const body = rel.rows.length ? rel.rows.map((r, i) => `<tr class="${opts.rowCls ? opts.rowCls(i, r) || '' : ''}">${r.map((v, j) => `<td class="${v === null ? 'null ' : ''}${opts.cellCls ? opts.cellCls(i, j) || '' : ''}">${v === null ? 'null' : esc(v)}</td>`).join('')}</tr>`).join('')
      : `<tr><td colspan="${rel.cols.length}" class="null">(0 rows)</td></tr>`;
    const cap = opts.cap !== undefined ? opts.cap : (rel.name ? `<b>${esc(rel.name)}</b>` : '');
    const dim = opts.nodim ? '' : `<div class="dim">degree ${rel.cols.length} · cardinality ${rel.rows.length}</div>`;
    return `<div class="rel">${cap ? `<div class="cap">${cap}</div>` : ''}<table class="t"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>${dim}</div>`;
  }

  /* ---------- stepper (worked examples) ---------- */
  // cfg: {id, title, problem(html), steps:[{t,h}], solution(html), refs}
  const steppers = {};
  function stepperHTML(cfg) {
    steppers[cfg.id] = cfg;
    return `<div class="stepper" id="st-${cfg.id}" data-st="${cfg.id}">
      <div class="shead"><h4>${cfg.title}</h4><span>${bmBtn('st-' + cfg.id, cfg.title)}</span></div>
      ${cfg.problem ? `<div class="prob">${cfg.problem}</div>` : ''}
      <div class="sbody" aria-live="polite"></div>
      <div class="sctl"><button class="btn sm" data-a="prev">◀ Previous</button><button class="btn sm pri" data-a="next">Next ▶</button>
      <div class="dots"></div><button class="btn sm" data-a="reset">Reset</button><button class="btn sm" data-a="sol">Show solution</button></div></div>`;
  }
  function stepperMount(root) {
    $$('.stepper', root).forEach(el => {
      const cfg = steppers[el.dataset.st]; if (!cfg || el.dataset.mounted) return; el.dataset.mounted = 1;
      let i = -1, sol = false;
      const body = $('.sbody', el), dots = $('.dots', el);
      dots.innerHTML = cfg.steps.map((_, k) => `<i title="Step ${k + 1}" data-k="${k}"></i>`).join('');
      function draw() {
        if (sol) {
          body.innerHTML = `<div class="stitle">Full solution</div>${cfg.solution || cfg.steps.map((s, k) => `<p><b>Step ${k + 1}. ${s.t}</b></p>${s.h}`).join('')}`;
        } else if (i < 0) {
          body.innerHTML = `<p class="refs">${cfg.steps.length} steps. Try it yourself first, then press <b>Next</b> to reveal one step at a time${cfg.refs ? ' · Source: ' + cfg.refs : ''}.</p>`;
        } else {
          const s = cfg.steps[i];
          body.innerHTML = `<div class="stitle">Step ${i + 1} of ${cfg.steps.length}: ${s.t}</div>${s.h}`;
          if (s.after) s.after(body);
        }
        $$('i', dots).forEach((d, k) => d.classList.toggle('on', !sol && k <= i));
        $('[data-a=prev]', el).disabled = sol || i < 0;
        $('[data-a=next]', el).disabled = !sol && i >= cfg.steps.length - 1;
        $('[data-a=sol]', el).textContent = sol ? 'Hide solution' : 'Show solution';
        if (!sol && i === cfg.steps.length - 1) markStepper(cfg.id);
      }
      el.addEventListener('click', e => {
        const a = e.target.closest('[data-a]'); const d = e.target.closest('.dots i');
        if (d) { sol = false; i = +d.dataset.k; draw(); return; }
        if (!a) return;
        const act = a.dataset.a;
        if (act === 'next') { if (sol) { sol = false; } else i = Math.min(cfg.steps.length - 1, i + 1); }
        if (act === 'prev') i = Math.max(-1, i - 1);
        if (act === 'reset') { i = -1; sol = false; }
        if (act === 'sol') { sol = !sol; if (sol) markStepper(cfg.id); }
        draw();
      });
      el.tabIndex = 0;
      el.addEventListener('keydown', e => {
        if (e.target !== el) return;
        if (e.key === 'ArrowRight') { $('[data-a=next]', el).click(); e.preventDefault(); }
        if (e.key === 'ArrowLeft') { $('[data-a=prev]', el).click(); e.preventDefault(); }
      });
      draw();
    });
  }
  function markStepper(id) { S.put('ex', id, 1); }

  /* ---------- tabs ---------- */
  function tabsMount(root) {
    $$('[data-tabs]', root).forEach(box => {
      const btns = $$(':scope > .tabs button', box), panes = $$(':scope > [data-pane]', box);
      function show(k) { btns.forEach(b => b.classList.toggle('on', b.dataset.k === k)); panes.forEach(p => p.hidden = p.dataset.pane !== k); }
      btns.forEach(b => b.addEventListener('click', () => show(b.dataset.k)));
      show(btns[0] && btns[0].dataset.k);
    });
  }

  /* ---------- bookmarks / done ---------- */
  const SVG_BM = '<svg viewBox="0 0 24 24"><path d="M6 3h12v18l-6-4-6 4z"/></svg>';
  function bmBtn(id, title) {
    const on = !!S.map('bm')[id];
    return `<button class="bmk ${on ? 'on' : ''}" data-bm="${esc(id)}" data-bmt="${esc(title)}" title="Bookmark" aria-label="Bookmark ${esc(title)}" aria-pressed="${on}">${SVG_BM}</button>`;
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-bm]'); if (!b) return;
    const id = b.dataset.bm, m = S.map('bm');
    if (m[id]) { S.put('bm', id, null); toast('Bookmark removed'); }
    else { S.put('bm', id, { t: b.dataset.bmt, r: location.hash.slice(1) || 'home', at: Date.now() }); toast('Bookmarked'); }
    $$(`[data-bm="${CSS.escape(id)}"]`).forEach(x => { x.classList.toggle('on', !!S.map('bm')[id]); x.setAttribute('aria-pressed', !!S.map('bm')[id]); });
  });
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-done]'); if (!b) return;
    const id = b.dataset.done; const on = !S.map('done')[id];
    S.put('done', id, on ? 1 : null);
    b.classList.toggle('on', on); b.textContent = on ? '✓ Understood' : 'Mark understood';
    App.refreshNav && App.refreshNav();
  });

  /* ---------- chapters & router ---------- */
  const chapters = []; // {id,title,short,week,refs,intro,sections:[{id,t,h,mount}]}
  const tools = [];    // {id,title,render}
  function chapter(c) { chapters.push(c); }
  function tool(t) { tools.push(t); }
  function chapProgress(c) {
    const d = S.map('done'); const n = c.sections.length;
    const k = c.sections.filter(s => d[c.id + ':' + s.id]).length;
    return { k, n, p: n ? k / n : 0 };
  }
  function renderChapter(c) {
    const pg = chapProgress(c);
    let h = `<div class="crumb">${esc(c.week)} · ${pg.k}/${pg.n} sections understood</div><h1>${esc(c.title)}</h1><p class="lede">${c.intro}</p>
      <p class="refs">Sources: ${c.refs}</p>
      <div class="chips" aria-label="Sections">${c.sections.map(s => `<button data-jump="${c.id}-${s.id}">${esc(s.t)}</button>`).join('')}</div>`;
    h += c.sections.map(s => {
      const id = c.id + ':' + s.id, done = !!S.map('done')[id];
      return `<section class="sec" id="${c.id}-${s.id}"><div class="sechead"><h2>${esc(s.t)}</h2><div class="secbtns">${bmBtn(c.id + '-' + s.id, c.short + ': ' + s.t)}<button class="btn sm donebtn ${done ? 'on' : ''}" data-done="${id}">${done ? '✓ Understood' : 'Mark understood'}</button></div></div>${typeof s.h === 'function' ? s.h() : s.h}</section>`;
    }).join('');
    const idx = chapters.indexOf(c), nx = chapters[idx + 1], pv = chapters[idx - 1];
    h += `<div class="row" style="margin-top:34px;justify-content:space-between">${pv ? `<a class="btn" href="#${pv.id}">◀ ${esc(pv.short)}</a>` : '<span></span>'}${nx ? `<a class="btn pri" href="#${nx.id}">${esc(nx.short)} ▶</a>` : '<a class="btn pri" href="#revise">Last-minute revision ▶</a>'}</div>`;
    return h;
  }
  function route() {
    const name = (location.hash || '#home').slice(1) || 'home';
    const old = $('#page'), page = old.cloneNode(false); // a fresh element drops the previous page's listeners
    old.replaceWith(page);
    let found = chapters.find(c => c.id === name), t = tools.find(x => x.id === name);
    if (!found && !t) { t = tools.find(x => x.id === 'home'); }
    try {
      if (found) {
        page.innerHTML = renderChapter(found);
        found.sections.forEach(s => { if (s.mount) { try { s.mount($('#' + found.id + '-' + s.id)); } catch (e) { console.error(e); } } });
      } else {
        page.innerHTML = t.render();
        if (t.mount) t.mount(page);
      }
    } catch (e) { console.error(e); page.innerHTML = `<p class="err">Something went wrong rendering this page: ${esc(e.message)}</p>`; }
    stepperMount(page); tabsMount(page);
    $$('[data-jump]', page).forEach(b => b.addEventListener('click', () => { const el = document.getElementById(b.dataset.jump); if (el) el.scrollIntoView({ behavior: 'smooth' }); }));
    const pend = App._scrollTo; App._scrollTo = null;
    if (pend && document.getElementById(pend)) setTimeout(() => document.getElementById(pend).scrollIntoView(), 30); else window.scrollTo(0, 0);
    S.set('last', name);
    refreshNav();
    $('#side').classList.remove('open');
    afterRoute.forEach(f => { try { f(page, name, found || null); } catch (e) { console.error(e); } });
  }
  const afterRoute = []; // hooks: f(pageEl, routeName, chapterOrNull)
  function refreshNav() {
    const cur = (location.hash || '#home').slice(1) || 'home';
    $('#routeList').innerHTML = chapters.map(c => {
      const p = chapProgress(c).p;
      return `<li><a href="#${c.id}" class="${cur === c.id ? 'cur' : ''}"><span class="stop ${p >= 1 ? 'full' : p > 0 ? 'half' : ''}"></span><span>${esc(c.short)}<br><small style="opacity:.7">${esc(c.week)}</small></span></a></li>`;
    }).join('');
    $('#toolList').innerHTML = tools.filter(t => t.nav !== false).map(t => `<li><a href="#${t.id}" class="${cur === t.id ? 'cur' : ''}"><span class="stop"></span><span>${esc(t.title)}</span></a></li>`).join('');
    let k = 0, n = 0; chapters.forEach(c => { const p = chapProgress(c); k += p.k; n += p.n; });
    $('#topProg').innerHTML = `Progress <b>${n ? Math.round(100 * k / n) : 0}%</b>`;
  }

  /* ---------- search ---------- */
  const index = []; // {t, sub, txt, go:{r, el}}
  const meta = { steppers: new Set(), traps: [] };
  function addIndex(item) { index.push(item); }
  function buildChapterIndex() {
    chapters.forEach(c => c.sections.forEach(s => {
      const tmp = document.createElement('div'); tmp.innerHTML = typeof s.h === 'function' ? s.h() : s.h;
      $$('.stepper', tmp).forEach(x => meta.steppers.add(x.dataset.st));
      $$('.trap', tmp).forEach(x => meta.traps.push({ ch: c.id, el: c.id + '-' + s.id, h: x.innerHTML }));
      addIndex({ t: s.t, sub: c.short, txt: (s.t + ' ' + tmp.textContent).toLowerCase(), r: c.id, el: c.id + '-' + s.id });
    }));
  }
  function search(q) {
    q = q.trim().toLowerCase(); if (q.length < 2) return [];
    const words = q.split(/\s+/);
    return index.map(it => {
      let sc = 0; for (const w of words) { if (!it.txt.includes(w)) return null; if (it.t.toLowerCase().includes(w)) sc += 5; sc += 1; }
      return { it, sc };
    }).filter(Boolean).sort((a, b) => b.sc - a.sc).slice(0, 14).map(x => x.it);
  }
  function go(r, el) { App._scrollTo = el || null; if ((location.hash.slice(1) || 'home') === r) route(); else location.hash = r; }

  return { S, esc, $, $$, toast, relHTML, stepperHTML, stepperMount, tabsMount, bmBtn, chapter, tool, chapters, tools, chapProgress, route, refreshNav, addIndex, buildChapterIndex, search, go, index, meta, afterRoute };
})();
