/* drills: unlimited, randomly generated exam-style practice with instant worked answers */
(function () {
  const { $, $$, S, esc, relHTML } = App;
  const R = n => Math.floor(Math.random() * n);
  const pick = a => a[R(a.length)];
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = R(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const sample = (a, k) => shuffle(a).slice(0, k);
  const setStr = X => X.length === 1 ? X[0] : '(' + X.join(', ') + ')';
  const braces = X => '{' + X.join(', ') + '}';
  const fdStr = f => `${setStr(f.l)} → ${f.r.join(', ')}`;
  const sameSet = (a, b) => a.length === b.length && a.every(x => b.includes(x));
  const rel = (name, cols, rows, pk) => relHTML({ name, cols, rows, pk }, { nodim: true });

  /* ---------- FD toolkit ---------- */
  function closure(X, fds) { return App.NORM.closure(X, fds); }
  const isSuper = (X, attrs, fds) => closure(X, fds).set.size === attrs.length;
  const subsets = arr => { const out = []; for (let m = 1; m < (1 << arr.length); m++) out.push(arr.filter((_, i) => m & (1 << i))); return out; };
  function keysOf(attrs, fds) { return App.NORM.candidateKeys(attrs, fds).map(k => attrs.filter(a => k.includes(a))); }
  function randFDs(attrs, k) {
    const out = [], seen = new Set();
    for (let t = 0; out.length < k && t < 60; t++) {
      const l = sample(attrs, Math.random() < 0.4 ? 2 : 1).sort(); const r = pick(attrs.filter(a => !l.includes(a)));
      const key = l.join('') + '>' + r; if (seen.has(key)) continue; seen.add(key); out.push({ l, r: [r] });
    }
    return out;
  }
  const fdsHTML = fds => fds.map(f => `<code>${esc(fdStr(f))}</code>`).join(' &nbsp; ');
  function traceHTML(X, fds) {
    const c = closure(X, fds); let cur = X.slice();
    const steps = c.trace.map(t => { cur = cur.concat(t.add); return `<li><code>${esc(fdStr(t.f))}</code>: left side ⊆ ${esc(braces(cur.filter(a => !t.add.includes(a))))}, so add <b>${esc(t.add.join(', '))}</b></li>`; });
    return `<ol class="tight"><li>Start with ${esc(braces(X))}.</li>${steps.join('')}<li>No FD adds anything more.</li></ol>`;
  }
  /* normal form under the course definition (non-prime = not in the chosen PK) and the textbook one (prime = in any key) */
  function nfInfo(attrs, fds, pk, keys) {
    const implied = [];
    subsets(attrs).forEach(X => { const c = closure(X, fds).set; attrs.forEach(a => { if (c.has(a) && !X.includes(a)) implied.push({ l: X, a }); }); });
    const sup = X => isSuper(X, attrs, fds);
    function grade(primeSet, keyList) {
      const nonprime = attrs.filter(a => !primeSet.includes(a));
      for (const K of keyList) for (const X of subsets(K)) { if (X.length === K.length) continue; const c = closure(X, fds).set; const bad = nonprime.find(a => c.has(a) && !X.includes(a)); if (bad) return { nf: '1NF', why: { kind: 'partial', l: X, a: bad, K } }; }
      const t = implied.find(f => !primeSet.includes(f.a) && !sup(f.l)); if (t) return { nf: '2NF', why: { kind: 'transitive', l: t.l, a: t.a } };
      const b = implied.find(f => !sup(f.l)); if (b) return { nf: '3NF', why: { kind: 'bcnf', l: b.l, a: b.a } };
      return { nf: 'BCNF' };
    }
    const course = grade(pk, [pk]);
    const book = grade([...new Set(keys.flat())], keys);
    return { course, book };
  }

  /* ================= generators ================= */
  const G = {};

  /* --- Normalization --- */
  G.closure = () => {
    for (let t = 0; t < 80; t++) {
      const attrs = 'ABCDEF'.slice(0, 5 + R(2)).split(''), fds = randFDs(attrs, 3 + R(3)), X = sample(attrs, 1 + R(2)).sort();
      const c = [...closure(X, fds).set]; if (c.length === X.length || c.length < X.length + 2 && t < 60) continue;
      const ans = attrs.filter(a => c.includes(a)); const sup = ans.length === attrs.length;
      return { type: 'multi', q: `<p>R(${attrs.join(', ')}) with FDs ${fdsHTML(fds)}</p><p>Compute the closure <b>${esc(braces(X))}<sup>+</sup></b>. Select every attribute in it.</p>`, o: attrs, a: attrs.map((x, i) => ans.includes(x) ? i : -1).filter(i => i >= 0),
        why: `${traceHTML(X, fds)}<p>${esc(braces(X))}<sup>+</sup> = <b>${esc(braces(ans))}</b>. ${sup ? `It contains every attribute, so ${esc(setStr(X))} is a <b>superkey</b>.` : `It misses ${esc(attrs.filter(a => !ans.includes(a)).join(', '))}, so ${esc(setStr(X))} is <b>not</b> a superkey.`}</p>` };
    }
  };
  G.keys = () => {
    for (let t = 0; t < 120; t++) {
      const attrs = 'ABCDE'.slice(0, 4 + R(2)).split(''), fds = randFDs(attrs, 3 + R(2)), keys = keysOf(attrs, fds);
      if (keys.some(k => k.length > 3) || keys.length > 3) continue;
      const opts = keys.map(k => k.slice()); const has = X => opts.some(o => sameSet(o, X));
      for (let g = 0; opts.length < 5 && g < 60; g++) {
        let X; const r = Math.random();
        if (r < 0.4) { const K = pick(keys); const extra = attrs.filter(a => !K.includes(a)); if (!extra.length) continue; X = attrs.filter(a => K.includes(a) || a === pick(extra)); }
        else X = attrs.filter(a => sample(attrs, 1 + R(2)).includes(a));
        if (X.length && X.length < attrs.length + 1 && !has(X)) opts.push(X);
      }
      if (opts.length < 4) continue;
      const order = shuffle(opts.map((x, i) => i)), o = order.map(i => opts[i]);
      const ansIdx = o.map((X, i) => keys.some(K => sameSet(K, X)) ? i : -1).filter(i => i >= 0);
      const verdict = X => { const c = [...closure(X, fds).set]; const sup = c.length === attrs.length; const minimal = sup && !keys.some(K => K.length < X.length && K.every(a => X.includes(a))); return `<li><b>${esc(setStr(X))}</b><sup>+</sup> = ${esc(braces(attrs.filter(a => c.includes(a))))}: ${!sup ? 'not a superkey' : minimal ? '<span class="okt">superkey and minimal → candidate key</span>' : 'superkey, but it contains a smaller key → not minimal'}</li>`; };
      return { type: 'multi', q: `<p>R(${attrs.join(', ')}) with FDs ${fdsHTML(fds)}</p><p>Which of these are <b>candidate keys</b>? Select all that apply.</p>`, o: o.map(X => esc(setStr(X))), a: ansIdx,
        why: `<ul class="tight">${o.map(verdict).join('')}</ul><p>All candidate keys: <b>${keys.map(k => esc(setStr(k))).join(', ')}</b>. Tip: an attribute that never appears on a right side must be in every key.</p>` };
    }
  };
  G.nf = () => {
    const target = pick(['1NF', '2NF', '3NF', 'BCNF']);
    for (let t = 0; t < 1500; t++) {
      const attrs = 'ABCDE'.slice(0, 4 + R(2)).split(''), fds = randFDs(attrs, 2 + R(3)), keys = keysOf(attrs, fds);
      if (keys.length > (target === '3NF' ? 2 : 1) || keys.some(k => k.length > 2)) continue; /* one key: 3NF ⇒ BCNF, so 3NF cases need two */
      const pk = keys[0], info = nfInfo(attrs, fds, pk, keys);
      if (info.course.nf !== info.book.nf || info.course.nf !== target) continue;
      const an = App.NORM.analyze({ name: 'R', attrs }, { fds, mvds: [] }, pk), nfOf = v => v.nB ? 'BCNF' : v.n3 ? '3NF' : v.n2 ? '2NF' : '1NF';
      if (nfOf(an.course) !== target || nfOf(an.general) !== target) continue;
      const w = info.course.why, ws = w ? `<code>${esc(setStr(w.l))} → ${esc(w.a)}</code>` : '';
      const reason = !w ? 'Every determinant (left side of every non-trivial FD, including implied ones) is a superkey, so R is in <b>BCNF</b>.'
        : w.kind === 'partial' ? `${ws}: ${esc(w.a)} is non-prime and depends on <b>part</b> of the key ${esc(setStr(w.K))} — a partial dependency. Not 2NF, so the highest is <b>1NF</b>.`
          : w.kind === 'transitive' ? `No partial dependencies, so 2NF holds. But ${ws}: non-prime ${esc(w.a)} depends on ${esc(setStr(w.l))}, which is not a superkey — a transitive dependency. Highest: <b>2NF</b>.`
            : `2NF and 3NF hold (the right side ${esc(w.a)} is part of a candidate key). But ${ws} has a determinant ${esc(setStr(w.l))} that is not a candidate key, so not BCNF. Highest: <b>3NF</b>.`;
      return { type: 'mcq', q: `<p>R(${attrs.join(', ')}) with primary key <b>${esc(setStr(pk))}</b> and FDs ${fdsHTML(fds)}</p><p>What is the <b>highest</b> normal form of R?</p>`, o: ['1NF', '2NF', '3NF', 'BCNF'], a: ['1NF', '2NF', '3NF', 'BCNF'].indexOf(target),
        why: `<p>Candidate key${keys.length > 1 ? 's' : ''}: <b>${keys.map(k => esc(setStr(k))).join(', ')}</b> (closure contains every attribute). Prime: ${esc(braces([...new Set(keys.flat())]))}.</p><p>${reason}</p>` };
    }
    return G.nf();
  };
  G.fdholds = () => {
    const attrs = ['A', 'B', 'C', 'D'];
    for (let t = 0; t < 200; t++) {
      const rows = []; const seen = new Set();
      while (rows.length < 5) { const r = attrs.map(a => a.toLowerCase() + (1 + R(a === 'D' ? 3 : 2))); const k = r.join(); if (!seen.has(k)) { seen.add(k); rows.push(r); } }
      const fds = []; const ks = new Set();
      while (fds.length < 4) { const l = sample(attrs, Math.random() < 0.35 ? 2 : 1).sort(); const r = pick(attrs.filter(a => !l.includes(a))); const k = l.join('') + r; if (!ks.has(k)) { ks.add(k); fds.push({ l, r: [r] }); } }
      const idx = a => attrs.indexOf(a);
      const viol = f => { for (let i = 0; i < rows.length; i++) for (let j = i + 1; j < rows.length; j++) if (f.l.every(a => rows[i][idx(a)] === rows[j][idx(a)]) && rows[i][idx(f.r[0])] !== rows[j][idx(f.r[0])]) return [i, j]; return null; };
      const res = fds.map(viol); const nHold = res.filter(x => !x).length; if (nHold === 0 || nHold === 4) continue;
      return { type: 'multi', q: `<p>Which functional dependencies <b>hold in this instance</b>? Select all that apply.</p>${relHTML({ cols: attrs, rows: rows.map((r, i) => r) }, { nodim: true, cap: '' })}`, o: fds.map(f => esc(fdStr(f))), a: res.map((x, i) => x ? -1 : i).filter(i => i >= 0),
        why: `<ul class="tight">${fds.map((f, k) => res[k] ? `<li><code>${esc(fdStr(f))}</code> <span class="badt">fails</span>: rows ${res[k][0] + 1} and ${res[k][1] + 1} agree on ${esc(setStr(f.l))} (${esc(f.l.map(a => rows[res[k][0]][idx(a)]).join(', '))}) but have ${esc(f.r[0])} = ${esc(rows[res[k][0]][idx(f.r[0])])} vs ${esc(rows[res[k][1]][idx(f.r[0])])}.</li>` : `<li><code>${esc(fdStr(f))}</code> <span class="okt">holds here</span>: no two rows agree on ${esc(setStr(f.l))} with different ${esc(f.r[0])}.</li>`).join('')}</ul><p class="refs">An instance can only disprove an FD; "holds" here means "not contradicted by this data".</p>` };
    }
  };

  /* --- Relational model --- */
  G.keysinst = () => {
    for (let t = 0; t < 200; t++) {
      const attrs = ['A', 'B', 'C', 'D'].slice(0, 3 + R(2)), n = 4 + R(2), rows = [];
      const dom = { A: 3, B: 4, C: 2, D: 3 };
      const seen = new Set();
      while (rows.length < n) { const r = attrs.map(a => a.toLowerCase() + (1 + R(dom[a]))); const k = r.join(); if (!seen.has(k)) { seen.add(k); rows.push(r); } }
      const uniq = X => new Set(rows.map(r => X.map(a => r[attrs.indexOf(a)]).join('|'))).size === rows.length;
      const all = subsets(attrs).filter(X => X.length <= 2);
      const cand = X => uniq(X) && !subsets(X).some(Y => Y.length < X.length && uniq(Y));
      const good = all.filter(cand); if (!good.length || good.length > 3) continue;
      const opts = shuffle(good.concat(sample(all.filter(X => !cand(X)), 5 - good.length)));
      return { type: 'multi', q: `<p>Using <b>only this instance</b>, which attribute sets <b>could be candidate keys</b>?</p>${relHTML({ name: 'R', cols: attrs, rows }, { nodim: true })}`, o: opts.map(X => esc(setStr(X))), a: opts.map((X, i) => cand(X) ? i : -1).filter(i => i >= 0),
        why: `<ul class="tight">${opts.map(X => `<li><b>${esc(setStr(X))}</b>: ${!uniq(X) ? '<span class="badt">values repeat</span>, so it cannot be a key' : cand(X) ? '<span class="okt">unique and minimal</span> → could be a candidate key' : 'unique, but a smaller subset is already unique → not minimal'}</li>`).join('')}</ul><p class="refs">Data can rule a key out, never prove it: the answer is "could be", based on this instance.</p>` };
    }
  };

  /* --- Relational algebra --- */
  G.ra = () => {
    const mk = (cols, n, doms) => { const seen = new Set(), rows = []; let g = 0; while (rows.length < n && g++ < 99) { const r = cols.map((c, i) => doms[i][R(doms[i].length)]); const k = r.join(); if (!seen.has(k)) { seen.add(k); rows.push(r); } } return rows; };
    const Rr = mk(['A', 'B'], 3 + R(3), [['a1', 'a2', 'a3'], ['b1', 'b2', 'b3']]), Ss = mk(['B', 'C'], 2 + R(3), [['b1', 'b2', 'b3', 'b4'], ['c1', 'c2']]);
    const uniq = rows => { const s = new Set(); return rows.filter(r => { const k = JSON.stringify(r); if (s.has(k)) return false; s.add(k); return true; }); };
    const Bs = rows => uniq(rows.map(r => [r[0]]));
    const ops = [
      { e: 'R ⋈ S', f: () => ({ cols: ['A', 'B', 'C'], rows: Rr.flatMap(r => Ss.filter(s => s[0] === r[1]).map(s => [r[0], r[1], s[1]])) }), rule: 'Natural join: pair rows that agree on the common attribute B; unmatched rows vanish.' },
      { e: 'R × S', f: () => ({ cols: ['A', 'R.B', 'S.B', 'C'], rows: Rr.flatMap(r => Ss.map(s => r.concat(s))) }), rule: `Product: every R row with every S row, |R| × |S| = ${Rr.length} × ${Ss.length}.` },
      { e: 'π<sub>B</sub>(R)', f: () => ({ cols: ['B'], rows: Bs(Rr.map(r => [r[1]])) }), rule: 'Projection removes duplicate tuples.' },
      { e: 'π<sub>A</sub>(R)', f: () => ({ cols: ['A'], rows: Bs(Rr.map(r => [r[0]])) }), rule: 'Projection removes duplicate tuples.' },
      { e: 'π<sub>B</sub>(R) ∪ π<sub>B</sub>(S)', f: () => ({ cols: ['B'], rows: Bs(Rr.map(r => [r[1]]).concat(Ss.map(s => [s[0]]))) }), rule: 'Union: all B values from either side, duplicates removed.' },
      { e: 'π<sub>B</sub>(R) ∩ π<sub>B</sub>(S)', f: () => ({ cols: ['B'], rows: Bs(Rr.map(r => [r[1]]).filter(x => Ss.some(s => s[0] === x[0]))) }), rule: 'Intersection: B values that occur on both sides.' },
      { e: 'π<sub>B</sub>(R) − π<sub>B</sub>(S)', f: () => ({ cols: ['B'], rows: Bs(Rr.map(r => [r[1]]).filter(x => !Ss.some(s => s[0] === x[0]))) }), rule: 'Difference: B values of R that never appear in S.' },
      { e: 'R ⟕ S', f: () => ({ cols: ['A', 'B', 'C'], rows: Rr.flatMap(r => { const m = Ss.filter(s => s[0] === r[1]); return m.length ? m.map(s => [r[0], r[1], s[1]]) : [[r[0], r[1], null]]; }) }), rule: 'Left outer join: the natural join plus every unmatched R row, padded with NULL.' },
      { e: 'R ⟗ S', f: () => { const j = Rr.flatMap(r => { const m = Ss.filter(s => s[0] === r[1]); return m.length ? m.map(s => [r[0], r[1], s[1]]) : [[r[0], r[1], null]]; }); return { cols: ['A', 'B', 'C'], rows: j.concat(Ss.filter(s => !Rr.some(r => r[1] === s[0])).map(s => [null, s[0], s[1]])) }; }, rule: 'Full outer join: matched rows plus unmatched rows of both sides, padded with NULL.' },
      { e: "σ<sub>B = 'b1'</sub>(R)", f: () => ({ cols: ['A', 'B'], rows: Rr.filter(r => r[1] === 'b1') }), rule: 'Selection keeps the rows that satisfy the condition.' }
    ];
    const T = uniq(sample(['b1', 'b2', 'b3'], 1 + R(2)).map(b => [b]));
    ops.push({ e: 'R ÷ T', f: () => ({ cols: ['A'], rows: Bs(Rr.map(r => [r[0]])).filter(a => T.every(t => Rr.some(r => r[0] === a[0] && r[1] === t[0]))) }), rule: 'Division: the A values paired in R with <b>every</b> B value of T.', T: true });
    const op = pick(ops), res = op.f();
    return { type: 'num', q: `<p>How many tuples are in <b>${op.e}</b>?</p><div class="drels">${rel('R', ['A', 'B'], Rr)}${rel('S', ['B', 'C'], Ss)}${op.T ? rel('T', ['B'], T) : ''}</div>`, a: res.rows.length,
      why: `<p>${op.rule}</p>${relHTML({ cols: res.cols, rows: res.rows }, { cap: `<b>${op.e}</b>` })}` };
  };

  /* --- SQL (checked by the real engine) --- */
  G.sql = async () => {
    await App.SQL.ready();
    const names = shuffle(['Ana', 'Ben', 'Cai', 'Dee', 'Eli', 'Fay', 'Gus', 'Hal']);
    const n = 5 + R(3), depts = ['CS', 'MATH', 'STAT'], emp = [];
    for (let i = 0; i < n; i++) emp.push([i + 1, names[i], Math.random() < 0.2 ? null : pick(depts), Math.random() < 0.2 ? null : pick([40, 50, 60, 70])]);
    if (!emp.some(r => r[2] === null)) emp[R(n)][2] = null;
    if (!emp.some(r => r[3] === null) && Math.random() < 0.6) emp[R(n)][3] = null;
    const dept = [['CS', 'Reynolds'], ['MATH', 'MacNaughton'], ['BIO', 'Science Complex']];
    const X = shuffle(['CS', 'MATH', 'STAT']).slice(0, 1 + R(2)).map(d => [d]); if (Math.random() < 0.5) X.push([null]);
    const lit = v => v === null ? 'NULL' : typeof v === 'number' ? v : `'${v}'`;
    const sql = `CREATE TABLE Emp (eid INT PRIMARY KEY, name VARCHAR(10), dept VARCHAR(5), salary INT);
      CREATE TABLE Dept (dept VARCHAR(5) PRIMARY KEY, building VARCHAR(20));
      CREATE TABLE X (dept VARCHAR(5));
      ${emp.map(r => `INSERT INTO Emp VALUES (${r.map(lit).join(', ')});`).join('\n')}
      ${dept.map(r => `INSERT INTO Dept VALUES (${r.map(lit).join(', ')});`).join('\n')}
      ${X.map(r => `INSERT INTO X VALUES (${lit(r[0])});`).join('\n')}`;
    const k = pick([50, 60]), d = pick(depts);
    const T = [
      { q: 'SELECT COUNT(salary) FROM Emp;', ask: 'value', rule: 'COUNT(column) counts only non-NULL values; COUNT(*) would count every row.' },
      { q: 'SELECT COUNT(*) FROM Emp;', ask: 'value', rule: 'COUNT(*) counts rows, NULLs included.' },
      { q: `SELECT COUNT(*) FROM Emp WHERE dept <> '${d}';`, ask: 'value', rule: `Rows with dept NULL are not counted: NULL <> '${d}' is UNKNOWN, and WHERE keeps only TRUE.` },
      { q: 'SELECT COUNT(DISTINCT dept) FROM Emp;', ask: 'value', rule: 'COUNT(DISTINCT col) counts distinct non-NULL values.' },
      { q: 'SELECT DISTINCT dept FROM Emp;', ask: 'rows', rule: 'DISTINCT treats all NULLs as one value, so NULL appears once as its own row.' },
      { q: 'SELECT dept, COUNT(*) FROM Emp GROUP BY dept;', ask: 'rows', rule: 'GROUP BY puts all NULL depts into one group of their own.' },
      { q: 'SELECT dept FROM Emp GROUP BY dept HAVING COUNT(*) >= 2;', ask: 'rows', rule: 'HAVING filters whole groups after grouping (the NULL group counts too).' },
      { q: 'SELECT AVG(salary) FROM Emp;', ask: 'value', rule: 'AVG ignores NULLs: it divides by the number of non-NULL salaries.' },
      { q: `SELECT SUM(salary) FROM Emp WHERE salary > ${k};`, ask: 'value', rule: 'SUM over zero rows is NULL, not 0.' },
      { q: "SELECT SUM(salary) FROM Emp WHERE dept = 'ART';", ask: 'value', rule: 'No row matches, and SUM over zero rows is NULL (COUNT would be 0).' },
      { q: 'SELECT COUNT(*) FROM Emp e JOIN Dept d ON e.dept = d.dept;', ask: 'value', rule: 'An inner join keeps only matching pairs: NULL depts and STAT (no Dept row) are dropped.' },
      { q: 'SELECT COUNT(*) FROM Dept d LEFT JOIN Emp e ON d.dept = e.dept;', ask: 'value', rule: 'LEFT JOIN keeps every Dept row; a department with no employee still gives one padded row.' },
      { q: 'SELECT COUNT(e.eid) FROM Dept d LEFT JOIN Emp e ON d.dept = e.dept;', ask: 'value', rule: 'COUNT(e.eid) skips the NULL-padded rows, unlike COUNT(*).' },
      { q: 'SELECT COUNT(*) FROM Emp WHERE dept NOT IN (SELECT dept FROM X);', ask: 'value', rule: 'If X contains a NULL, NOT IN can never be TRUE (0 rows). Rows whose own dept is NULL are never counted either.' },
      { q: `SELECT COUNT(*) FROM Emp WHERE salary > ${k} OR dept = '${d}';`, ask: 'value', rule: 'TRUE OR UNKNOWN is TRUE, but FALSE OR UNKNOWN is UNKNOWN (row dropped).' },
      { q: `SELECT COUNT(*) FROM Emp WHERE NOT (salary > ${k});`, ask: 'value', rule: 'NOT UNKNOWN is still UNKNOWN, so NULL salaries are excluded on both sides.' }
    ];
    const tp = pick(T);
    App.SQLDATA.__drill = { label: 'drill', sql };
    let db; try { db = App.SQL.newDB('__drill'); } finally { delete App.SQLDATA.__drill; }
    let res; try { const r = db.exec(tp.q)[0]; res = r ? { cols: r.columns, rows: r.values.map(x => x.map(App.SQL.fmt)) } : { cols: ['result'], rows: [] }; } finally { db.close(); }
    const ans = tp.ask === 'rows' ? res.rows.length : (res.rows[0] ? res.rows[0][0] : null);
    const shown = v => v === null ? 'NULL' : typeof v === 'number' && !Number.isInteger(v) ? v.toFixed(2) : v;
    const uses = /\bDept\b/.test(tp.q), usesX = /\bX\b/.test(tp.q);
    return { type: 'num', allowNull: true, q: `<p>${tp.ask === 'rows' ? 'How many <b>rows</b> does this query return?' : 'What <b>value</b> does this query return? (type NULL if it is NULL; round to 2 decimals)'}</p><pre>${esc(tp.q)}</pre><div class="drels">${rel('Emp', ['eid', 'name', 'dept', 'salary'], emp, ['eid'])}${uses ? rel('Dept', ['dept', 'building'], dept, ['dept']) : ''}${usesX ? rel('X', ['dept'], X) : ''}</div>`,
      a: ans, why: `<p>${tp.rule}</p><p>Answer: <b>${esc(shown(ans))}</b> (computed by the SQL engine).</p>${relHTML({ cols: res.cols, rows: res.rows }, { cap: '<b>result</b>', nodim: true })}` };
  };
  G.tvl = () => {
    const ctx = { x: pick([null, 3, 7]), y: pick([null, 5]) };
    const val = v => v === null ? 'NULL' : v;
    const atoms = [
      () => { const v = pick(['x', 'y']), c = pick([3, 5, 6]), op = pick(['=', '<>', '>', '<']); return { s: `${v} ${op} ${c}`, e: () => { const a = ctx[v]; if (a === null) return 'U'; return ({ '=': a === c, '<>': a !== c, '>': a > c, '<': a < c }[op]) ? 'T' : 'F'; } }; },
      () => { const v = pick(['x', 'y']), n = Math.random() < 0.5; return { s: `${v} IS ${n ? 'NOT ' : ''}NULL`, e: () => ((ctx[v] === null) !== n) ? 'T' : 'F' }; },
      () => ({ s: 'NULL = NULL', e: () => 'U' }),
      () => { const b = pick(['TRUE', 'FALSE']); return { s: b, e: () => b[0] }; }
    ];
    const AND = (a, b) => a === 'F' || b === 'F' ? 'F' : a === 'U' || b === 'U' ? 'U' : 'T';
    const OR = (a, b) => a === 'T' || b === 'T' ? 'T' : a === 'U' || b === 'U' ? 'U' : 'F';
    const NOT = a => a === 'T' ? 'F' : a === 'F' ? 'T' : 'U';
    let best = null;
    for (let t = 0; t < 30; t++) {
      const a = pick(atoms)(), b = pick(atoms)(); const op = pick(['AND', 'OR']); const neg = Math.random() < 0.35;
      const va = a.e(), vb = b.e(); const inner = op === 'AND' ? AND(va, vb) : OR(va, vb); const v = neg ? NOT(inner) : inner;
      best = { s: `${neg ? 'NOT (' : ''}${a.s} ${op} ${b.s}${neg ? ')' : ''}`, va, vb, a: a.s, b: b.s, op, neg, inner, v };
      if (v === 'U' ? Math.random() < 0.85 : Math.random() < 0.55) break;
    }
    const W = { T: 'TRUE', F: 'FALSE', U: 'UNKNOWN' };
    return { type: 'mcq', q: `<p>With <code>x = ${val(ctx.x)}</code> and <code>y = ${val(ctx.y)}</code>, what does this condition evaluate to?</p><pre>${esc(best.s)}</pre>`, o: ['TRUE', 'FALSE', 'UNKNOWN'], a: 'TFU'.indexOf(best.v),
      why: `<ol class="tight"><li><code>${esc(best.a)}</code> → ${W[best.va]}</li><li><code>${esc(best.b)}</code> → ${W[best.vb]}</li><li>${W[best.va]} ${best.op} ${W[best.vb]} → <b>${W[best.inner]}</b>${best.op === 'AND' ? ' (FALSE wins, else UNKNOWN wins)' : ' (TRUE wins, else UNKNOWN wins)'}</li>${best.neg ? `<li>NOT ${W[best.inner]} → <b>${W[best.v]}</b>${best.inner === 'U' ? ' (NOT UNKNOWN stays UNKNOWN)' : ''}</li>` : ''}</ol><p>${best.v === 'T' ? 'A WHERE clause would keep this row.' : 'A WHERE clause would drop this row (it keeps only TRUE).'}</p>` };
  };

  /* --- ER --- */
  const PAIRS = [['STUDENT', 'sid', 'COURSE', 'cno', 'TAKES', 'grade'], ['EMPLOYEE', 'ssn', 'DEPARTMENT', 'dno', 'WORKS_IN', 'since'], ['DOCTOR', 'did', 'PATIENT', 'pid', 'TREATS', 'visitDate'], ['AUTHOR', 'aid', 'BOOK', 'isbn', 'WRITES', 'role'], ['PLAYER', 'pid', 'TEAM', 'tid', 'PLAYS_FOR', 'jersey'], ['CUSTOMER', 'cid', 'ACCOUNT', 'ano', 'OWNS', 'opened']];
  function erDiagram(p, l1, l2, t1, t2, mv) {
    const [E1, k1, E2, k2, Rn] = p, H = App.LH;
    const els = [{ k: 'L', a: [110, 110], b: [330, 110], lab: l1, lp: [215, 100], total: t1 }, { k: 'L', a: [330, 110], b: [550, 110], lab: l2, lp: [445, 100], total: t2 }, { k: 'L', a: [110, 110], b: [110, 35] }, { k: 'L', a: [550, 110], b: [550, 35] },
      { k: 'E', x: 110, y: 110, t: E1 }, { k: 'R', x: 330, y: 110, t: Rn }, { k: 'E', x: 550, y: 110, t: E2 }, { k: 'K', x: 110, y: 35, t: k1 }, { k: 'K', x: 550, y: 35, t: k2 }];
    if (mv) { els.push({ k: 'L', a: [110, 110], b: [110, 185] }, { k: 'MV', x: 110, y: 185, t: mv }); }
    return `<div class="svgbox drill-er">${H.ER(660, mv ? 215 : 150, els)}</div>`;
  }
  G.ermap = () => {
    const p = pick(PAIRS), [E1, k1, E2, k2, Rn, ra] = p, kind = pick(['fk', 'fk', 'count', 'weak']);
    if (kind === 'weak') {
      const W = pick([['BUILDING', 'bno', 'ROOM', 'roomNo', 'HAS'], ['COURSE', 'cno', 'SECTION', 'secNo', 'OFFERS'], ['ORDER', 'oid', 'LINE_ITEM', 'lineNo', 'CONTAINS'], ['EMPLOYEE', 'ssn', 'DEPENDENT', 'dname', 'DEPENDENTS_OF']]);
      const [O, ok, Wn, pk, IR] = W, H = App.LH;
      const svg = H.ER(660, 200, [{ k: 'L', a: [110, 90], b: [330, 90], lab: '1', lp: [215, 80] }, { k: 'L', a: [330, 90], b: [550, 90], lab: 'N', lp: [445, 80], total: true }, { k: 'L', a: [110, 90], b: [110, 25] }, { k: 'L', a: [550, 90], b: [550, 170] }, { k: 'E', x: 110, y: 90, t: O }, { k: 'IR', x: 330, y: 90, t: IR }, { k: 'W', x: 550, y: 90, t: Wn }, { k: 'K', x: 110, y: 25, t: ok }, { k: 'P', x: 550, y: 170, t: pk }]);
      const o = shuffle([`(${ok}, ${pk})`, `(${pk})`, `(${ok})`, `(${pk}, ${IR.toLowerCase()})`]);
      return { type: 'mcq', q: `<p>${esc(Wn)} is a weak entity owned by ${esc(O)}. After mapping, what is the <b>primary key</b> of the ${esc(Wn)} relation?</p><div class="svgbox drill-er">${svg}</div>`, o: o.map(esc), a: o.indexOf(`(${ok}, ${pk})`),
        why: `<p>Step 2: a weak entity becomes a relation that includes the owner's key <b>${esc(ok)}</b> as a foreign key. Its primary key is the owner key plus the partial key (dashed underline): <b>${esc(Wn)}(<u>${esc(ok)}, ${esc(pk)}</u>, …)</b>, with ${esc(ok)} → ${esc(O)}.</p>` };
    }
    const ratio = pick(['1:1', '1:N', 'M:N']); let l1, l2, t1 = Math.random() < 0.5, t2 = Math.random() < 0.5;
    if (ratio === '1:1') { l1 = '1'; l2 = '1'; t1 = Math.random() < 0.5; t2 = !t1; }
    else if (ratio === '1:N') { if (Math.random() < 0.5) { l1 = 'N'; l2 = '1'; } else { l1 = '1'; l2 = 'N'; } }
    else { l1 = 'M'; l2 = 'N'; }
    const hasAttr = Math.random() < 0.5, mv = kind === 'count' && Math.random() < 0.6 ? pick(['phones', 'emails', 'nicknames']) : null;
    const diagram = erDiagram(p, l1, l2, t1, t2, mv) + (hasAttr ? `<p class="refs">${esc(Rn)} has an attribute <b>${esc(ra)}</b>.</p>` : '');
    const fkSide = ratio === '1:N' ? (l1 === 'N' ? 1 : 2) : ratio === '1:1' ? (t1 ? 1 : 2) : 0;
    if (kind === 'count') {
      const n = 2 + (ratio === 'M:N' ? 1 : 0) + (mv ? 1 : 0);
      return { type: 'num', q: `<p>Map this ER diagram to relations. <b>How many relations</b> do you get?</p>${diagram}`, a: n,
        why: `<ul class="tight"><li>Step 1: ${esc(E1)} and ${esc(E2)} → 2 relations.</li><li>${ratio === 'M:N' ? `Step 5: M:N ${esc(Rn)} → a new relation ${esc(Rn)}(<u>${esc(k1)}, ${esc(k2)}</u>${hasAttr ? ', ' + esc(ra) : ''}).` : `${ratio}: no new relation; a foreign key goes into ${esc(fkSide === 1 ? E1 : E2)}.`}</li>${mv ? `<li>Step 6: multivalued ${esc(mv)} → a new relation ${esc(E1)}_${esc(mv.toUpperCase())}(<u>${esc(k1)}, ${esc(mv)}</u>).</li>` : ''}</ul><p>Total: <b>${n}</b>.</p>` };
    }
    const opts = [`${E1} gets a foreign key ${k2}${hasAttr ? ` (and ${ra})` : ''}`, `${E2} gets a foreign key ${k1}${hasAttr ? ` (and ${ra})` : ''}`, `a new relation ${Rn}(${k1}, ${k2}${hasAttr ? ', ' + ra : ''}) with primary key (${k1}, ${k2})`, `a new relation ${Rn}(${k1}, ${k2}${hasAttr ? ', ' + ra : ''}) with primary key ${k1}`];
    const a = fkSide === 1 ? 0 : fkSide === 2 ? 1 : 2;
    const why = ratio === 'M:N' ? `Step 5: an M:N relationship becomes its own relation; the two foreign keys <b>together</b> form the primary key${hasAttr ? `, and ${esc(ra)} goes with them` : ''}.`
      : ratio === '1:N' ? `Step 4: in a 1:N relationship the foreign key goes on the <b>N side</b>. The N is on ${esc(fkSide === 1 ? E1 : E2)}'s line, so ${esc(fkSide === 1 ? E1 : E2)} gets ${esc(fkSide === 1 ? k2 : k1)}${hasAttr ? ` (plus ${esc(ra)})` : ''}.`
        : `Step 3: in a 1:1 relationship, put the foreign key in the side with <b>total participation</b> (double line): ${esc(fkSide === 1 ? E1 : E2)}. Then it is never NULL.`;
    return { type: 'mcq', q: `<p>How is the relationship <b>${esc(Rn)}</b> mapped to relations?</p>${diagram}`, o: opts.map(esc), a, why: `<p>${why}</p>` };
  };

  /* --- Transactions --- */
  const opStr = o => `${o.k}${o.t}(${o.x})`;
  function precedence(ops, n) {
    const edges = {}, pairs = [];
    for (let i = 0; i < ops.length; i++) for (let j = i + 1; j < ops.length; j++) { const a = ops[i], b = ops[j]; if (a.t !== b.t && a.x === b.x && (a.k === 'w' || b.k === 'w')) { pairs.push([i, j]); const k = a.t + '>' + b.t; (edges[k] = edges[k] || { a: a.t, b: b.t, items: new Set() }).items.add(a.x); } }
    const perms = n === 2 ? [[1, 2], [2, 1]] : [[1, 2, 3], [1, 3, 2], [2, 1, 3], [2, 3, 1], [3, 1, 2], [3, 2, 1]];
    const ok = perms.filter(p => Object.values(edges).every(e => p.indexOf(e.a) < p.indexOf(e.b)));
    return { edges, pairs, perms, ok };
  }
  function randSchedule(n) {
    const items = n === 2 ? ['X', 'Y'] : ['X', 'Y', 'Z'];
    for (; ;) { const len = n === 2 ? 4 + R(3) : 6 + R(3); const ops = Array.from({ length: len }, () => ({ t: 1 + R(n), k: Math.random() < 0.5 ? 'r' : 'w', x: pick(items) })); if (new Set(ops.map(o => o.t)).size === n) return ops; }
  }
  G.serial = () => {
    const n = Math.random() < 0.45 ? 2 : 3; let ops, P;
    const wantCycle = Math.random() < 0.4;
    for (let t = 0; t < 200; t++) { ops = randSchedule(n); P = precedence(ops, n); if (Object.keys(P.edges).length && (P.ok.length === 0) === wantCycle) break; }
    const o = P.perms.map(p => p.map(x => 'T' + x).join(', ')).concat(['None: not conflict-serializable']);
    const a = P.ok.length ? P.ok.map(p => P.perms.indexOf(p)) : [o.length - 1];
    const el = Object.values(P.edges).map(e => [e.a, e.b, [...e.items].join(',')]);
    return { type: 'multi', q: `<p>Schedule: <code class="dsched">${ops.map(opStr).join('  ')}</code></p><p>Which serial schedules is it <b>conflict-equivalent</b> to? Select all that apply.</p>`, o, a,
      why: `<div class="grid2"><div><p>Conflicting pairs (different transactions, same item, at least one write):</p><ul class="tight">${P.pairs.map(([i, j]) => `<li>${opStr(ops[i])} before ${opStr(ops[j])} ⇒ T${ops[i].t} → T${ops[j].t}</li>`).join('') || '<li>none</li>'}</ul><p>${P.ok.length ? `No cycle, so it is conflict-serializable. Valid orders are the topological orders: <b>${P.ok.map(p => p.map(x => 'T' + x).join(' ')).join(' · ')}</b>.` : '<b>The graph has a cycle</b>, so the schedule is not conflict-serializable.'}</p></div><div class="svgbox">${App.LH.PG(n, el)}</div></div>` };
  };
  G.conflict = () => {
    for (let t = 0; t < 100; t++) {
      const ops = randSchedule(2); const all = [];
      for (let i = 0; i < ops.length; i++) for (let j = i + 1; j < ops.length; j++) all.push([i, j]);
      const conf = ([i, j]) => ops[i].t !== ops[j].t && ops[i].x === ops[j].x && (ops[i].k === 'w' || ops[j].k === 'w');
      const c = all.filter(conf), nc = all.filter(p => !conf(p)); if (c.length < 1 || nc.length < 2) continue;
      const pairs = shuffle(sample(c, Math.min(c.length, 1 + R(3))).concat(sample(nc, 5 - Math.min(c.length, 1 + R(3))))).slice(0, 5);
      if (!pairs.some(conf)) continue;
      const lab = ([i, j]) => `${opStr(ops[i])} (op ${i + 1}) and ${opStr(ops[j])} (op ${j + 1})`;
      const why = p => { const [i, j] = p, a = ops[i], b = ops[j]; return a.t === b.t ? 'same transaction' : a.x !== b.x ? 'different items' : (a.k === 'r' && b.k === 'r') ? 'two reads' : `<span class="okt">conflict</span>: T${a.t} → T${b.t}`; };
      return { type: 'multi', q: `<p>Schedule: <code class="dsched">${ops.map((o, i) => `${i + 1}:${opStr(o)}`).join('  ')}</code></p><p>Which pairs of operations <b>conflict</b>?</p>`, o: pairs.map(lab), a: pairs.map((p, i) => conf(p) ? i : -1).filter(i => i >= 0),
        why: `<ul class="tight">${pairs.map(p => `<li>${lab(p)}: ${why(p)}</li>`).join('')}</ul><p>Conflict = different transactions + same item + at least one write.</p>` };
    }
  };
  G.twopl = () => {
    const target = pick(['no', 'basic', 'strict']);
    const lk = (x, w) => ({ k: w ? 'write_lock' : 'read_lock', x, w }), ul = x => ({ k: 'unlock', x }), op = (k, x) => ({ k, x });
    const wX = Math.random() < 0.6, wY = Math.random() < 0.6 || !wX;
    const use = (x, w) => w ? [op('read', x), op('write', x)] : [op('read', x)];
    let seq;
    if (target === 'strict') { const relRead = !wX && Math.random() < 0.5; seq = [lk('X', wX), ...use('X', wX), lk('Y', wY), ...(relRead ? [ul('X')] : []), ...use('Y', wY), op('commit', ''), ...(relRead ? [] : [ul('X')]), ul('Y')]; }
    else if (target === 'basic') { seq = [lk('X', true), lk('Y', wY), ...use('X', true), ul('X'), ...use('Y', wY), ul('Y'), op('commit', '')]; }
    else { seq = [lk('X', wX), ...use('X', wX), ul('X'), lk('Y', wY), ...use('Y', wY), ul('Y'), op('commit', '')]; }
    const txt = o => o.k === 'commit' ? 'commit' : `${o.k}(${o.x})`;
    const firstUnlock = seq.findIndex(o => o.k === 'unlock'), lastLock = seq.map(o => /lock$/.test(o.k) && o.k !== 'unlock').lastIndexOf(true), ci = seq.findIndex(o => o.k === 'commit');
    const earlyW = seq.find((o, i) => o.k === 'unlock' && i < ci && seq.some(p => p.k === 'write_lock' && p.x === o.x));
    const why = target === 'no' ? `<b>${esc(txt(seq[lastLock]))}</b> comes after <b>${esc(txt(seq[firstUnlock]))}</b>: a lock after an unlock breaks the rule "all locks before the first unlock". Not 2PL.`
      : target === 'basic' ? `All locks come before the first unlock, so it is 2PL (growing, then shrinking). But the write lock on ${esc(earlyW.x)} is released before commit, so it is <b>not strict</b>: another transaction could read the uncommitted value.`
        : `All locks come before the first unlock (2PL), and every <b>write</b> lock is held until after commit. That is <b>strict 2PL</b>.${seq.some((o, i) => o.k === 'unlock' && i < ci) ? ' (Releasing a read lock early is allowed: strict 2PL only holds the exclusive locks.)' : ''}`;
    return { type: 'mcq', q: `<p>Transaction T1 runs:</p><pre>${seq.map(txt).join('\n')}</pre><p>Which describes T1?</p>`, o: ['Not two-phase', 'Two-phase (basic 2PL), but not strict', 'Strict 2PL'], a: ['no', 'basic', 'strict'].indexOf(target), why: `<p>${why}</p>` };
  };
  const ACID = [['After a crash, a committed grade change is still there.', 3], ['A transfer fails after debiting A; on restart, A is restored.', 0], ['Two cashiers update the same balance at once and one update disappears.', 2], ['A program adds 50 to B but only subtracts 40 from A, so the total changes.', 1], ['T1 reads a value written by T2, then T2 rolls back.', 2], ['A power cut happens right after COMMIT; the new value must survive.', 3], ['A crashed transaction must leave no partial effects.', 0], ['Concurrent transactions must produce the same result as some serial order.', 2], ['The constraint "balance ≥ 0" must hold before and after every transfer.', 1], ['The log is used to REDO committed work after a crash.', 3]];
  G.acid = () => { const [s, a] = pick(ACID); return { type: 'mcq', q: `<p>Which ACID property is at stake?</p><p><b>${esc(s)}</b></p>`, o: ['Atomicity', 'Consistency', 'Isolation', 'Durability'], a, why: `<p>${['Atomicity: all or nothing; the recovery manager UNDOes partial work.', 'Consistency: a correct transaction keeps the database valid (programmer + constraints).', 'Isolation: concurrent transactions must not interfere (concurrency control, 2PL).', 'Durability: committed changes survive failures (log, REDO).'][a]}</p>` }; };

  /* --- Triggers & DDL --- */
  G.trig = () => {
    if (Math.random() < 0.5) {
      const ev = pick(['INSERT', 'UPDATE', 'DELETE']), a = { INSERT: 0, DELETE: 1, UPDATE: 2 }[ev];
      return { type: 'mcq', q: `<p>A <code>FOR EACH ROW</code> trigger fires on <b>${ev}</b>. Which records can its function use?</p>`, o: ['NEW only', 'OLD only', 'Both NEW and OLD', 'Neither'], a, why: `<p>NEW = the row after the change (INSERT, UPDATE). OLD = the row before (UPDATE, DELETE). So ${ev} has ${['NEW only', 'OLD only', 'both'][a]}.</p>` };
    }
    const k = pick([0, 1, 2, 3, 4]), gran = pick(['ROW', 'STATEMENT']), timing = pick(['BEFORE', 'AFTER']), ev = pick(['UPDATE', 'DELETE']);
    const ans = gran === 'ROW' ? k : 1;
    return { type: 'num', q: `<pre>CREATE TRIGGER t ${timing} ${ev} ON S\nFOR EACH ${gran} EXECUTE FUNCTION f();\n\n${ev === 'UPDATE' ? "UPDATE S SET status = status + 5 WHERE city = 'ROME';" : "DELETE FROM S WHERE city = 'ROME';"}</pre><p>The ${ev} matches <b>${k}</b> row${k === 1 ? '' : 's'}. How many times does the trigger fire?</p>`, a: ans,
      why: `<p>${gran === 'ROW' ? `A row-level trigger fires once per affected row: <b>${k}</b>${k === 0 ? ' (never, when no row matches)' : ''}.` : 'A statement-level trigger fires once per statement, even when it affects zero rows: <b>1</b>.'}</p>` };
  };
  G.fk = () => {
    const act = pick(['NO ACTION', 'CASCADE', 'SET NULL']), clubs = [[1, 'Chess'], [2, 'Drama'], [3, 'Robotics']];
    const mem = []; let id = 11; clubs.forEach(c => { const n = R(3) + (c[0] === 1 ? 1 : 0); for (let i = 0; i < n; i++) mem.push([id++, c[0]]); });
    const del = pick([1, 2, 3]), ref = mem.filter(m => m[1] === del).length, askNull = act === 'SET NULL' && Math.random() < 0.5;
    const ans = askNull ? (ref) : act === 'CASCADE' ? mem.length - ref : mem.length;
    const ok = act !== 'NO ACTION' || ref === 0;
    return { type: 'num', q: `<pre>Membership.clubID REFERENCES Club(clubID)${act === 'NO ACTION' ? '   -- no ON DELETE clause' : ' ON DELETE ' + act}\n\nDELETE FROM Club WHERE clubID = ${del};</pre><div class="drels">${rel('Club', ['clubID', 'name'], clubs, ['clubID'])}${rel('Membership', ['studentID', 'clubID'], mem, ['studentID'])}</div><p>After the statement, ${askNull ? 'how many Membership rows have clubID = NULL?' : 'how many rows are in Membership?'}</p>`, a: ans,
      why: `<p>${ref} membership row${ref === 1 ? '' : 's'} reference club ${del}. ${act === 'NO ACTION' ? (ref ? 'The default (NO ACTION / RESTRICT) <b>rejects</b> the DELETE with a foreign key error, so nothing changes.' : 'Nothing references it, so the delete succeeds and Membership is unchanged.') : act === 'CASCADE' ? 'CASCADE deletes the referencing rows too.' : 'SET NULL keeps the rows but sets their clubID to NULL.'} Answer: <b>${ans}</b>.${ok ? '' : ' The club row also stays.'}</p>` };
  };

  /* --- Recovery --- */
  G.recovery = () => { for (let t = 0; t < 200; t++) { const q = recOnce(); if (q) return q; } return recOnce(true); };
  function recOnce(force) {
    const items = ['A', 'B', 'C'], val = { A: 10 + R(5) * 5, B: 20 + R(5) * 5, C: 30 + R(5) * 5 }, init = { ...val };
    const n = 3 + R(2), never = new Set(sample([...Array(n).keys()].map(i => i + 1), 1 + R(2)));
    const plan = {}; for (let t = 1; t <= n; t++) plan[t] = 1 + R(2);
    const log = [], holder = {}, wrote = {}; const active = new Set(); let tnext = 1, ck = Math.random() < 0.6 ? 2 + R(5) : -1;
    for (let step = 0; step < 60; step++) {
      if (log.length === ck) log.push({ k: 'ckpt' });
      const pending = [...active].filter(t => (wrote[t] || 0) < plan[t] || !never.has(t));
      if (tnext > n && !pending.length) break;
      if (tnext <= n && (Math.random() < 0.35 || !pending.length)) { const t = tnext++; log.push({ k: 'start', t }); active.add(t); wrote[t] = 0; continue; }
      const t = pick(pending);
      if (wrote[t] >= plan[t]) { log.push({ k: 'commit', t }); active.delete(t); Object.keys(holder).forEach(x => { if (holder[x] === t) delete holder[x]; }); continue; }
      const free = items.filter(x => holder[x] === undefined || holder[x] === t); if (!free.length) continue;
      const x = pick(free), nv = val[x] + pick([5, 10, 15, -5]); log.push({ k: 'w', t, x, o: val[x], n: nv }); val[x] = nv; holder[x] = t; wrote[t]++;
    }
    const ts = [...new Set(log.filter(e => e.k === 'start').map(e => e.t))];
    const ci = {}; log.forEach((e, i) => { if (e.k === 'commit') ci[e.t] = i; }); const cki = log.findIndex(e => e.k === 'ckpt');
    const act = t => ci[t] === undefined ? 'UNDO' : (cki >= 0 && ci[t] < cki ? 'nothing' : 'REDO');
    if (!force && (log.length > 13 || new Set(ts.map(act)).size < 2 || !ts.some(t => act(t) === 'UNDO'))) return null;
    const fin = { ...init }; log.forEach(e => { if (e.k === 'w' && ci[e.t] !== undefined) fin[e.x] = e.n; });
    const s = e => e.k === 'start' ? `<START T${e.t}>` : e.k === 'commit' ? `<COMMIT T${e.t}>` : e.k === 'ckpt' ? '<CHECKPOINT>' : `<T${e.t}, ${e.x}, ${e.o}, ${e.n}>`;
    const logHTML = `<pre>${log.map(e => esc(s(e))).join('\n')}\n—— crash ——</pre>`;
    const whyList = `<ul class="tight">${ts.map(t => `<li>T${t}: ${act(t) === 'nothing' ? 'committed before the checkpoint → already on disk, <b>nothing</b>' : act(t) === 'REDO' ? 'committed after the last checkpoint → <b>REDO</b> (new values, forward)' : 'never committed → <b>UNDO</b> (old values, backward)'}</li>`).join('')}</ul>`;
    if (Math.random() < 0.6) return { type: 'match', q: `<p>Initial values: ${items.map(x => `${x} = ${init[x]}`).join(', ')}. The system crashes after this log:</p>${logHTML}<p>What must recovery do for each transaction?</p>`, rows: ts.map(t => 'T' + t), keys: ['REDO', 'UNDO', 'nothing'], a: ts.map(act), why: whyList };
    const x = pick(items.filter(i => log.some(e => e.x === i)).concat(['A'])).slice(0, 1);
    return { type: 'num', q: `<p>Initial values: ${items.map(i => `${i} = ${init[i]}`).join(', ')}. The system crashes after this log:</p>${logHTML}<p>After recovery, what is the value of <b>${x}</b>?</p>`, a: fin[x], why: `${whyList}<p>After recovery the database holds exactly the committed effects: <b>${items.map(i => `${i} = ${fin[i]}`).join(', ')}</b>.</p>` };
  }

  /* ================= catalogue ================= */
  const DRILLS = [
    { id: 'keysinst', ch: 'model', t: 'Possible keys from an instance', g: G.keysinst },
    { id: 'ra', ch: 'ra', t: 'Predict the result size', g: G.ra },
    { id: 'sql', ch: 'sql', t: 'Predict the query result (NULL traps)', g: G.sql },
    { id: 'tvl', ch: 'sql', t: 'Three-valued logic', g: G.tvl },
    { id: 'ermap', ch: 'er', t: 'ER → relational mapping', g: G.ermap },
    { id: 'closure', ch: 'norm', t: 'Attribute closure X⁺', g: G.closure },
    { id: 'keys', ch: 'norm', t: 'Find the candidate keys', g: G.keys },
    { id: 'nf', ch: 'norm', t: 'Highest normal form', g: G.nf },
    { id: 'fdholds', ch: 'norm', t: 'Does the FD hold in the data?', g: G.fdholds },
    { id: 'fk', ch: 'ddl', t: 'Foreign key actions', g: G.fk },
    { id: 'trig', ch: 'trig', t: 'Trigger behaviour', g: G.trig },
    { id: 'acid', ch: 'txn', t: 'Which ACID property?', g: G.acid },
    { id: 'conflict', ch: 'txn', t: 'Conflicting operations', g: G.conflict },
    { id: 'serial', ch: 'txn', t: 'Conflict serializability', g: G.serial },
    { id: 'twopl', ch: 'txn', t: 'Is it (strict) 2PL?', g: G.twopl },
    { id: 'recovery', ch: 'secrec', t: 'Crash recovery: UNDO / REDO', g: G.recovery }
  ];
  App.DRILLS = DRILLS; App.DrillGen = G;
  const chShort = id => (App.chapters.find(c => c.id === id) || {}).short || id;

  /* ================= page ================= */
  const stat = id => S.map('drill')[id] || { n: 0, ok: 0, st: 0, best: 0 };
  function record(id, ok) { const s = Object.assign({ n: 0, ok: 0, st: 0, best: 0 }, stat(id)); s.n++; if (ok) { s.ok++; s.st++; s.best = Math.max(s.best, s.st); } else s.st = 0; S.put('drill', id, s); }
  function choose(mode) {
    const pool = mode.k === 'one' ? DRILLS.filter(d => d.id === mode.v) : mode.k === 'ch' ? DRILLS.filter(d => d.ch === mode.v) : DRILLS;
    const w = pool.map(d => { const s = stat(d.id); return 1 + (s.n ? 2 * (1 - s.ok / s.n) : 1.5); });
    let r = Math.random() * w.reduce((a, b) => a + b, 0); for (let i = 0; i < pool.length; i++) { r -= w[i]; if (r <= 0) return pool[i]; } return pool[0];
  }
  function listHTML(mode) {
    const chs = [...new Set(DRILLS.map(d => d.ch))];
    return chs.map(ch => `<div class="dgroup"><button class="dgh ${mode.k === 'ch' && mode.v === ch ? 'cur' : ''}" data-dmode="ch|${ch}">${esc(chShort(ch))}</button>${DRILLS.filter(d => d.ch === ch).map(d => { const s = stat(d.id), p = s.n ? Math.round(100 * s.ok / s.n) : null; return `<button class="ditem ${mode.k === 'one' && mode.v === d.id ? 'cur' : ''}" data-dmode="one|${d.id}" id="dr-${d.id}"><span>${esc(d.t)}</span><small>${s.n ? `${s.ok}/${s.n} · ${p}%` : 'new'}</small><i style="width:${p || 0}%"></i></button>`; }).join('')}</div>`).join('');
  }
  function modeLabel(m) { return m.k === 'mix' ? 'Mixed: every topic, weighted toward your weak spots' : m.k === 'ch' ? `${chShort(m.v)}: all drills` : (DRILLS.find(d => d.id === m.v) || {}).t; }

  App.tool({
    id: 'drills', title: 'Unlimited drills',
    render() {
      const tot = DRILLS.reduce((a, d) => { const s = stat(d.id); a.n += s.n; a.ok += s.ok; return a; }, { n: 0, ok: 0 });
      return `<div class="crumb">Study tool · ${DRILLS.length} drill types across all nine chapters · new questions every time</div><h1>Unlimited drills</h1>
        <p class="lede">Every question here is generated fresh: random relations, FD sets, schedules, logs and ER diagrams, checked instantly with a worked answer. Keep going until each one is automatic. Mixed mode leans toward the drills you get wrong.</p>
        <div class="row dtop"><button class="btn" data-dmode="mix|">🔀 Mixed</button><span class="dsum" data-dsum>All time: ${tot.ok}/${tot.n} correct</span><span class="dsess" data-dsess></span></div>
        <div class="dgrid"><nav class="dlist" data-dlist aria-label="Drill types"></nav><div class="dmain"><div class="dmode" data-dmodel></div><div class="dcard" data-dcard aria-live="polite"></div></div></div>
        <p class="refs">Keys: 1–7 pick an option · Enter checks, then Enter again for a new question.</p>`;
    },
    mount(page) {
      const pend = App._scrollTo && /^dr-(.+)/.exec(App._scrollTo);
      let mode = { k: 'mix', v: '' };
      if (pend) { const v = pend[1]; if (DRILLS.some(d => d.id === v)) mode = { k: 'one', v }; else if (DRILLS.some(d => d.ch === v)) mode = { k: 'ch', v }; }
      const list = $('[data-dlist]', page), card = $('[data-dcard]', page), ml = $('[data-dmodel]', page), sess = { n: 0, ok: 0, st: 0 };
      let cur = null, d = null, done = false, gen = 0;
      const drawList = () => { list.innerHTML = listHTML(mode); ml.innerHTML = `<b>${esc(modeLabel(mode))}</b>`; };
      const drawSess = () => { $('[data-dsess]', page).innerHTML = sess.n ? `This session: <b>${sess.ok}/${sess.n}</b>${sess.st > 1 ? ` · streak <b>${sess.st}</b> 🔥` : ''}` : ''; };
      async function next() {
        const my = ++gen; done = false; d = choose(mode);
        card.innerHTML = `<div class="dhead"><span class="tag g">${esc(chShort(d.ch))}</span><b>${esc(d.t)}</b></div><p class="refs">Generating…</p>`;
        let q; try { q = await d.g(); } catch (e) { console.error(e); card.innerHTML = `<p class="err">Could not build this question (${esc(e.message)}). The SQL drill needs an internet connection for its engine.</p><button class="btn" data-dnext>Try another ▶</button>`; return; }
        if (my !== gen || !q) { if (!q && my === gen) next(); return; }
        cur = q; const s = stat(d.id);
        let ans = '';
        if (q.type === 'mcq' || q.type === 'multi') ans = `<div class="opts dopts">${q.o.map((x, i) => `<button class="opt" data-di="${i}"><span class="k">${i + 1}</span><span>${x}</span></button>`).join('')}</div>${q.type === 'multi' ? '<div class="qmeta">Select all that apply, then Check.</div>' : ''}`;
        else if (q.type === 'num') ans = `<div class="row"><label>Your answer <input data-dnum type="text" inputmode="decimal" autocomplete="off" style="width:140px"></label></div>`;
        else if (q.type === 'match') ans = `<table class="t dmatch"><tbody>${q.rows.map((r, i) => `<tr><td>${esc(r)}</td><td><select data-dm="${i}"><option value="">choose…</option>${q.keys.map(k => `<option>${esc(k)}</option>`).join('')}</select></td><td data-dmr="${i}"></td></tr>`).join('')}</tbody></table>`;
        card.innerHTML = `<div class="dhead"><span class="tag g">${esc(chShort(d.ch))}</span><b>${esc(d.t)}</b>${s.st > 1 ? `<span class="tag">streak ${s.st}</span>` : ''}</div><div class="dq">${q.q}</div>${ans}
          <div class="row dbtns">${q.type === 'mcq' ? '' : '<button class="btn pri" data-dcheck>Check</button>'}<button class="btn" data-dnext>${q.type === 'mcq' ? 'Skip' : 'New question'} ▶</button></div><div class="dwhy" hidden></div>`;
        const inp = $('[data-dnum]', card); if (inp) inp.focus({ preventScroll: true });
      }
      function check(picked) {
        if (done || !cur) return; const q = cur; let ok = false;
        if (q.type === 'mcq') { ok = picked === q.a; $$('.opt', card).forEach((b, i) => { b.disabled = true; b.classList.toggle('right', i === q.a); b.classList.toggle('wrong', i === picked && !ok); }); }
        else if (q.type === 'multi') { const sel = $$('.opt', card).map((b, i) => b.classList.contains('sel') ? i : -1).filter(i => i >= 0); ok = sel.length === q.a.length && sel.every(i => q.a.includes(i)); $$('.opt', card).forEach((b, i) => { b.disabled = true; b.classList.remove('sel'); b.classList.toggle('right', q.a.includes(i)); b.classList.toggle('wrong', sel.includes(i) && !q.a.includes(i)); if (q.a.includes(i) && !sel.includes(i)) b.insertAdjacentHTML('beforeend', '<small class="missed">missed</small>'); }); }
        else if (q.type === 'num') { const raw = $('[data-dnum]', card).value.trim(); if (!raw) { $('[data-dnum]', card).focus(); return; } if (q.a === null) ok = /^null$/i.test(raw); else { const v = parseFloat(raw.replace(',', '.')); ok = !isNaN(v) && Math.abs(v - q.a) < 0.006 + (Number.isInteger(q.a) ? 0 : 0.005); } $('[data-dnum]', card).disabled = true; }
        else if (q.type === 'match') { const sel = $$('[data-dm]', card).map(s => s.value); if (sel.some(v => !v)) { App.toast('Choose an answer for every row'); return; } ok = sel.every((v, i) => v === q.a[i]); sel.forEach((v, i) => { const c = $(`[data-dmr="${i}"]`, card); c.innerHTML = v === q.a[i] ? '<b class="okt">✓</b>' : `<b class="badt">✗</b> ${esc(q.a[i])}`; $(`[data-dm="${i}"]`, card).disabled = true; }); }
        done = true; record(d.id, ok); sess.n++; if (ok) { sess.ok++; sess.st++; } else sess.st = 0;
        const shown = q.a === null ? 'NULL' : typeof q.a === 'number' && !Number.isInteger(q.a) ? q.a.toFixed(2) : q.a;
        const w = $('.dwhy', card); w.hidden = false; w.innerHTML = `<b class="${ok ? 'okt' : 'badt'}">${ok ? 'Correct.' : q.type === 'num' ? `Not quite: the answer is ${esc(shown)}.` : 'Not quite.'}</b>${q.why}`;
        const cb = $('[data-dcheck]', card); if (cb) cb.disabled = true; const nb = $('[data-dnext]', card); nb.textContent = 'Next question ▶'; nb.classList.add('pri'); nb.focus({ preventScroll: true });
        drawList(); drawSess();
      }
      page.addEventListener('click', e => {
        const m = e.target.closest('[data-dmode]'); if (m) { const [k, v] = m.dataset.dmode.split('|'); mode = { k, v }; drawList(); next(); return; }
        if (e.target.closest('[data-dnext]')) return next();
        if (e.target.closest('[data-dcheck]')) return check();
        const o = e.target.closest('.dcard .opt'); if (o && !o.disabled && cur) { if (cur.type === 'mcq') check(+o.dataset.di); else o.classList.toggle('sel'); }
      });
      page.addEventListener('keydown', e => {
        if (!$('[data-dcard]', page)) return;
        if (e.key === 'Enter') { if (e.target.closest('button,a') && !e.target.matches('[data-dnum]')) return; e.preventDefault(); if (done) next(); else if (cur && cur.type !== 'mcq') check(); }
        else if (/^[1-7]$/.test(e.key) && !e.target.closest('input,select,textarea') && cur && !done) { const o = $$('.dcard .opt', page)[+e.key - 1]; if (o) o.click(); }
      });
      drawList(); drawSess(); next();
    }
  });
  (function () { const t = App.tools.pop(), i = App.tools.findIndex(x => x.id === 'practice'); App.tools.splice(i >= 0 ? i : 1, 0, t); })();
})();
