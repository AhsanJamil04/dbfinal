/* Transactions: schedule parser, conflict/precedence analysis, value simulation, 2PL lock manager, recovery log */
(function () {
  const { esc, $, $$ } = App;

  /* ---------- parsing ---------- */
  function parseOp(t, txt) {
    const s = txt.trim().replace(/;$/, '').trim(); let m;
    if ((m = s.match(/^(?:read_item|read|r)\s*\(\s*(\w+)\s*\)$/i))) return { t, k: 'r', x: m[1] };
    if ((m = s.match(/^(?:write_item|write|w)\s*\(\s*(\w+)\s*\)$/i))) return { t, k: 'w', x: m[1] };
    if ((m = s.match(/^(?:read_lock|rl|lock_s|s_lock|lock-s)\s*\(\s*(\w+)\s*\)$/i))) return { t, k: 'rl', x: m[1] };
    if ((m = s.match(/^(?:write_lock|wl|lock_x|x_lock|lock-x)\s*\(\s*(\w+)\s*\)$/i))) return { t, k: 'wl', x: m[1] };
    if ((m = s.match(/^(?:unlock|ul|u)\s*\(\s*(\w+)\s*\)$/i))) return { t, k: 'ul', x: m[1] };
    if (/^(?:commit|c)$/i.test(s)) return { t, k: 'c' };
    if (/^(?:rollback|abort|a|failure|fail)$/i.test(s)) return { t, k: 'a' };
    if (/^begin(?:\s+transaction)?$/i.test(s)) return { t, k: 'b' };
    if ((m = s.match(/^([A-Za-z_]\w*)\s*:?=\s*(.+)$/))) { compile(m[2]); return { t, k: '=', v: m[1], e: m[2].trim() }; }
    throw new Error(`T${t}: cannot read "${txt.trim()}". Use read(X), write(X), X = X - 50, read_lock(X), write_lock(X), unlock(X), commit or rollback.`);
  }
  function parse(text) {
    const lines = String(text).split('\n').map(l => l.replace(/--.*$|\/\/.*$/, '').trim()).filter(Boolean);
    const ops = [];
    const lineRe = /^(?:t\d+\s*[:.]?\s+)?T\s*(\d+)\s*[:|]\s*(.+)$/i;
    if (lines.length && lines.every(l => !lineRe.test(l))) {
      // compact: r1(X) w2(Y) c1
      const re = /\b(rl|wl|ul|r|w|c|a|b)(\d+)(?:\(\s*(\w+)\s*\))?/gi; let m; const src = lines.join(' ');
      while ((m = re.exec(src))) { const k = m[1].toLowerCase(), t = +m[2]; if ('rwlu'.includes(k[0]) && k !== 'c' && !m[3]) throw new Error(`${m[0]} needs a data item, e.g. ${m[1]}${m[2]}(X).`); ops.push(k === 'c' || k === 'a' || k === 'b' ? { t, k } : { t, k, x: m[3] }); }
      if (!ops.length) throw new Error('Write one operation per line like  T1: read(X)  or a compact schedule like  r1(X) w2(X) c1 c2.');
      return ops;
    }
    lines.forEach(l => { const m = l.match(lineRe); if (!m) throw new Error(`Cannot read "${l}". Start each line with the transaction, e.g. T1: read(X).`); ops.push(parseOp(+m[1], m[2])); });
    return ops;
  }
  function parseInit(text) {
    const v = {}; String(text || '').split(/[,;\n]/).map(s => s.trim()).filter(Boolean).forEach(p => { const m = p.match(/^(\w+)\s*=\s*(-?[\d.]+)$/); if (!m) throw new Error(`Initial values: cannot read "${p}". Use X=100, Y=50.`); v[m[1]] = +m[2]; });
    return v;
  }
  /* arithmetic expressions */
  function compile(src) {
    const toks = src.match(/\d+(?:\.\d+)?|[A-Za-z_]\w*|[-+*/()]/g) || []; let i = 0;
    if (toks.join('') !== src.replace(/\s+/g, '')) throw new Error(`Cannot evaluate "${src}". Use numbers, names and + - * / ( ).`);
    function prim() { const t = toks[i++]; if (t === '(') { const e = add(); if (toks[i++] !== ')') throw new Error(`Missing ) in "${src}"`); return e; } if (t === '-') { const e = prim(); return env => -e(env); } if (/^\d/.test(t)) return () => +t; if (/^[A-Za-z_]/.test(t)) return env => env(t); throw new Error(`Cannot evaluate "${src}"`); }
    function mul() { let l = prim(); while (toks[i] === '*' || toks[i] === '/') { const o = toks[i++], r = prim(), a = l; l = o === '*' ? env => a(env) * r(env) : env => a(env) / r(env); } return l; }
    function add() { let l = mul(); while (toks[i] === '+' || toks[i] === '-') { const o = toks[i++], r = mul(), a = l; l = o === '+' ? env => a(env) + r(env) : env => a(env) - r(env); } return l; }
    const f = add(); if (i < toks.length) throw new Error(`Cannot evaluate "${src}"`); return f;
  }
  const num = v => v === undefined ? '?' : Number.isInteger(v) ? String(v) : String(+v.toFixed(4));
  const opStr = o => o.k === 'r' ? `read(${o.x})` : o.k === 'w' ? `write(${o.x})` : o.k === 'rl' ? `read_lock(${o.x})` : o.k === 'wl' ? `write_lock(${o.x})` : o.k === 'ul' ? `unlock(${o.x})` : o.k === 'c' ? 'COMMIT' : o.k === 'a' ? 'ROLLBACK' : o.k === 'b' ? 'BEGIN' : `${o.v} = ${o.e}`;
  const short = o => o.k === 'r' || o.k === 'w' ? `${o.k}${o.t}(${o.x})` : o.k === 'c' ? `c${o.t}` : o.k === 'a' ? `a${o.t}` : o.k === 'rl' || o.k === 'wl' || o.k === 'ul' ? `${o.k}${o.t}(${o.x})` : '';

  /* ---------- conflict analysis ---------- */
  function analyze(ops) {
    const txns = [...new Set(ops.map(o => o.t))].sort((a, b) => a - b);
    const data = ops.map((o, i) => ({ ...o, i })).filter(o => o.k === 'r' || o.k === 'w');
    const conflicts = [], edges = {};
    for (let p = 0; p < data.length; p++) for (let q = p + 1; q < data.length; q++) {
      const a = data[p], b = data[q];
      if (a.t !== b.t && a.x === b.x && (a.k === 'w' || b.k === 'w')) {
        conflicts.push({ i: a.i, j: b.i, a: a.t, b: b.t, x: a.x, kind: a.k + b.k });
        const key = a.t + '>' + b.t; if (!edges[key]) edges[key] = { a: a.t, b: b.t, items: [], first: b.i }; if (!edges[key].items.includes(a.x)) edges[key].items.push(a.x);
      }
    }
    const adj = {}; txns.forEach(t => adj[t] = []); Object.values(edges).forEach(e => adj[e.a].push(e.b));
    let cycle = null; const color = {};
    function dfs(u, stack) { color[u] = 1; stack.push(u); for (const v of adj[u]) { if (cycle) return; if (color[v] === 1) { cycle = stack.slice(stack.indexOf(v)).concat(v); return; } if (!color[v]) dfs(v, stack); } stack.pop(); color[u] = 2; }
    txns.forEach(t => { if (!color[t] && !cycle) dfs(t, []); });
    const orders = [];
    if (!cycle) (function rec(done, rest) { if (!rest.length) { orders.push(done); return; } rest.forEach(t => { if (Object.values(edges).some(e => e.b === t && !done.includes(e.a))) return; rec(done.concat(t), rest.filter(x => x !== t)); }); })([], txns);
    let serial = true; { const seenEnd = new Set(); let last = null; ops.forEach(o => { if (o.t !== last) { if (seenEnd.has(o.t)) serial = false; if (last !== null) seenEnd.add(last); last = o.t; } }); }
    return { ops, txns, conflicts, edges, cycle, orders, serial, problems: problems(ops) };
  }
  function problems(ops) {
    const out = []; const D = ops.map((o, i) => ({ ...o, i }));
    const after = (i, t, k) => D.find(o => o.i > i && o.t === t && o.k === k);
    D.forEach(w => {
      if (w.k !== 'w') return;
      D.filter(r => r.k === 'r' && r.x === w.x && r.t !== w.t && r.i > w.i).forEach(r => {
        const between = D.some(o => o.i > w.i && o.i < r.i && ((o.t === w.t && (o.k === 'c' || o.k === 'a')) || (o.k === 'w' && o.x === w.x)));
        if (between) return;
        const ab = after(w.i, w.t, 'a'), cm = after(r.i, w.t, 'c');
        if (!ab && !cm) return; // no transaction boundary for the writer: cannot call it dirty
        const key = `dirty${w.t}${r.t}${w.x}`; if (out.some(p => p.key === key)) return;
        out.push({ key, type: 'Dirty read', text: `T${r.t} reads ${w.x} (step ${r.i + 1}) after T${w.t} wrote it (step ${w.i + 1}) but before T${w.t} committed${ab ? `, and T${w.t} later ROLLS BACK (step ${ab.i + 1}), so T${r.t} used a value that never officially existed (temporary update problem)` : ''}.` });
      });
    });
    D.forEach(r1 => {
      if (r1.k !== 'r') return;
      const w = D.find(o => o.k === 'w' && o.x === r1.x && o.t !== r1.t && o.i > r1.i); if (!w) return;
      const r2 = D.find(o => o.k === 'r' && o.x === r1.x && o.t === r1.t && o.i > w.i);
      const own = D.some(o => o.k === 'w' && o.t === r1.t && o.x === r1.x && o.i > r1.i && r2 && o.i < r2.i);
      if (r2 && !own) { const key = `unrep${r1.t}${r1.x}`; if (!out.some(p => p.key === key)) out.push({ key, type: 'Unrepeatable read', text: `T${r1.t} reads ${r1.x} twice (steps ${r1.i + 1} and ${r2.i + 1}) and T${w.t} writes ${r1.x} in between (step ${w.i + 1}), so the two reads can return different values.` }); }
      const wa = D.find(o => o.k === 'w' && o.x === r1.x && o.t === r1.t && o.i > w.i);
      if (wa) {
        const reread = D.some(o => o.k === 'r' && o.t === r1.t && o.x === r1.x && o.i > w.i && o.i < wa.i);
        const lastRead = D.filter(o => o.k === 'r' && o.t === r1.t && o.x === r1.x && o.i < w.i).pop();
        if (!reread && lastRead === r1 && !after(w.i, w.t, 'a')) { const key = `lost${w.t}${r1.x}`; if (!out.some(p => p.key === key)) out.push({ key, type: 'Lost update', text: `T${r1.t} read ${r1.x} at step ${r1.i + 1}, T${w.t} then wrote ${r1.x} at step ${w.i + 1}, and T${r1.t} overwrote it at step ${wa.i + 1} using its old value. T${w.t}'s update is lost (write-write conflict).` }); }
      }
    });
    return out;
  }

  /* ---------- value simulation ---------- */
  function simulate(ops, init) {
    const db = {}, consts = {}; Object.keys(init).forEach(k => { db[k] = init[k]; consts[k] = init[k]; });
    const loc = {}, before = {}, steps = [];
    ops.forEach(o => {
      loc[o.t] = loc[o.t] || {}; let note = '';
      if (o.k === 'r') { loc[o.t][o.x] = db[o.x]; note = `T${o.t} reads ${o.x} = ${num(db[o.x])} into its local workspace`; }
      else if (o.k === 'w') { before[o.t] = before[o.t] || {}; if (!(o.x in before[o.t])) before[o.t][o.x] = db[o.x]; if (!(o.x in loc[o.t])) note = `⚠ T${o.t} writes ${o.x} without having computed it; value unchanged`; else { db[o.x] = loc[o.t][o.x]; note = `T${o.t} writes its local ${o.x} = ${num(db[o.x])} to the database`; } }
      else if (o.k === '=') {
        const env = n => { if (n in loc[o.t]) return loc[o.t][n]; if (n in consts && !(n in db && n === o.v)) return consts[n]; if (n in consts) return consts[n]; throw new Error(`T${o.t} uses ${n} before reading it (add read(${n}) or give ${n} an initial value).`); };
        let val; try { val = compile(o.e)(env); } catch (e) { val = undefined; note = '⚠ ' + e.message; }
        if (val !== undefined) { loc[o.t][o.v] = val; note = `T${o.t} computes ${o.v} = ${o.e} = ${num(val)} locally (no database access)`; }
      }
      else if (o.k === 'a') { const b = before[o.t] || {}; Object.keys(b).forEach(x => db[x] = b[x]); note = Object.keys(b).length ? `T${o.t} rolls back: ${Object.keys(b).map(x => `${x} restored to ${num(b[x])}`).join(', ')}` : `T${o.t} rolls back (it wrote nothing)`; before[o.t] = {}; }
      else if (o.k === 'c') { note = `T${o.t} commits: its writes become permanent`; before[o.t] = {}; }
      else if (o.k === 'b') note = `T${o.t} begins`;
      else note = `${opStr(o)} (lock operation: see the locking lab)`;
      steps.push({ db: { ...db }, loc: JSON.parse(JSON.stringify(loc)), note });
    });
    return { steps, db };
  }
  function serialResults(ops, init, txns) {
    const res = [];
    (function rec(done, rest) { if (!rest.length) { const seq = done.flatMap(t => ops.filter(o => o.t === t)); let db; try { db = simulate(seq, init).db; } catch (e) { db = null; } res.push({ order: done, db }); return; } rest.forEach(t => rec(done.concat(t), rest.filter(x => x !== t))); })([], txns);
    return res;
  }

  /* ---------- precedence graph SVG ---------- */
  function graphSVG(txns, edges, cycle, upto) {
    const W = 320, H = 230, n = txns.length, cx = W / 2, cy = H / 2 - 4, R = n <= 2 ? 110 : 80;
    const pos = {}; txns.forEach((t, i) => { const ang = n === 1 ? 0 : (n === 2 ? Math.PI * i : -Math.PI / 2 + 2 * Math.PI * i / n); pos[t] = n === 1 ? [cx, cy] : n === 2 ? [cx - R + 2 * R * i, cy] : [cx + R * Math.cos(ang), cy + R * Math.sin(ang)]; });
    const cyc = new Set(); if (cycle) for (let i = 0; i < cycle.length - 1; i++) cyc.add(cycle[i] + '>' + cycle[i + 1]);
    let s = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Precedence graph"><defs><marker id="pg-a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0L10,5L0,10z" fill="var(--g2)"/></marker><marker id="pg-c" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0L10,5L0,10z" fill="var(--coral)"/></marker></defs>`;
    Object.values(edges).forEach(e => {
      if (upto !== undefined && e.first > upto) return;
      const [x1, y1] = pos[e.a], [x2, y2] = pos[e.b]; const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
      const both = edges[e.b + '>' + e.a] && (upto === undefined || edges[e.b + '>' + e.a].first <= upto); const off = both ? 9 : 0, px = -uy * off, py = ux * off;
      const sx = x1 + ux * 24 + px, sy = y1 + uy * 24 + py, ex = x2 - ux * 26 + px, ey = y2 - uy * 26 + py;
      const c = cyc.has(e.a + '>' + e.b);
      s += `<line x1="${sx}" y1="${sy}" x2="${ex}" y2="${ey}" stroke="${c ? 'var(--coral)' : 'var(--g2)'}" stroke-width="${c ? 3 : 2.2}" marker-end="url(#${c ? 'pg-c' : 'pg-a'})"/>`;
      s += `<text x="${(sx + ex) / 2 + px * 1.6 - uy * 8}" y="${(sy + ey) / 2 + py * 1.6 + ux * 8 + 4}" font-size="12.5" text-anchor="middle" fill="${c ? 'var(--coralink)' : 'var(--mute)'}" font-weight="700">${esc(e.items.join(','))}</text>`;
    });
    txns.forEach(t => { const [x, y] = pos[t]; s += `<circle cx="${x}" cy="${y}" r="22" fill="var(--g)" stroke="var(--lime)" stroke-width="2"/><text x="${x}" y="${y + 5}" text-anchor="middle" fill="#fff" font-weight="700" font-size="15">T${t}</text>`; });
    return s + '</svg>';
  }

  /* ---------- schedule lab ---------- */
  const PRESETS = [
    { t: 'Worksheet 11 A: no conflicting operations', init: '', s: 'T1: read(A)\nT1: write(A)\nT2: read(B)\nT2: write(B)\nT1: read(C)\nT1: write(C)' },
    { t: 'Worksheet 11 B: lost update (textbook values X=80, N=5, M=4)', init: 'X=80, Y=50, N=5, M=4', s: 'T1: read(X)\nT1: X = X - N\nT2: read(X)\nT2: X = X + M\nT1: write(X)\nT1: read(Y)\nT2: write(X)\nT1: Y = Y + N\nT1: write(Y)' },
    { t: 'Worksheet 11 C: serializable interleaving', init: 'X=80, Y=50, N=5, M=4', s: 'T1: read(X)\nT1: X = X - N\nT1: write(X)\nT2: read(X)\nT2: X = X + M\nT2: write(X)\nT1: read(Y)\nT1: Y = Y + N\nT1: write(Y)' },
    { t: 'Worksheet 11 D = W11 slide 28 (three transactions)', init: '', s: 'T1: read(X)\nT3: read(Z)\nT3: write(Z)\nT2: read(Y)\nT1: read(Y)\nT2: write(Y)\nT3: write(X)\nT2: write(Z)\nT1: write(X)' },
    { t: 'Worksheet 11 E (three transactions)', init: '', s: 'T1: read(A)\nT2: read(B)\nT3: read(B)\nT1: write(A)\nT2: read(C)\nT2: read(B)\nT2: write(B)\nT1: write(C)' },
    { t: 'W11 slide 30: serializable or not?', init: '', s: 'T1: read(X)\nT2: read(Y)\nT3: read(Y)\nT2: write(Y)\nT1: write(X)\nT3: write(X)\nT2: read(X)\nT2: write(X)' },
    { t: 'Quiz 10 Q3: equivalent serial schedules', init: '', s: 'T1: read(X)\nT1: write(X)\nT2: read(X)\nT2: write(X)\nT3: read(Y)\nT3: write(Y)\nT2: read(Y)\nT2: write(Y)' },
    { t: 'Worksheet 10 Q2c: transfer + interest (A=1000, B=2000)', init: 'A=1000, B=2000', s: 'T1: read(A)\nT1: A = A - 50\nT1: write(A)\nT2: read(A)\nT2: Temp = A * 0.1\nT2: A = A - Temp\nT2: write(A)\nT1: read(B)\nT1: B = B + 50\nT1: write(B)\nT2: read(B)\nT2: B = B + Temp\nT2: write(B)' },
    { t: 'Worksheet 10 Q2d: the sum is no longer 3000', init: 'A=1000, B=2000', s: 'T1: read(A)\nT1: A = A - 50\nT2: read(A)\nT2: Temp = A * 0.1\nT2: A = A - Temp\nT2: write(A)\nT2: read(B)\nT1: write(A)\nT1: read(B)\nT1: B = B + 50\nT1: write(B)\nT2: B = B + Temp\nT2: write(B)' },
    { t: 'W10 slide 41 / Worksheet 10 Q3: dirty read with rollback (X=100)', init: 'X=100', s: 'T2: begin\nT2: read(X)\nT2: X = X + 120\nT1: begin\nT2: write(X)\nT1: read(X)\nT1: X = X - 50\nT2: rollback\nT1: write(X)\nT1: commit' },
    { t: 'W10 slide 40: dirty read, T1 fails after T2 commits (A=5)', init: 'A=5', s: 'T1: read(A)\nT1: A = 10\nT1: write(A)\nT2: read(A)\nT2: commit\nT1: rollback' },
    { t: 'W10 slide 44: unrepeatable read (A=5)', init: 'A=5', s: 'T1: read(A)\nT1: A = 10\nT2: read(A)\nT1: write(A)\nT2: read(A)' },
    { t: 'W10 slide 49: lost update (A=5)', init: 'A=5', s: 'T1: read(A)\nT1: A = A - 2\nT2: read(A)\nT2: A = A + 10\nT1: write(A)\nT2: write(A)' },
    { t: 'W11 slide 48: lost update recap (X=100)', init: 'X=100', s: 'T2: read(X)\nT1: read(X)\nT2: X = X + 120\nT1: X = X - 50\nT2: write(X)\nT1: write(X)' },
    { t: 'Compact notation: r1(X) r2(X) w1(X) w2(X) c1 c2', init: '', s: 'r1(X) r2(X) w1(X) w2(X) c1 c2' }
  ];
  function labHTML(id, pi) {
    const p = PRESETS[pi || 0];
    return `<div class="lab" id="${id}" data-txlab><div class="lh"><span class="tag">Live lab</span><b>Schedule analyzer: conflicts, precedence graph, values</b></div>
      <div class="row"><label for="${id}-pre">Example</label><select id="${id}-pre">${PRESETS.map((x, i) => `<option value="${i}" ${i === (pi || 0) ? 'selected' : ''}>${esc(x.t)}</option>`).join('')}</select></div>
      <div class="grid2"><div><label class="refs" for="${id}-s">Schedule, in time order: <code>T1: read(X)</code>, <code>T2: X = X + 10</code>, <code>T1: commit</code> … (or compact <code>r1(X) w2(X)</code>)</label><textarea id="${id}-s" rows="9" spellcheck="false">${esc(p.s)}</textarea></div>
      <div><label class="refs" for="${id}-i">Initial values (optional, enables value tracking)</label><input type="text" id="${id}-i" style="width:100%" value="${esc(p.init)}" placeholder="X=100, Y=50, N=5" spellcheck="false">
      <div class="row" style="margin-top:10px"><button class="btn pri" data-go>Analyze ▶</button></div>
      <p class="refs">Two operations conflict when they belong to <b>different</b> transactions, touch the <b>same</b> item, and <b>at least one is a write</b> (W11 slide 15). Each conflict adds an edge from the earlier transaction to the later one.</p></div></div>
      <div class="out" aria-live="polite"></div></div>`;
  }
  function labMount(root) {
    $$('[data-txlab]', root).forEach(el => {
      if (el.dataset.mounted) return; el.dataset.mounted = 1;
      const id = el.id, g = s => $('#' + CSS.escape(id + s), el), out = $('.out', el);
      let A = null, sim = null, k = -1, init = {}, items = [];
      function tableHTML() {
        const tx = A.txns, hasV = !!sim;
        return `<div class="scroll"><table class="sch"><thead><tr><th>time</th>${tx.map(t => `<th>T${t}</th>`).join('')}${hasV ? `<th>database after step</th>` : ''}</tr></thead><tbody>${A.ops.map((o, i) => `<tr class="${i === k ? 'cur' : i < k ? 'done' : ''}" data-i="${i}"><td>t${i + 1}</td>${tx.map(t => `<td>${t === o.t ? esc(opStr(o)) : ''}</td>`).join('')}${hasV ? `<td>${i <= k ? esc(items.map(x => `${x}=${num(sim.steps[i].db[x])}`).join('  ')) : ''}</td>` : ''}</tr>`).join('')}</tbody></table></div>`;
      }
      function stepText() {
        if (k < 0) return `<p class="refs">${A.ops.length} operations. Press <b>Next</b> to execute them one at a time and watch the precedence graph grow, or <b>Show result</b>.</p>`;
        const o = A.ops[k]; let h = `<p><b>t${k + 1}: T${o.t} ${esc(opStr(o))}</b>${sim ? ` — ${esc(sim.steps[k].note)}` : ''}</p>`;
        const cs = A.conflicts.filter(c => c.j === k);
        if (cs.length) h += `<ul class="tight">${cs.map(c => `<li>Conflicts with <code>${esc(short(A.ops[c.i]))}</code> at t${c.i + 1} (${c.kind === 'rw' ? 'read → write' : c.kind === 'wr' ? 'write → read' : 'write → write'} on ${esc(c.x)}) ⇒ edge <b>T${c.a} → T${c.b}</b></li>`).join('')}</ul>`;
        else if (o.k === 'r' || o.k === 'w') h += '<p class="refs">No conflict with any earlier operation of another transaction.</p>';
        if (sim) { const L = sim.steps[k].loc; h += `<p class="refs">Local workspaces: ${A.txns.map(t => `T${t} {${Object.keys(L[t] || {}).map(v => `${v}=${num(L[t][v])}`).join(', ')}}`).join(' · ')}</p>`; }
        return h;
      }
      function verdictHTML() {
        let h = `<h4>Conflicting pairs (${A.conflicts.length})</h4>${A.conflicts.length ? `<div class="scroll"><table class="sch"><thead><tr><th>earlier</th><th>later</th><th>type</th><th>edge</th></tr></thead><tbody>${A.conflicts.map(c => `<tr><td>${esc(short(A.ops[c.i]))} @t${c.i + 1}</td><td>${esc(short(A.ops[c.j]))} @t${c.j + 1}</td><td>${c.kind === 'rw' ? 'read-write' : c.kind === 'wr' ? 'write-read' : 'write-write'}</td><td>T${c.a} → T${c.b}</td></tr>`).join('')}</tbody></table></div>` : '<p>None, so the graph has no edges.</p>'}`;
        h += A.cycle ? `<div class="badbox"><b>Not conflict-serializable.</b> The precedence graph has a cycle ${A.cycle.map(t => 'T' + t).join(' → ')}: each transaction in it must come before the other in any equivalent serial schedule, which is impossible.</div>`
          : `<div class="okbox"><b>Conflict-serializable</b>${A.serial ? ' (it is already a serial schedule)' : ''}. No cycle, so every topological order of the graph is an equivalent serial schedule: <b>${A.orders.map(o => o.map(t => 'T' + t).join(' → ')).join('</b> or <b>')}</b>.</div>`;
        if (A.problems.length) h += `<h4>Concurrency problems spotted</h4><ul class="tight">${A.problems.map(p => `<li><span class="tag hot">${p.type}</span> ${esc(p.text)}</li>`).join('')}</ul>`;
        if (sim) {
          const fin = sim.db, items = [...new Set(A.ops.filter(o => o.x).map(o => o.x))];
          const ser = serialResults(A.ops, init, A.txns);
          const same = s => s.db && items.every(x => Math.abs((s.db[x] || 0) - (fin[x] || 0)) < 1e-9);
          h += `<h4>Values</h4><div class="scroll"><table class="sch"><thead><tr><th>Execution</th>${items.map(x => `<th>${esc(x)}</th>`).join('')}${items.length > 1 ? '<th>sum</th>' : ''}</tr></thead><tbody>
            <tr class="cur"><td><b>This schedule</b></td>${items.map(x => `<td>${num(fin[x])}</td>`).join('')}${items.length > 1 ? `<td>${num(items.reduce((s, x) => s + (fin[x] || 0), 0))}</td>` : ''}</tr>
            ${ser.map(s => `<tr><td>serial ${s.order.map(t => 'T' + t).join(' → ')}${same(s) ? ' ✓ same' : ''}</td>${items.map(x => `<td>${s.db ? num(s.db[x]) : '?'}</td>`).join('')}${items.length > 1 ? `<td>${s.db ? num(items.reduce((a, x) => a + (s.db[x] || 0), 0)) : '?'}</td>` : ''}</tr>`).join('')}</tbody></table></div>
            ${ser.some(same) ? '<p class="okt">The result matches a serial execution.</p>' : '<p class="badt">The result matches no serial execution: the interleaving produced an incorrect database state.</p>'}
            ${A.ops.some(o => o.k === 'a') ? '<p class="refs">Serial rows run each transaction\'s operations as written, including its ROLLBACK.</p>' : ''}`;
        }
        return h;
      }
      function draw(showAll) {
        const upto = showAll ? A.ops.length : k;
        out.innerHTML = `<div class="grid2" style="margin-top:12px"><div>${tableHTML()}</div><div><div class="svgbox">${graphSVG(A.txns, A.edges, upto >= A.ops.length - 1 ? A.cycle : null, upto)}</div></div></div>
          <div class="stepper" style="margin-top:12px"><div class="sbody">${showAll ? verdictHTML() : stepText()}</div><div class="sctl"><button class="btn sm" data-a="prev" ${k < 0 && !showAll ? 'disabled' : ''}>◀ Previous</button><button class="btn sm pri" data-a="next" ${k >= A.ops.length - 1 && !showAll ? 'disabled' : ''}>Next ▶</button><span class="refs" style="flex:1">${k + 1}/${A.ops.length}</span><button class="btn sm" data-a="reset">Reset</button><button class="btn sm" data-a="all">${showAll ? 'Hide result' : 'Show result'}</button></div></div>`;
        shown = showAll;
      }
      let shown = false;
      out.addEventListener('click', e => {
        const b = e.target.closest('[data-a]'); if (!b || !A) return; const a = b.dataset.a;
        if (a === 'next') { k = Math.min(A.ops.length - 1, k + 1); draw(false); }
        if (a === 'prev') { k = Math.max(-1, k - 1); draw(false); }
        if (a === 'reset') { k = -1; draw(false); }
        if (a === 'all') { if (shown) draw(false); else { k = A.ops.length - 1; draw(true); } }
      });
      function go(result) {
        try {
          const ops = parse(g('-s').value); init = parseInit(g('-i').value);
          A = analyze(ops); sim = (Object.keys(init).length || ops.some(o => o.k === '=')) ? simulate(ops, init) : null;
          items = [...new Set(A.ops.filter(o => o.x && (o.k === 'r' || o.k === 'w')).map(o => o.x))];
          if (result) { k = A.ops.length - 1; draw(true); } else { k = -1; draw(false); }
        } catch (e) { out.innerHTML = `<p class="err">⚠ ${esc(e.message)}</p>`; A = null; }
      }
      g('-pre').addEventListener('change', () => { const p = PRESETS[+g('-pre').value]; g('-s').value = p.s; g('-i').value = p.init; go(false); });
      $('[data-go]', el).addEventListener('click', () => go(true));
      g('-s').addEventListener('keydown', e => { if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') { e.preventDefault(); go(true); } });
      go(false);
    });
  }

  /* ---------- lock manager (2PL) ---------- */
  function lockSim(ops, init, opts) {
    opts = opts || {};
    const explicit = ops.some(o => o.k === 'rl' || o.k === 'wl' || o.k === 'ul');
    const locks = {}; // x -> {mode:'S'|'X', holders:Set}
    const db = { ...init }, consts = { ...init }, loc = {}, before = {}, rows = [], executed = [];
    const blocked = {}; // t -> {pending:[ops], waitsFor:[t], since}
    const aborted = new Set(), committed = new Set(); const lastIdx = {}; ops.forEach((o, i) => lastIdx[o.t] = i);
    const growing = {}; const violations = {};
    const lockStr = () => Object.keys(locks).filter(x => locks[x].holders.size).map(x => `${x}: ${locks[x].mode}(${[...locks[x].holders].map(t => 'T' + t).join(',')})`).join(' · ') || '—';
    const holds = (t, x, mode) => locks[x] && locks[x].holders.has(t) && (mode === 'S' || locks[x].mode === 'X');
    function canGrant(t, x, mode) { const L = locks[x]; if (!L || !L.holders.size) return true; const others = [...L.holders].filter(h => h !== t); if (!others.length) return true; if (mode === 'S' && L.mode === 'S') return true; return false; }
    function holders(t, x) { const L = locks[x]; return L ? [...L.holders].filter(h => h !== t) : []; }
    function grant(t, x, mode) { const L = locks[x] || (locks[x] = { mode, holders: new Set() }); const up = L.holders.has(t) && L.mode === 'S' && mode === 'X'; L.holders.add(t); if (mode === 'X') L.mode = 'X'; else if (L.holders.size === 1 && !up) L.mode = L.mode === 'X' && L.holders.has(t) ? L.mode : 'S'; if (growing[t] === false) (violations[t] = violations[t] || []).push(`${mode === 'X' ? 'write' : 'read'}_lock(${x}) after an unlock`); return up; }
    function releaseAll(t) { Object.keys(locks).forEach(x => { locks[x].holders.delete(t); if (!locks[x].holders.size) delete locks[x]; }); }
    function exec(o, note) {
      loc[o.t] = loc[o.t] || {}; let n = note || '';
      if (o.k === 'r') { loc[o.t][o.x] = db[o.x]; n = n || `reads ${o.x}${db[o.x] === undefined ? '' : ' = ' + num(db[o.x])}`; if (explicit && !holds(o.t, o.x, 'S')) n += ` ⚠ without holding a lock on ${o.x}`; }
      else if (o.k === 'w') { before[o.t] = before[o.t] || {}; if (!(o.x in before[o.t])) before[o.t][o.x] = db[o.x]; if (o.x in loc[o.t]) db[o.x] = loc[o.t][o.x]; n = n || `writes ${o.x}${db[o.x] === undefined ? '' : ' = ' + num(db[o.x])}`; if (explicit && !holds(o.t, o.x, 'X')) n += ` ⚠ without a write lock on ${o.x}`; }
      else if (o.k === '=') { const env = v => v in loc[o.t] ? loc[o.t][v] : v in consts ? consts[v] : (() => { throw new Error(`T${o.t} uses ${v} before reading it`); })(); try { loc[o.t][o.v] = compile(o.e)(env); n = `${o.v} = ${o.e} = ${num(loc[o.t][o.v])} (local)`; } catch (e) { n = '⚠ ' + e.message; } }
      else if (o.k === 'c') { committed.add(o.t); n = n || 'commits'; }
      else if (o.k === 'a') { const b = before[o.t] || {}; Object.keys(b).forEach(x => db[x] = b[x]); n = n || `rolls back${Object.keys(b).length ? ': ' + Object.keys(b).map(x => `${x} restored to ${num(b[x])}`).join(', ') : ''}`; aborted.add(o.t); }
      else if (o.k === 'b') n = 'begins';
      executed.push(o); return n;
    }
    function row(o, action, cls) { rows.push({ t: o ? o.t : '', op: o ? opStr(o) : '', action, locks: lockStr(), db: { ...db }, cls: cls || '' }); }
    function waitCycle(start) {
      const seen = new Set(); const path = [];
      function dfs(t) { if (path.includes(t)) return path.slice(path.indexOf(t)).concat(t); if (seen.has(t)) return null; seen.add(t); path.push(t); for (const u of (blocked[t] ? blocked[t].waitsFor : [])) { const c = dfs(u); if (c) return c; } path.pop(); return null; }
      return dfs(start);
    }
    function tryOp(o) {
      // returns true if executed, false if must wait
      if (aborted.has(o.t) && !(explicit && o.k === 'ul')) { row(o, `skipped: T${o.t} was aborted`, 'done'); return true; }
      if (explicit) {
        if (o.k === 'rl' || o.k === 'wl') {
          const mode = o.k === 'rl' ? 'S' : 'X';
          if (holds(o.t, o.x, mode)) { row(o, `already holds ${mode === 'X' ? 'a write' : 'a read'} lock on ${o.x}`); return true; }
          if (!canGrant(o.t, o.x, mode)) return wait(o, holders(o.t, o.x), `${o.x} is locked ${locks[o.x].mode === 'X' ? 'exclusively' : 'shared'} by ${holders(o.t, o.x).map(t => 'T' + t).join(', ')}`);
          if (growing[o.t] === undefined) growing[o.t] = true; const up = grant(o.t, o.x, mode); row(o, up ? `lock upgraded to write lock on ${o.x}` : `granted ${mode === 'X' ? 'write (exclusive)' : 'read (shared)'} lock on ${o.x}`, 'new'); executed.push(o); return true;
        }
        if (o.k === 'ul') {
          const held = locks[o.x] && locks[o.x].holders.has(o.t);
          if (held) { locks[o.x].holders.delete(o.t); if (!locks[o.x].holders.size) delete locks[o.x]; }
          const first = growing[o.t] !== false; growing[o.t] = false;
          row(o, held ? `releases its lock on ${o.x}${first ? ' (first unlock: shrinking phase begins)' : ''}` : `holds no lock on ${o.x} (already released)`); executed.push(o); wake(); return true;
        }
        const n = exec(o);
        if (o.k === 'c' || o.k === 'a') {
          const later = ops.slice(ops.indexOf(o) + 1).some(p => p.t === o.t && p.k === 'ul');
          const had = Object.keys(locks).some(x => locks[x].holders.has(o.t));
          if (later || !had) row(o, n + (had ? ' (it still holds its locks until it unlocks them)' : ''), o.k === 'a' ? 'bad' : 'hi');
          else { releaseAll(o.t); row(o, n + ' and releases its remaining locks', o.k === 'a' ? 'bad' : 'hi'); wake(); }
        } else row(o, n);
        return true;
      }
      // automatic strict 2PL
      if (o.k === 'r' || o.k === 'w') {
        const mode = o.k === 'r' ? 'S' : 'X';
        if (!holds(o.t, o.x, mode)) {
          if (!canGrant(o.t, o.x, mode)) return wait(o, holders(o.t, o.x), `needs a ${mode === 'X' ? 'write' : 'read'} lock on ${o.x}, held ${locks[o.x].mode === 'X' ? 'exclusively' : 'shared'} by ${holders(o.t, o.x).map(t => 'T' + t).join(', ')}`);
          const up = grant(o.t, o.x, mode); const n = exec(o); row(o, `${up ? 'upgrades to write lock' : 'gets ' + (mode === 'X' ? 'write' : 'read') + ' lock'} on ${o.x}, ${n}`, 'new');
        } else row(o, exec(o));
        maybeAutoCommit(o); return true;
      }
      if (o.k === 'c' || o.k === 'a') { const n = exec(o); releaseAll(o.t); row(o, `${n}; releases all its locks`, o.k === 'a' ? 'bad' : 'hi'); wake(); return true; }
      row(o, exec(o)); maybeAutoCommit(o); return true;
    }
    function maybeAutoCommit(o) {
      if (opts.autoCommit === false) return;
      const idx = ops.indexOf(o);
      if (idx === lastIdx[o.t] && !committed.has(o.t) && !aborted.has(o.t) && !ops.some(p => p.t === o.t && (p.k === 'c' || p.k === 'a'))) { const c = { t: o.t, k: 'c' }; exec(c); releaseAll(o.t); row(c, 'COMMIT (implicit, after its last operation); releases all its locks', 'hi'); wake(); }
    }
    let tick = 0;
    function wait(o, on, why) {
      blocked[o.t] = blocked[o.t] || { pending: [], waitsFor: on, since: tick++ }; blocked[o.t].waitsFor = on;
      if (!blocked[o.t].pending.includes(o)) blocked[o.t].pending.unshift(o);
      row(o, `WAIT: ${why}`, 'bad');
      const cyc = waitCycle(o.t);
      if (cyc) {
        const victim = Math.max(...cyc.slice(0, -1));
        row(null, `DEADLOCK: wait-for cycle ${cyc.map(t => 'T' + t).join(' → ')}. Abort the youngest, T${victim} (it would be restarted later).`, 'bad');
        const v = { t: victim, k: 'a' }; const b = before[victim] || {}; Object.keys(b).forEach(x => db[x] = b[x]); aborted.add(victim); delete blocked[victim]; releaseAll(victim);
        executed.push(v); row(v, `T${victim} aborted${Object.keys(b).length ? ': ' + Object.keys(b).map(x => `${x} restored to ${num(b[x])}`).join(', ') : ''}; its locks are released`, 'bad');
        wake();
      }
      return false;
    }
    function wake() {
      let progress = true;
      while (progress) {
        progress = false;
        const waiting = Object.keys(blocked).map(Number).sort((a, b) => blocked[a].since - blocked[b].since);
        for (const t of waiting) {
          const B = blocked[t]; if (!B) continue; const o = B.pending[0];
          let ok;
          if (explicit && (o.k === 'rl' || o.k === 'wl')) ok = canGrant(t, o.x, o.k === 'rl' ? 'S' : 'X');
          else if (!explicit && (o.k === 'r' || o.k === 'w')) ok = holds(t, o.x, o.k === 'r' ? 'S' : 'X') || canGrant(t, o.x, o.k === 'r' ? 'S' : 'X');
          else ok = true;
          if (!ok) continue;
          delete blocked[t]; const rest = B.pending.slice();
          row(null, `T${t} can continue: the lock it waited for is free`, 'hi');
          for (let i = 0; i < rest.length; i++) { const r = tryOp(rest[i]); if (!r) { blocked[t].pending = rest.slice(i); break; } }
          progress = true; break;
        }
      }
    }
    ops.forEach(o => { if (blocked[o.t]) { blocked[o.t].pending.push(o); row(o, `queued: T${o.t} is still waiting`, 'done'); return; } tryOp(o); });
    const stuck = Object.keys(blocked);
    if (stuck.length) row(null, `End of schedule: ${stuck.map(t => 'T' + t).join(', ')} still waiting (the transaction holding the lock never releases it).`, 'bad');
    // 2PL compliance per transaction
    const twoPL = {};
    if (explicit) [...new Set(ops.map(o => o.t))].forEach(t => { let un = false, bad = null; ops.filter(o => o.t === t).forEach(o => { if (o.k === 'ul') un = true; if ((o.k === 'rl' || o.k === 'wl') && un && !bad) bad = opStr(o); }); twoPL[t] = bad; });
    return { rows, executed, db, explicit, twoPL, stuck };
  }
  const LPRESETS = [
    { t: 'Quiz 10 Section A: write locks, X = 100', init: 'X=100', s: 'T1: write_lock(X)\nT1: read(X)\nT2: write_lock(X)\nT1: X = X + 20\nT1: write(X)\nT1: commit\nT1: unlock(X)\nT2: read(X)\nT2: X = X - 10\nT2: write(X)\nT2: commit\nT2: unlock(X)' },
    { t: 'W11 slide 49: lost update prevented by locks', init: 'X=100', s: 'T2: begin\nT1: begin\nT2: write_lock(X)\nT1: write_lock(X)\nT2: read(X)\nT2: X = X + 120\nT2: write(X)\nT2: unlock(X)\nT1: read(X)\nT1: X = X - 50\nT1: write(X)\nT1: unlock(X)' },
    { t: 'W11 slide 51: dirty read prevented by locks', init: 'X=100', s: 'T2: begin\nT2: write_lock(X)\nT2: read(X)\nT2: X = X + 120\nT1: begin\nT2: write(X)\nT1: write_lock(X)\nT2: rollback\nT2: unlock(X)\nT1: read(X)\nT1: X = X - 50\nT1: write(X)\nT1: unlock(X)' },
    { t: 'Figure 21.3(c) / Quiz 10 Q1: NOT two-phase (X=20, Y=30)', init: 'X=20, Y=30', s: 'T1: read_lock(Y)\nT1: read(Y)\nT1: unlock(Y)\nT2: read_lock(X)\nT2: read(X)\nT2: unlock(X)\nT2: write_lock(Y)\nT2: read(Y)\nT2: Y = X + Y\nT2: write(Y)\nT2: unlock(Y)\nT1: write_lock(X)\nT1: read(X)\nT1: X = X + Y\nT1: write(X)\nT1: unlock(X)' },
    { t: "Figure 21.4: T1', T2' follow 2PL (same request order)", init: 'X=20, Y=30', s: 'T1: read_lock(Y)\nT1: read(Y)\nT1: write_lock(X)\nT1: unlock(Y)\nT2: read_lock(X)\nT2: read(X)\nT2: write_lock(Y)\nT2: unlock(X)\nT2: read(Y)\nT2: Y = X + Y\nT2: write(Y)\nT2: unlock(Y)\nT1: read(X)\nT1: X = X + Y\nT1: write(X)\nT1: unlock(X)' },
    { t: 'Figure 21.5 / W11 slide 52: deadlock', init: 'X=20, Y=30', s: 'T1: read_lock(Y)\nT1: read(Y)\nT2: read_lock(X)\nT2: read(X)\nT1: write_lock(X)\nT2: write_lock(Y)' },
    { t: 'Automatic strict 2PL on the lost-update schedule (deadlock!)', init: 'X=80, N=5, M=4', s: 'T1: read(X)\nT1: X = X - N\nT2: read(X)\nT2: X = X + M\nT1: write(X)\nT2: write(X)' },
    { t: 'Automatic strict 2PL on the dirty-read schedule', init: 'X=100', s: 'T2: read(X)\nT2: X = X + 120\nT2: write(X)\nT1: read(X)\nT1: X = X - 50\nT2: rollback\nT1: write(X)\nT1: commit' },
    { t: 'Automatic strict 2PL on W11 slide 28 (not serializable)', init: '', s: 'T1: read(X)\nT3: read(Z)\nT3: write(Z)\nT2: read(Y)\nT1: read(Y)\nT2: write(Y)\nT3: write(X)\nT2: write(Z)\nT1: write(X)' }
  ];
  function lockHTML(id, pi) {
    const p = LPRESETS[pi || 0];
    return `<div class="lab" id="${id}" data-locklab><div class="lh"><span class="tag">Live lab</span><b>Lock manager: two-phase locking simulator</b></div>
      <div class="row"><label for="${id}-pre">Example</label><select id="${id}-pre">${LPRESETS.map((x, i) => `<option value="${i}" ${i === (pi || 0) ? 'selected' : ''}>${esc(x.t)}</option>`).join('')}</select></div>
      <div class="grid2"><div><label class="refs" for="${id}-s">Requests in arrival order. With explicit <code>read_lock / write_lock / unlock</code> the simulator obeys them; without them it locks automatically (strict 2PL: S lock to read, X lock to write, all released at COMMIT/ROLLBACK).</label><textarea id="${id}-s" rows="9" spellcheck="false">${esc(p.s)}</textarea></div>
      <div><label class="refs" for="${id}-i">Initial values</label><input type="text" id="${id}-i" style="width:100%" value="${esc(p.init)}" spellcheck="false">
      <div class="row" style="margin-top:10px"><button class="btn pri" data-go>Run ▶</button></div>
      <table class="sch" style="margin-top:6px"><thead><tr><th>requested ↓ / held →</th><th>none</th><th>shared (S)</th><th>exclusive (X)</th></tr></thead><tbody><tr><td>shared (read)</td><td>yes</td><td>yes</td><td class="wait">no</td></tr><tr><td>exclusive (write)</td><td>yes</td><td class="wait">no</td><td class="wait">no</td></tr></tbody></table><p class="refs">Compatibility matrix, W11 slide 40.</p></div></div>
      <div class="out" aria-live="polite"></div></div>`;
  }
  function lockMount(root) {
    $$('[data-locklab]', root).forEach(el => {
      if (el.dataset.mounted) return; el.dataset.mounted = 1;
      const id = el.id, g = s => $('#' + CSS.escape(id + s), el), out = $('.out', el);
      let R = null, k = 0, items = [];
      function draw() {
        const rows = R.rows;
        const tbl = `<div class="scroll"><table class="sch"><thead><tr><th>#</th><th>T</th><th>request</th><th>what happens</th><th>lock table after</th>${items.length ? '<th>database</th>' : ''}</tr></thead><tbody>${rows.map((r, i) => `<tr class="${i === k ? 'cur' : ''}" ${i > k ? 'hidden' : ''}><td>${i + 1}</td><td>${r.t ? 'T' + r.t : ''}</td><td>${esc(r.op)}</td><td class="${r.cls === 'bad' ? 'wait' : ''}" style="white-space:normal;min-width:230px">${esc(r.action)}</td><td>${esc(r.locks)}</td>${items.length ? `<td>${items.map(x => `${x}=${num(r.db[x])}`).join(' ')}</td>` : ''}</tr>`).join('')}</tbody></table></div>`;
        let end = '';
        if (k >= rows.length - 1) {
          const A = analyze(R.executed.filter(o => o.k === 'r' || o.k === 'w' || o.k === 'c' || o.k === 'a'));
          end = `<h4>Outcome</h4>`;
          if (R.explicit) end += `<ul class="tight">${Object.keys(R.twoPL).map(t => R.twoPL[t] ? `<li><span class="badt">T${t} does not obey 2PL</span>: it requests <code>${esc(R.twoPL[t])}</code> after it has already unlocked an item (growing and shrinking phases are mixed).</li>` : `<li><span class="okt">T${t} obeys 2PL</span>: all its lock requests come before its first unlock.</li>`).join('')}</ul>`;
          else end += '<p>Every transaction follows strict two-phase locking, so the executed schedule is guaranteed to be conflict-serializable (W11 slide 46).</p>';
          end += `<p>Executed order: <code>${esc(R.executed.filter(o => o.k !== '=' && o.k !== 'b').map(short).filter(Boolean).join(' '))}</code></p>`;
          end += A.cycle ? `<div class="badbox">The executed schedule is <b>not</b> conflict-serializable (cycle ${A.cycle.map(t => 'T' + t).join(' → ')}).</div>` : `<div class="okbox">The executed schedule is conflict-serializable, equivalent to ${A.orders.map(o => o.map(t => 'T' + t).join(' → ')).join(' or ')}.</div>`;
          if (items.length) end += `<p>Final values: <b>${items.map(x => `${x} = ${num(R.db[x])}`).join(', ')}</b></p>`;
          end = `<div class="grid2"><div>${end}</div><div class="svgbox">${graphSVG(A.txns, A.edges, A.cycle)}</div></div>`;
        }
        out.innerHTML = `${tbl}<div class="sctl" style="display:flex;gap:8px;margin:8px 0;flex-wrap:wrap;align-items:center"><button class="btn sm" data-a="prev" ${k <= 0 ? 'disabled' : ''}>◀ Previous</button><button class="btn sm pri" data-a="next" ${k >= rows.length - 1 ? 'disabled' : ''}>Next ▶</button><span class="refs" style="flex:1">step ${k + 1} of ${rows.length}</span><button class="btn sm" data-a="reset">Reset</button><button class="btn sm" data-a="all">Show all</button></div>${end}`;
      }
      out.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b || !R) return; const a = b.dataset.a; if (a === 'next') k = Math.min(R.rows.length - 1, k + 1); if (a === 'prev') k = Math.max(0, k - 1); if (a === 'reset') k = 0; if (a === 'all') k = R.rows.length - 1; draw(); });
      function go(all) {
        try { const ops = parse(g('-s').value), init = parseInit(g('-i').value); R = lockSim(ops, init); items = [...new Set(ops.filter(o => o.x && (o.k === 'r' || o.k === 'w')).map(o => o.x))].filter(x => x in init); k = all ? R.rows.length - 1 : 0; draw(); }
        catch (e) { out.innerHTML = `<p class="err">⚠ ${esc(e.message)}</p>`; R = null; }
      }
      g('-pre').addEventListener('change', () => { const p = LPRESETS[+g('-pre').value]; g('-s').value = p.s; g('-i').value = p.init; go(false); });
      $('[data-go]', el).addEventListener('click', () => go(true));
      go(false);
    });
  }

  /* ---------- recovery log (W12) ---------- */
  const LOG = [
    { k: 'start', t: 1 }, { k: 'w', t: 1, x: 'X', o: 20, n: 30 }, { k: 'commit', t: 1 }, { k: 'ckpt' },
    { k: 'start', t: 2 }, { k: 'w', t: 2, x: 'Y', o: 50, n: 70 }, { k: 'start', t: 3 }, { k: 'w', t: 3, x: 'X', o: 30, n: 45 },
    { k: 'commit', t: 2 }, { k: 'w', t: 3, x: 'Z', o: 5, n: 9 }, { k: 'start', t: 4 }, { k: 'w', t: 4, x: 'Y', o: 70, n: 75 }, { k: 'commit', t: 3 }
  ];
  const INIT = { X: 20, Y: 50, Z: 5 };
  const logStr = e => e.k === 'start' ? `<START T${e.t}>` : e.k === 'commit' ? `<COMMIT T${e.t}>` : e.k === 'ckpt' ? '<CHECKPOINT>' : `<T${e.t}, ${e.x}, ${e.o}, ${e.n}>`;
  function recHTML(id) {
    return `<div class="lab" id="${id}" data-reclab><div class="lh"><span class="tag">Live lab</span><b>Crash recovery with UNDO / REDO</b></div>
      <p>Log records: <code>&lt;T, item, old value, new value&gt;</code>. Drag the slider to choose where the system crashes, then see what recovery must do. Initial values X = 20, Y = 50, Z = 5.</p>
      <div class="row"><label for="${id}-k">Crash after log record</label><input type="range" id="${id}-k" min="0" max="${LOG.length}" value="10" style="flex:1;min-width:180px"><b data-kv></b></div>
      <div class="grid2"><div data-log></div><div data-res></div></div></div>`;
  }
  function recMount(root) {
    $$('[data-reclab]', root).forEach(el => {
      if (el.dataset.mounted) return; el.dataset.mounted = 1;
      const sl = $('input[type=range]', el);
      function draw() {
        const k = +sl.value, seen = LOG.slice(0, k); $('[data-kv]', el).textContent = k;
        const started = [...new Set(seen.filter(e => e.k === 'start').map(e => e.t))];
        const commitIdx = {}; seen.forEach((e, i) => { if (e.k === 'commit') commitIdx[e.t] = i; });
        const ck = seen.map(e => e.k).lastIndexOf('ckpt');
        const status = t => commitIdx[t] === undefined ? 'undo' : (ck >= 0 && commitIdx[t] < ck ? 'none' : 'redo');
        $('[data-log]', el).innerHTML = `<div class="scroll"><table class="sch"><tbody>${LOG.map((e, i) => `<tr class="${i < k ? (e.k === 'w' ? (status(e.t) === 'undo' ? 'cur' : '') : '') : 'done'}"><td>${i + 1}</td><td>${esc(logStr(e))}</td><td>${i < k && e.k === 'w' ? (status(e.t) === 'redo' ? '<b style="color:var(--ok)">REDO</b>' : status(e.t) === 'undo' ? '<b class="badt">UNDO</b>' : '<span class="refs">on disk at checkpoint</span>') : ''}</td></tr>`).join('')}${k < LOG.length ? `<tr><td colspan="3" class="wait" style="text-align:center"><b>*** CRASH after record ${k} ***</b></td></tr>` : ''}</tbody></table></div>`;
        const fin = { ...INIT }; seen.forEach(e => { if (e.k === 'w' && commitIdx[e.t] !== undefined) fin[e.x] = e.n; });
        const redo = seen.filter(e => e.k === 'w' && status(e.t) === 'redo'), undo = seen.filter(e => e.k === 'w' && status(e.t) === 'undo').reverse();
        $('[data-res]', el).innerHTML = `<ul class="tight">${started.map(t => `<li>T${t}: ${status(t) === 'none' ? 'committed <b>before</b> the checkpoint → nothing to do (already safely on disk)' : status(t) === 'redo' ? '<b style="color:var(--ok)">committed</b> after the checkpoint → <b>REDO</b> (durability)' : '<b class="badt">not committed</b> at the crash → <b>UNDO</b> (atomicity)'}</li>`).join('') || '<li>No transaction had started.</li>'}</ul>
          <p><b>1. Roll forward (REDO)</b>, scanning forward from the checkpoint and writing <i>new</i> values: ${redo.length ? redo.map(e => `<code>${e.x} := ${e.n}</code>`).join(' ') : 'nothing'}</p>
          <p><b>2. Roll back (UNDO)</b>, scanning backward and writing <i>old</i> values: ${undo.length ? undo.map(e => `<code>${e.x} := ${e.o}</code>`).join(' ') : 'nothing'}</p>
          <div class="okbox">Database after recovery: <b>${Object.keys(fin).map(x => `${x} = ${fin[x]}`).join(', ')}</b> — exactly the effects of the committed transactions.</div>
          <p class="refs">Write-ahead logging guarantees these log records reached disk before the data pages they describe, so recovery can always trust the log (W12 slide 18).</p>`;
      }
      sl.addEventListener('input', draw); draw();
    });
  }

  App.TX = { parse, analyze, simulate, serialResults, lockSim, graphSVG, PRESETS, LPRESETS };
  App.TXlab = { html: labHTML, mount: labMount, PRESETS };
  App.LockLab = { html: lockHTML, mount: lockMount, PRESETS: LPRESETS };
  App.RecLab = { html: recHTML, mount: recMount };
})();
