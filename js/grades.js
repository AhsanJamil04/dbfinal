/* grades: course grade calculator (weights from the Week 1 outline). Marks are stored only in this browser. */
(function () {
  const { $, $$, S, esc } = App;
  const CATS = [
    { id: 'quiz', t: 'Quizzes', w: 20, keep: 8, note: '2.5% each, best 8 of 10 count', items: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => ({ id: 'q' + n, t: 'Quiz ' + n, max: n === 9 ? 13 : 10 })) },
    { id: 'ws', t: 'Worksheets', w: 8, keep: 8, note: '1% each, best 8 of 10 count', items: [1, 2, 3, 4, 6, 7, 8, 9, 10, 11].map(n => ({ id: 'w' + n, t: 'Worksheet ' + n, max: 10 })) },
    { id: 'lab', t: 'Labs', w: 15, note: '3% each', items: [[1, 30], [2, 40], [3, 30], [4, 30], [5, 50]].map(([n, m]) => ({ id: 'l' + n, t: 'Lab ' + n, max: m })) },
    { id: 'asg', t: 'Assignments', w: 12, note: '6% each', items: [[1, 30], [2, 25]].map(([n, m]) => ({ id: 'a' + n, t: 'Assignment ' + n, max: m })) },
    { id: 'lx', t: 'Lab exam', w: 10, note: 'in person', items: [{ id: 'lx', t: 'Lab exam', max: 10 }] }
  ];
  const FINAL = 35, COURSE = 100 - FINAL;
  const TARGETS = [50, 60, 70, 75, 80, 85, 90, 95];
  const fmt = (x, d) => (Math.round(x * Math.pow(10, d === undefined ? 1 : d)) / Math.pow(10, d === undefined ? 1 : d)).toString();
  const num = v => { if (v === '' || v === null || v === undefined) return null; const x = parseFloat(String(v).replace(',', '.')); return isNaN(x) ? null : x; };

  const store = () => S.map('grades');
  const val = it => { const g = store()[it.id] || {}; return { s: num(g.s), m: num(g.m) || it.max }; };

  /* ---------- the maths ---------- */
  function compute(fill) {
    const out = { cats: [], earned: 0, graded: 0, pending: 0, dropped: new Set() };
    CATS.forEach(c => {
      const keep = c.keep || c.items.length, per = c.w / keep;
      const rows = c.items.map(it => { const v = val(it); return { it, s: v.s, m: v.m, p: v.s === null || !v.m ? null : Math.min(100, Math.max(0, 100 * v.s / v.m)) }; });
      const done = rows.filter(r => r.p !== null), drop = Math.max(0, done.length - keep);
      done.slice().sort((a, b) => a.p - b.p).slice(0, drop).forEach(r => out.dropped.add(r.it.id));
      const counted = done.filter(r => !out.dropped.has(r.it.id));
      const earned = counted.reduce((n, r) => n + r.p / 100 * per, 0), graded = counted.length * per;
      const pending = Math.max(0, c.w - graded);
      out.cats.push({ c, rows, earned, graded, pending });
      out.earned += earned; out.graded += graded; out.pending += pending;
    });
    out.avg = out.graded ? 100 * out.earned / out.graded : null;
    const fillPct = fill === 'full' ? 100 : fill === 'zero' ? 0 : (out.avg === null ? 0 : out.avg);
    out.before = out.earned + out.pending * fillPct / 100; // course mark out of 65 before the final
    return out;
  }

  /* ---------- CourseLink paste import ---------- */
  function parse(text) {
    const lines = String(text).split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    const pts = /(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)/;
    const ident = l => {
      let m;
      if ((m = /^quiz\s*0?(\d+)\b/i.exec(l)) && +m[1] >= 1 && +m[1] <= 10) return { id: 'q' + +m[1], rest: l.slice(m[0].length) };
      if ((m = /^worksheet\s*0?(\d+)\b/i.exec(l))) return { id: 'w' + +m[1], rest: l.slice(m[0].length) };
      if ((m = /^lab\s*exam\b/i.exec(l))) return { id: 'lx', rest: l.slice(m[0].length) };
      if ((m = /^lab\s*0?(\d)\b/i.exec(l))) return { id: 'l' + m[1], rest: l.slice(m[0].length) };
      if ((m = /^assignment\s*0?(\d)\b/i.exec(l))) return { id: 'a' + m[1], rest: l.slice(m[0].length) };
      return null;
    };
    const known = new Set(CATS.flatMap(c => c.items.map(i => i.id))), found = {};
    lines.forEach((l, i) => {
      const h = ident(l); if (!h || !known.has(h.id) || found[h.id]) return;
      let m = pts.exec(h.rest);
      for (let k = 1; !m && k <= 3 && i + k < lines.length; k++) { if (ident(lines[i + k])) break; m = pts.exec(lines[i + k]); }
      if (m) found[h.id] = { s: +m[1], m: +m[2] };
    });
    return found;
  }

  /* ---------- page ---------- */
  const catHTML = c => `<div class="gcat" data-gcat="${c.id}"><div class="gch"><b>${esc(c.t)}</b><span>${c.w}% · ${esc(c.note)}</span><span class="gcs" data-gcs="${c.id}"></span></div>
    <table class="t gt"><tbody>${c.items.map(it => `<tr data-gr="${it.id}"><td>${esc(it.t)}</td><td><input data-gs="${it.id}" inputmode="decimal" autocomplete="off" aria-label="${esc(it.t)} score" placeholder="–"> / <input data-gm="${it.id}" inputmode="decimal" autocomplete="off" aria-label="${esc(it.t)} out of" placeholder="${it.max}"></td><td class="gp" data-gp="${it.id}"></td></tr>`).join('')}</tbody></table></div>`;

  App.tool({
    id: 'grades', title: 'Grade calculator',
    render: () => `<div class="crumb">Study tool · for anyone in CIS*3530 this term</div><h1>Grade calculator</h1>
      <p class="lede">Enter your CourseLink marks to see your mark going into the final and what you need on the final for each target. Your numbers are saved only in this browser on this device; nothing is sent anywhere.</p>
      <details class="panel gimp"><summary><b>Fill in from CourseLink</b> (fastest)</summary><p>On CourseLink open <b>Grades</b>, select the whole page (Ctrl/⌘ + A), copy, and paste it here.</p><textarea rows="5" data-gpaste spellcheck="false" placeholder="Paste your CourseLink grades page here"></textarea><div class="row"><button class="btn pri" data-gimport>Fill in my marks</button><span class="refs" data-gmsg></span></div></details>
      <div class="ggrid"><div>${CATS.map(catHTML).join('')}<div class="row"><button class="btn sm" data-gclear>Clear all my marks</button></div></div>
      <aside class="gsum" aria-live="polite"><div data-gsum></div>
        <label class="gfill">Ungraded coursework counts as <select data-gfill><option value="avg">my average so far</option><option value="full">100%</option><option value="zero">0%</option></select></label>
        <div class="gwhat"><label>If I get <input data-gfinal inputmode="decimal" autocomplete="off" style="width:70px"> % on the final</label><input type="range" min="0" max="100" step="1" data-gslide aria-label="Final exam percentage"><div class="gres" data-gres></div></div>
        <table class="t gneed"><thead><tr><th>Final grade</th><th>Needed on the final</th></tr></thead><tbody data-gneed></tbody></table>
        <p class="refs">Weights from the Week 1 outline: quizzes 20% (best 8 of 10), worksheets 8% (best 8 of 10), labs 15%, assignments 12%, lab exam 10%, final exam 35%. CourseLink is the official record; check the outline for any rule about passing the final.</p></aside></div>`,
    mount(page) {
      CATS.forEach(c => c.items.forEach(it => { const g = store()[it.id] || {}; $(`[data-gs="${it.id}"]`, page).value = g.s ?? ''; $(`[data-gm="${it.id}"]`, page).value = g.m ?? ''; }));
      $('[data-gfill]', page).value = S.get('gfill', 'avg');
      const fin = S.get('gfinal', ''); $('[data-gfinal]', page).value = fin; $('[data-gslide]', page).value = fin === '' ? 70 : fin;
      function draw() {
        const r = compute(S.get('gfill', 'avg'));
        r.cats.forEach(cc => {
          cc.rows.forEach(row => {
            const cell = $(`[data-gp="${row.it.id}"]`, page), tr = $(`[data-gr="${row.it.id}"]`, page), dr = r.dropped.has(row.it.id);
            cell.innerHTML = row.p === null ? '' : `${fmt(row.p)}%${dr ? ' <span class="tag">dropped</span>' : ''}`; tr.classList.toggle('lo', dr);
            const ms = $(`[data-gm="${row.it.id}"]`, page); ms.classList.toggle('odd', num(ms.value) !== null && num(ms.value) !== row.it.max);
          });
          $(`[data-gcs="${cc.c.id}"]`, page).textContent = cc.graded ? `${fmt(cc.earned, 2)} / ${fmt(cc.graded, 2)}${cc.pending > 0.001 ? ` (${fmt(cc.pending, 2)} ungraded)` : ''}` : 'nothing entered';
        });
        const f = num($('[data-gfinal]', page).value);
        $('[data-gsum]', page).innerHTML = r.graded ? `<div class="gbig"><b>${fmt(r.before, 2)}</b><span>/ ${COURSE} going into the final</span></div>
          <div class="gline"><span>Average on graded work</span><b>${fmt(r.avg, 1)}%</b></div><div class="gline"><span>Graded so far</span><b>${fmt(r.graded, 2)} of ${COURSE}%</b></div>${r.pending > 0.001 ? `<div class="gline"><span>Still ungraded</span><b>${fmt(r.pending, 2)}%</b></div>` : ''}<div class="gbar"><i style="width:${r.before / COURSE * 100}%"></i></div>`
          : '<p class="gempty">Enter some marks (or paste them from CourseLink) to see your standing.</p>';
        $('[data-gres]', page).innerHTML = r.graded && f !== null ? `Final grade: <b>${fmt(r.before + FINAL * Math.min(100, Math.max(0, f)) / 100, 1)}%</b>` : '';
        $('[data-gneed]', page).innerHTML = TARGETS.map(t => { const need = 100 * (t - r.before) / FINAL; return `<tr class="${need <= 0 ? 'hi' : need > 100 ? 'lo' : ''}"><td>${t}%</td><td>${!r.graded ? '–' : need <= 0 ? 'already secured' : need > 100 ? 'out of reach' : `<b>${fmt(Math.ceil(need * 10) / 10)}%</b>`}</td></tr>`; }).join('');
      }
      const save = (id, k, v) => { const m = store(), g = Object.assign({}, m[id]); if (v === '' || num(v) === null) delete g[k]; else g[k] = num(v); S.put('grades', id, Object.keys(g).length ? g : null); };
      page.addEventListener('input', e => {
        const t = e.target;
        if (t.dataset.gs) save(t.dataset.gs, 's', t.value);
        else if (t.dataset.gm) save(t.dataset.gm, 'm', t.value);
        else if (t.matches('[data-gfinal]')) { S.set('gfinal', t.value); if (num(t.value) !== null) $('[data-gslide]', page).value = num(t.value); }
        else if (t.matches('[data-gslide]')) { $('[data-gfinal]', page).value = t.value; S.set('gfinal', t.value); }
        else return;
        draw();
      });
      page.addEventListener('change', e => { if (e.target.matches('[data-gfill]')) { S.set('gfill', e.target.value); draw(); } });
      page.addEventListener('click', e => {
        if (e.target.closest('[data-gimport]')) {
          const found = parse($('[data-gpaste]', page).value), ids = Object.keys(found);
          if (!ids.length) { $('[data-gmsg]', page).textContent = 'No grade items found. Paste the whole Grades page, including names like "Quiz1" and points like "10 / 10".'; return; }
          ids.forEach(id => { const it = CATS.flatMap(c => c.items).find(x => x.id === id); S.put('grades', id, { s: found[id].s, m: found[id].m === it.max ? undefined : found[id].m }); $(`[data-gs="${id}"]`, page).value = found[id].s; $(`[data-gm="${id}"]`, page).value = found[id].m === it.max ? '' : found[id].m; });
          $('[data-gpaste]', page).value = ''; $('[data-gmsg]', page).textContent = `Filled in ${ids.length} item${ids.length === 1 ? '' : 's'}. Check them below.`; draw(); return;
        }
        if (e.target.closest('[data-gclear]')) { if (!confirm('Clear every mark you entered on this device?')) return; S.set('grades', {}); $$('[data-gs],[data-gm]', page).forEach(i => { i.value = ''; }); draw(); }
      });
      draw();
    }
  });
  (function () { const t = App.tools.pop(), i = App.tools.findIndex(x => x.id === 'bookmarks'); App.tools.splice(i >= 0 ? i : App.tools.length, 0, t); })();
  App.Grades = { parse, compute, CATS };
  App.addIndex({ t: 'What do I need on the final?', sub: 'Grade calculator', txt: 'grade calculator marks final exam needed weights quizzes worksheets labs assignments lab exam courselink', r: 'grades', el: '' });
})();
