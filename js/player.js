/* player: narrated, animated "video" lessons. Scenes reveal parts of the picture as the narrator reaches each sentence. */
(function () {
  const { $, $$, S, esc } = App;
  const V = App.Voice;

  /* ---------- authoring helpers (used by lessons.js) ---------- */
  // data-at="k": hidden until sentence k is spoken. data-on="k:cls" adds cls from sentence k on; "k-m:cls" only during k..m.
  const att = (k, on) => `${k !== undefined && k !== null ? ` data-at="${k}"` : ''}${on ? ` data-on="${on}"` : ''}`;
  const A = (k, h, cls, on) => `<div class="${cls || ''}"${att(k, on)}>${h}</div>`;
  const H = {
    att, A,
    big: (k, h, on) => A(k, h, 'pbig', on),
    note: (k, h, cls, on) => A(k, h, 'pnote ' + (cls || ''), on),
    card: (k, t, b, cls, on) => A(k, `<b>${t}</b><span>${b}</span>`, 'pcard ' + (cls || ''), on),
    arrow: (k, t) => A(k, t || '→', 'parrow'),
    sym: (k, t) => A(k, t, 'psym'),
    row: (...xs) => `<div class="prow">${xs.join('')}</div>`,
    col: (...xs) => `<div class="pcol">${xs.join('')}</div>`,
    L: (h, on, at) => `<span class="ln"${att(at, on)}>${h || ' '}</span>`,
    PRE: (...lines) => `<pre class="pcode">${lines.join('')}</pre>`,
    RECAP: items => `<ul class="precap">${items.map((x, i) => `<li data-at="${i + 1}">${x}</li>`).join('')}</ul>`,
    // relational schema line: SC('EMP', [['Ssn','pk'], ['Dno','fk']])
    SC: (name, attrs) => `<div class="psch"><b>${esc(name)}</b>(${attrs.map(([a, f]) => { f = f || ''; let x = esc(a); if (f.includes('pk')) x = `<u>${x}</u>`; if (f.includes('fk')) x = `<i class="fk">${x}</i>`; return x; }).join(', ')})</div>`,
    // table: {cap, cols, rows, pk, at, on, rat:[row at], ron:{i:on}, colOn:{j:on}, con:{'i,j':on}, cat:{'i,j':at}, cls}
    T(o) {
      const pk = o.pk || [], colOn = o.colOn || {}, con = o.con || {}, cat = o.cat || {}, ron = o.ron || {};
      const head = o.cols.map((c, j) => `<th class="${pk.includes(c) ? 'pk' : ''}"${att(null, colOn[j])}>${esc(c)}</th>`).join('');
      const body = o.rows.map((r, i) => `<tr${att(o.rat ? o.rat[i] : null, ron[i])}>${r.map((v, j) => {
        const on = [colOn[j], con[i + ',' + j]].filter(Boolean).join(',');
        return `<td class="${v === null ? 'null' : ''}"${att(cat[i + ',' + j], on)}>${v === null ? 'NULL' : esc(v)}</td>`;
      }).join('')}</tr>`).join('');
      return `<div class="rel ${o.cls || ''}"${att(o.at, o.on)}>${o.cap ? `<div class="cap">${o.cap}</div>` : ''}<table class="t"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>`;
    },
    // schedule: n transactions, ops [[t, html, at, on], ...]
    SCH(n, ops, o) {
      o = o || {};
      return `<div class="rel"${att(o.at, o.on)}><table class="t psch"><thead><tr><th>#</th>${Array.from({ length: n }, (_, i) => `<th>T${i + 1}</th>`).join('')}</tr></thead><tbody>${ops.map((op, k) => `<tr${att(op[2], op[3])}><td class="pt">${k + 1}</td>${Array.from({ length: n }, (_, i) => `<td>${i + 1 === op[0] ? op[1] : ''}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
    },
    // precedence / wait-for graph: n nodes, edges [[a, b, label, at, on]]
    PG(n, edges, o) {
      o = o || {};
      const pos = n === 2 ? { 1: [60, 95], 2: [240, 95] } : { 1: [150, 34], 2: [252, 160], 3: [48, 160] };
      let s = `<svg viewBox="0 0 300 196" class="pgv" role="img" aria-label="graph"${att(o.at, o.on)}><defs><marker id="pgm" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0L10,5L0,10z" class="ah"/></marker></defs>`;
      edges.forEach(([a, b, lab, at, on]) => {
        const [x1, y1] = pos[a], [x2, y2] = pos[b], dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L;
        const both = edges.some(e => e[0] === b && e[1] === a), off = both ? 9 : 0, px = -uy * off, py = ux * off;
        const sx = x1 + ux * 25 + px, sy = y1 + uy * 25 + py, ex = x2 - ux * 27 + px, ey = y2 - uy * 27 + py;
        s += `<g${att(at, on)}><line class="pe" x1="${sx}" y1="${sy}" x2="${ex}" y2="${ey}" marker-end="url(#pgm)"/><text class="pl" x="${(sx + ex) / 2 - uy * (off + 11)}" y="${(sy + ey) / 2 + ux * (off + 11) + 4}" text-anchor="middle">${esc(lab)}</text></g>`;
      });
      for (let i = 1; i <= n; i++) { const [x, y] = pos[i]; s += `<g><circle class="pn" cx="${x}" cy="${y}" r="22"/><text class="pnt" x="${x}" y="${y + 5}" text-anchor="middle">T${i}</text></g>`; }
      return s + '</svg>';
    },
    // Chen ER diagram: els [{k:'E'|'W'|'R'|'IR'|'A'|'K'|'P'|'MV'|'D'|'T'|'L', ...}]
    ER(w, h, els) {
      let s = `<svg viewBox="0 0 ${w} ${h}" class="erv" role="img" aria-label="ER diagram">`;
      const g = (e, inner) => `<g${att(e.at, e.on)}>${inner}</g>`;
      const tx = (x, y, t, cls) => `<text x="${x}" y="${y + 4.5}" text-anchor="middle"${cls ? ` class="${cls}"` : ''}>${esc(t)}</text>`;
      els.filter(e => e.k === 'L').forEach(e => {
        const [x1, y1] = e.a, [x2, y2] = e.b; let inner;
        if (e.total) { const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1, ox = -dy / len * 2.6, oy = dx / len * 2.6; inner = `<line class="ln" x1="${x1 + ox}" y1="${y1 + oy}" x2="${x2 + ox}" y2="${y2 + oy}"/><line class="ln" x1="${x1 - ox}" y1="${y1 - oy}" x2="${x2 - ox}" y2="${y2 - oy}"/>`; }
        else inner = `<line class="ln" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
        if (e.lab) { const [lx, ly] = e.lp || [(x1 + x2) / 2, (y1 + y2) / 2 - 8]; inner += `<text class="card" x="${lx}" y="${ly}" text-anchor="middle">${esc(e.lab)}</text>`; }
        s += g(e, inner);
      });
      els.filter(e => e.k !== 'L').forEach(e => {
        const { x, y, t } = e; let inner = '';
        if (e.k === 'E' || e.k === 'W') { const ww = e.w || Math.max(110, t.length * 9 + 26), hh = 40; inner = `<rect class="ent" x="${x - ww / 2}" y="${y - hh / 2}" width="${ww}" height="${hh}"/>` + (e.k === 'W' ? `<rect class="ent2" x="${x - ww / 2 + 4}" y="${y - hh / 2 + 4}" width="${ww - 8}" height="${hh - 8}"/>` : '') + tx(x, y, t, 'et'); }
        else if (e.k === 'R' || e.k === 'IR') { const ww = e.w || Math.max(104, t.length * 8.6 + 36), hh = 56, pts = d => `${x},${y - hh / 2 + d} ${x + ww / 2 - d * 1.9},${y} ${x},${y + hh / 2 - d} ${x - ww / 2 + d * 1.9},${y}`; inner = `<polygon class="rel" points="${pts(0)}"/>` + (e.k === 'IR' ? `<polygon class="ent2" points="${pts(6)}"/>` : '') + tx(x, y, t, 'rt'); }
        else if (e.k === 'T') inner = `<text x="${x}" y="${y}" text-anchor="${e.anchor || 'middle'}" class="${e.cls || 'note'}">${esc(t)}</text>`;
        else {
          const rx = e.rx || Math.max(38, t.length * 4.4 + 16), ry = 17, uw = t.length * 7.2;
          inner = `<ellipse class="att${e.k === 'D' ? ' dash' : ''}" cx="${x}" cy="${y}" rx="${rx}" ry="${ry}"/>` + (e.k === 'MV' ? `<ellipse class="att2" cx="${x}" cy="${y}" rx="${rx - 4}" ry="${ry - 4}"/>` : '') + tx(x, y, t);
          if (e.k === 'K') inner += `<line class="ul" x1="${x - uw / 2}" y1="${y + 8}" x2="${x + uw / 2}" y2="${y + 8}"/>`;
          if (e.k === 'P') inner += `<line class="ul dash" x1="${x - uw / 2}" y1="${y + 8}" x2="${x + uw / 2}" y2="${y + 8}"/>`;
        }
        s += g(e, inner);
      });
      return s + '</svg>';
    }
  };
  App.LH = H;

  /* ---------- engine ---------- */
  const lessons = () => App.LESSONS || [];
  const byId = id => lessons().find(l => l.id === id);
  const words = l => l.scenes.reduce((n, s) => n + s.say.join(' ').split(/\s+/).length, 0);
  const mins = l => Math.max(1, Math.round(words(l) / 155));
  const chOf = l => App.chapters.find(c => c.id === l.ch) || { title: l.title, short: l.title, week: '' };

  function apply(frame, k, all) {
    $$('[data-at]', frame).forEach(el => el.classList.toggle('on', all || +el.dataset.at <= k));
    $$('[data-on]', frame).forEach(el => {
      const want = {};
      el.dataset.on.split(',').forEach(spec => {
        const m = spec.trim().match(/^(\d+)(?:-(\d+))?:([\w-]+)$/); if (!m) return;
        const a = +m[1], b = m[2] === undefined ? null : +m[2];
        want[m[3]] = want[m[3]] || (all ? b === null : (k >= a && (b === null || k <= b)));
      });
      Object.keys(want).forEach(c => el.classList.toggle(c, want[c]));
    });
  }
  const quizHTML = s => `<div class="pquiz"><div class="pqq">${s.quiz.q}</div><div class="pqopts">${s.quiz.o.map((x, i) => `<button class="pqo" data-qi="${i}"><b>${'abcdef'[i]}</b><span>${x}</span></button>`).join('')}</div><div class="pqwhy" hidden></div></div>`;

  function playerHTML(id) {
    const l = byId(id), c = chOf(l);
    const rates = [0.75, 1, 1.25, 1.5, 1.75, 2], r = V.rate();
    return `<div class="player ${S.get('vcc', true) ? '' : 'nocc'}" data-player="${esc(id)}" tabindex="0" aria-label="Video lesson: ${esc(l.title)}. Space plays or pauses, arrow keys change scene.">
      <div class="pscreen"><div class="ptop"><span class="pch">${esc(c.short)}</span><span class="pst"></span></div><div class="pframe"></div>
        <button class="pbigplay" data-p="toggle" aria-label="Play the lesson"><span>▶</span><small>Play · ${l.scenes.length} scenes · about ${mins(l)} min</small></button></div>
      <div class="pcap" aria-live="polite"></div>
      <div class="pbar"><div class="pfill"></div><div class="pticks">${l.scenes.map((s, i) => `<button data-seek="${i}" title="${i + 1}. ${esc(s.t)}" aria-label="Go to scene ${i + 1}: ${esc(s.t)}"></button>`).join('')}</div></div>
      <div class="pctl">
        <button class="btn sm" data-p="prev" aria-label="Previous scene" title="Previous scene (←)">⏮</button>
        <button class="btn sm pri" data-p="toggle" data-tog aria-label="Play">▶ Play</button>
        <button class="btn sm" data-p="next" aria-label="Next scene" title="Next scene (→)">⏭</button>
        <button class="btn sm" data-p="restart" aria-label="Restart the lesson" title="Restart">⟲</button>
        <span class="pcount"></span><span class="pgap"></span>
        <label class="psel">Speed <select data-p="rate" aria-label="Narration speed">${rates.map(x => `<option value="${x}" ${x === r ? 'selected' : ''}>${x}×</option>`).join('')}</select></label>
        <button class="btn sm" data-p="voice" ${V.ok || V.has(id) ? '' : 'disabled title="This browser has no speech voices: captions only"'}></button>
        <button class="btn sm" data-p="cc" aria-label="Captions" title="Captions">CC</button>
        <button class="btn sm" data-p="fs" aria-label="Full screen" title="Full screen">⛶</button>
      </div></div>`;
  }

  let current = null; // the player that is playing
  function mount(el, o) {
    if (el._p) return el._p; o = o || {};
    const l = byId(el.dataset.player);
    const frame = $('.pframe', el), cap = $('.pcap', el), fill = $('.pfill', el), cnt = $('.pcount', el), stl = $('.pst', el), tog = $('[data-tog]', el), vbtn = $('[data-p=voice]', el);
    let sc = 0, ck = -1, playing = false, tok = 0, timer = null, waiting = false, sceneDone = false, narrated = false, ended = false, started = false;
    const answered = new Set();
    const muted = () => !(V.ok || V.has(l.id)) || S.get('vmute', false);
    const setVoice = () => { vbtn.textContent = muted() ? '🔇 Captions only' : '🔊 Voice'; vbtn.setAttribute('aria-pressed', String(!muted())); };
    const setBtn = () => { tog.textContent = playing ? '❚❚ Pause' : (ended ? '⟲ Replay' : '▶ Play'); tog.setAttribute('aria-label', playing ? 'Pause' : 'Play'); el.classList.toggle('playing', playing); el.classList.toggle('started', started); };
    function progress() { const n = l.scenes.length, len = l.scenes[sc].say.length; fill.style.width = ended ? '100%' : (100 * (sc + (sceneDone ? 1 : Math.max(0, ck + 1) / len)) / n) + '%'; }
    function draw(mode) {
      const s = l.scenes[sc];
      frame.innerHTML = s.quiz ? quizHTML(s) : (typeof s.v === 'function' ? s.v() : (s.v || ''));
      frame.classList.remove('enter'); void frame.offsetWidth; frame.classList.add('enter');
      cap.innerHTML = s.say.map((x, i) => `<span data-c="${i}">${esc(x)} </span>`).join('');
      stl.textContent = `${sc + 1}. ${s.t}`; cnt.textContent = `${sc + 1} / ${l.scenes.length}`;
      $$('.pticks button', el).forEach((b, i) => { b.classList.toggle('on', i < sc); b.classList.toggle('cur', i === sc); });
      ck = -1; sceneDone = mode === 'final'; narrated = false; apply(frame, -1, mode === 'final'); progress();
      if (s.quiz && answered.has(sc)) frame.classList.add('answered');
    }
    function onChunk(k) {
      ck = k; apply(frame, k, false);
      $$('[data-c]', cap).forEach(x => x.classList.toggle('now', +x.dataset.c === k));
      const now = $('[data-c].now', cap); if (now && cap.scrollHeight > cap.clientHeight) cap.scrollTop = now.offsetTop - cap.offsetTop - 6;
      progress();
    }
    function finishScene() {
      const s = l.scenes[sc];
      apply(frame, 99, true); sceneDone = true; narrated = true; progress(); $$('[data-c]', cap).forEach(x => x.classList.remove('now'));
      if (s.quiz) { waiting = true; playing = false; setBtn(); frame.classList.add('waiting'); return; }
      const my = tok; timer = setTimeout(() => { if (my === tok && el.isConnected) next(true); }, 900);
    }
    function run() {
      if (!el.isConnected) return;
      if (current && current !== api) current.pause();
      current = api; started = true;
      const my = ++tok; playing = true; waiting = false; setBtn();
      const s = l.scenes[sc];
      V.play(s.say, { from: Math.max(0, ck), silent: muted(), track: { lesson: l.id, scene: sc }, onchunk: k => { if (my === tok && el.isConnected) onChunk(k); } })
        .then(r => { if (my === tok && r === 'done' && el.isConnected) finishScene(); });
    }
    function halt() { tok++; V.stop(); clearTimeout(timer); }
    function pause() { if (!playing) return; halt(); playing = false; setBtn(); }
    function go(i, keep) { halt(); waiting = false; ended = false; sc = Math.max(0, Math.min(l.scenes.length - 1, i)); draw(keep ? 'start' : 'final'); if (keep) run(); else { playing = false; setBtn(); } el.focus({ preventScroll: true }); }
    function next(keep) { if (sc < l.scenes.length - 1) go(sc + 1, keep === undefined ? playing : keep); else finish(); }
    function finish() {
      halt(); playing = false; ended = true; S.put('lw', l.id, 1);
      const all = lessons(), nx = all[all.indexOf(l) + 1];
      frame.innerHTML = `<div class="pend"><div class="pbig">✓ Lesson complete</div><p>${esc(l.title)}</p><div class="prow">
        <button class="btn" data-pe="replay">⟲ Watch again</button><a class="btn" href="#${esc(l.ch)}">Read the chapter</a><a class="btn" href="#drills" data-goto="drills|dr-${esc(l.ch)}">Practise with drills</a>
        ${nx ? `<button class="btn pri" data-pe="next">Next: ${esc(nx.title)} ▶</button>` : ''}</div></div>`;
      cap.innerHTML = '<span>Lesson complete. Replay any scene with the markers below.</span>';
      $$('.pticks button', el).forEach(b => { b.classList.add('on'); b.classList.remove('cur'); }); progress(); setBtn();
      o.onEnd && o.onEnd(l);
    }
    function toggle() {
      if (playing) return pause();
      if (ended) return go(0, true);
      if (waiting) { waiting = false; frame.classList.remove('waiting'); return next(true); }
      if (sceneDone && narrated) return next(true);
      if (sceneDone) draw('start');
      run();
    }
    el.addEventListener('click', e => {
      const b = e.target.closest('[data-p],[data-seek],[data-pe],.pqo'); if (!b) return;
      if (b.dataset.seek !== undefined) return go(+b.dataset.seek, playing);
      if (b.classList.contains('pqo')) {
        const s = l.scenes[sc]; if (!s.quiz || answered.has(sc)) return;
        answered.add(sc); const i = +b.dataset.qi, okk = i === s.quiz.a;
        $$('.pqo', frame).forEach((x, k) => { x.disabled = true; x.classList.toggle('right', k === s.quiz.a); x.classList.toggle('wrong', k === i && !okk); });
        const w = $('.pqwhy', frame); w.hidden = false; w.innerHTML = `<b class="${okk ? 'okt' : 'badt'}">${okk ? 'Correct.' : 'Not quite.'}</b> ${s.quiz.why} <button class="btn sm pri" data-p="cont">Continue ▶</button>`;
        S.put('lq', l.id + ':' + sc, okk ? 1 : 0);
        if (waiting) { /* stay until Continue */ }
        return;
      }
      if (b.dataset.pe === 'replay') return go(0, true);
      if (b.dataset.pe === 'next') { const all = lessons(), nx = all[all.indexOf(l) + 1]; if (nx) o.onNext ? o.onNext(nx) : App.go('watch', 'ls-' + nx.id); return; }
      const a = b.dataset.p;
      if (a === 'toggle') toggle();
      else if (a === 'cont') { waiting = false; frame.classList.remove('waiting'); next(true); }
      else if (a === 'next') next();
      else if (a === 'prev') go(sc - 1, playing);
      else if (a === 'restart') go(0, true);
      else if (a === 'voice') { S.set('vmute', !S.get('vmute', false)); setVoice(); if (playing) { halt(); run(); } }
      else if (a === 'cc') { el.classList.toggle('nocc'); S.set('vcc', !el.classList.contains('nocc')); }
      else if (a === 'fs') { if (document.fullscreenElement) document.exitFullscreen(); else if (el.requestFullscreen) el.requestFullscreen().catch(() => { }); }
    });
    $('[data-p=rate]', el).addEventListener('change', e => { V.setRate(+e.target.value); if (playing) { halt(); run(); } });
    el.addEventListener('keydown', e => {
      if (e.target.closest('select,input,textarea')) return;
      if ((e.key === ' ' || e.key === 'k') && !e.target.closest('button')) { e.preventDefault(); toggle(); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); next(); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); go(sc - 1, playing); }
    });
    const api = { pause, el, go };
    el._p = api; setVoice(); draw('start'); setBtn();
    if (o.auto) run();
    return api;
  }
  App.afterRoute.push(() => { if (current) { current.pause(); current = null; } });

  /* ---------- Video lessons page ---------- */
  function totalMins() { return lessons().reduce((n, l) => n + mins(l), 0); }
  function listHTML(cur) {
    const w = S.map('lw');
    return lessons().map((l, i) => { const c = chOf(l); return `<button class="lcard ${l.id === cur ? 'cur' : ''}" data-lsel="${esc(l.id)}" id="ls-${esc(l.id)}" aria-pressed="${l.id === cur}"><span class="lnum">${i + 1}</span><span class="lbody"><b>${esc(l.title)}</b><small>${esc(c.week)} · ${l.scenes.length} scenes · ~${mins(l)} min${w[l.id] ? ' · <span class="okt">✓ watched</span>' : ''}</small></span></button>`; }).join('');
  }
  App.tool({
    id: 'watch', title: 'Video lessons',
    render() {
      const pend = App._scrollTo && /^ls-(.+)/.exec(App._scrollTo);
      let cur = pend ? pend[1] : S.get('lcur', lessons()[0] && lessons()[0].id); if (!byId(cur)) cur = lessons()[0].id; S.set('lcur', cur);
      const n = Object.keys(S.map('lw')).filter(byId).length;
      return `<div class="crumb">Study tool · ${lessons().length} narrated lessons · about ${totalMins()} minutes · ${n} watched</div><h1>Video lessons</h1>
        <p class="lede">A narrated, animated walkthrough of every chapter, like a short lecture video. Each picture builds up as the narrator explains it, and the lesson pauses for a quick question now and then. The narration is recorded with a natural-sounding voice (it falls back to your browser's voice only if the recording can't load); turn on captions-only mode to read silently.</p>
        <div class="lgrid"><div class="llist" role="list">${listHTML(cur)}</div><div class="lmain" data-lmain>${playerHTML(cur)}</div></div>
        <p class="refs">Keyboard: Space plays or pauses, ← and → change scene. Every chapter page also opens with its lesson.</p>`;
    },
    mount(page) {
      const box = $('[data-lmain]', page);
      const open = (id, auto) => { S.set('lcur', id); box.innerHTML = playerHTML(id); $$('.lcard', page).forEach(b => { const on = b.dataset.lsel === id; b.classList.toggle('cur', on); b.setAttribute('aria-pressed', on); }); mount($('.player', box), { auto, onNext: nx => open(nx.id, true), onEnd: () => { $('.llist', page).innerHTML = listHTML(id); } }); };
      page.addEventListener('click', e => { const b = e.target.closest('[data-lsel]'); if (!b) return; open(b.dataset.lsel, false); if (innerWidth < 900) box.scrollIntoView({ behavior: 'smooth' }); });
      mount($('.player', box), { onNext: nx => open(nx.id, true), onEnd: () => { $('.llist', page).innerHTML = listHTML(S.get('lcur')); } });
    }
  });
  // place "Video lessons" right after Home in the sidebar
  (function () { const t = App.tools.pop(), i = App.tools.findIndex(x => x.id === 'home'); App.tools.splice(i + 1, 0, t); })();

  /* ---------- lesson card at the top of each chapter ---------- */
  App.afterRoute.push((page, name, ch) => {
    if (!ch) return; const l = lessons().find(x => x.ch === ch.id); if (!l) return;
    const anchor = $('.refs', page); if (!anchor) return;
    const w = S.map('lw')[l.id];
    anchor.insertAdjacentHTML('afterend', `<div class="lessonCard" data-lcard="${esc(l.id)}"><div class="lcIcon">▶</div><div class="lcText"><b>Watch the video lesson${w ? ' again' : ''}</b><small>${esc(l.title)} · ${l.scenes.length} narrated scenes · about ${mins(l)} min${w ? ' · ✓ watched' : ''}</small></div><button class="btn pri" data-lplay="${esc(l.id)}">▶ Play</button></div>`);
  });
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-lplay]'); if (!b) return;
    const card = b.closest('[data-lcard]'); const id = b.dataset.lplay;
    card.outerHTML = `<div class="lessonWrap">${playerHTML(id)}</div>`;
    const el = $(`.lessonWrap .player[data-player="${CSS.escape(id)}"]`);
    mount(el, { auto: true }); el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  App.Lessons = { mount, playerHTML, byId, mins, list: lessons };
})();
