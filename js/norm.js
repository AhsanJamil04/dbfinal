/* Normalization engine: closure, keys, NF checks (course + textbook definitions), decomposition, chase, instance checks */
(function () {
  const { esc, $, $$ } = App;

  /* ---------- parsing ---------- */
  function parseAttrs(text) {
    let t = String(text).trim(), name = 'R';
    const m = t.match(/^\s*([\w#$%]+)\s*\((.*)\)\s*$/s); if (m) { name = m[1]; t = m[2]; }
    let attrs;
    if (/,/.test(t)) attrs = t.split(',');
    else if (/\s/.test(t.trim())) attrs = t.split(/\s+/);
    else attrs = t.split('');
    attrs = attrs.map(a => a.trim()).filter(Boolean);
    if (!attrs.length) throw new Error('List the attributes of the relation, e.g. R(A, B, C, D).');
    const seen = new Set(); attrs.forEach(a => { if (seen.has(a.toLowerCase())) throw new Error(`Attribute ${a} is listed twice.`); seen.add(a.toLowerCase()); });
    return { name, attrs };
  }
  function parseDeps(text, attrs) {
    const find = tok => attrs.find(a => a.toLowerCase() === tok.toLowerCase());
    function side(s, line) {
      const raw = s.replace(/[(){}]/g, ' ').split(/[,\s]+/).filter(Boolean); const out = [];
      raw.forEach(tok => {
        const a = find(tok); if (a) { out.push(a); return; }
        const chars = tok.split(''); if (chars.every(c => find(c))) { chars.forEach(c => out.push(find(c))); return; }
        throw new Error(`"${tok}" in "${line.trim()}" is not an attribute of the relation.`);
      });
      return [...new Set(out)];
    }
    const fds = [], mvds = [];
    String(text).split(/\n|;/).map(l => l.replace(/--.*$/, '').trim()).filter(Boolean).forEach(line => {
      const mv = line.match(/^(.*?)(?:->>|→→|↠|-->>|=>>)(.*)$/);
      if (mv) {
        const l = side(mv[1], line); mv[2].split('|').forEach(part => { const r = side(part, line); if (r.length) mvds.push({ l, r }); });
        return;
      }
      const fd = line.match(/^(.*?)(?:->|→|=>)(.*)$/);
      if (!fd) throw new Error(`Cannot read "${line}". Write dependencies like  A, B -> C  or  A ->> B.`);
      const l = side(fd[1], line), r = side(fd[2], line);
      if (!l.length || !r.length) throw new Error(`"${line}" needs attributes on both sides.`);
      fds.push({ l, r });
    });
    return { fds, mvds };
  }

  /* ---------- core algorithms ---------- */
  const has = (S, X) => X.every(x => S.has(x));
  function closure(X, fds) {
    const S = new Set(X), trace = []; let changed = true;
    while (changed) {
      changed = false;
      for (const f of fds) {
        if (has(S, f.l)) { const add = f.r.filter(a => !S.has(a)); if (add.length) { add.forEach(a => S.add(a)); trace.push({ f, add }); changed = true; } }
      }
    }
    return { set: S, trace };
  }
  const order = (attrs, set) => attrs.filter(a => set.has ? set.has(a) : set.includes(a));
  function isSuper(X, rel, fds) { const c = closure(X, fds).set; return rel.every(a => c.has(a)); }
  function subsets(arr, k) { const out = []; (function rec(s, cur) { if (cur.length === k) { out.push(cur.slice()); return; } for (let i = s; i < arr.length; i++) { cur.push(arr[i]); rec(i + 1, cur); cur.pop(); } })(0, []); return out; }
  function candidateKeys(rel, fds) {
    const inR = new Set(), inL = new Set();
    fds.forEach(f => { f.r.forEach(a => inR.add(a)); f.l.forEach(a => inL.add(a)); });
    const core = rel.filter(a => !inR.has(a));
    const middle = rel.filter(a => inR.has(a) && inL.has(a));
    const keys = [];
    for (let k = 0; k <= middle.length; k++) {
      for (const s of subsets(middle, k)) {
        const X = core.concat(s);
        if (keys.some(K => K.every(a => X.includes(a)))) continue;
        if (isSuper(X, rel, fds)) keys.push(order(rel, X));
      }
      if (keys.length && k > 8) break;
    }
    return keys.length ? keys : [rel.slice()];
  }
  const split = fds => fds.flatMap(f => f.r.map(a => ({ l: f.l, r: [a] })));
  const showSet = X => X.length === 1 ? X[0] : `(${X.join(', ')})`;
  const fdText = f => `${showSet(f.l)} → ${f.r.join(', ')}`;

  /* ---------- analysis ---------- */
  function analyze(R, deps, pk) {
    const rel = R.attrs, fds = deps.fds, mvds = deps.mvds;
    const keys = candidateKeys(rel, fds);
    if (!pk || !pk.length) pk = keys[0];
    const pkOK = isSuper(pk, rel, fds);
    const nonPK = rel.filter(a => !pk.includes(a));
    const prime = new Set(keys.flat());
    const sf = split(fds).filter(f => !f.l.includes(f.r[0]));
    // course (primary key) view
    const partial = [];
    for (let k = 1; k < pk.length; k++) for (const X of subsets(pk, k)) {
      const c = closure(X, fds).set;
      nonPK.forEach(a => { if (c.has(a) && !partial.some(p => p.r[0] === a && p.l.every(x => X.includes(x)))) partial.push({ l: X, r: [a] }); });
    }
    const transitive = [];
    const lhss = []; fds.forEach(f => { if (!lhss.some(L => L.join() === f.l.join())) lhss.push(f.l); });
    lhss.forEach(Y => {
      if (Y.every(a => pk.includes(a)) || pk.every(a => Y.includes(a))) return;
      const c = closure(Y, fds).set;
      nonPK.forEach(a => { if (c.has(a) && !Y.includes(a)) transitive.push({ l: Y, r: [a] }); });
    });
    const bcnf = [];
    lhss.forEach(Y => { const c = closure(Y, fds).set; const dep = rel.filter(a => c.has(a) && !Y.includes(a)); if (dep.length && !isSuper(Y, rel, fds)) bcnf.push({ l: Y, r: dep }); });
    const mvdBad = mvds.filter(m => { const r = m.r.filter(a => !m.l.includes(a)); return r.length && m.l.concat(r).length < rel.length && !isSuper(m.l, rel, fds); });
    const c2 = !partial.length, c3 = c2 && !transitive.length, cB = c3 && !bcnf.length, c4 = cB && !mvdBad.length;
    // textbook general definitions
    const gPartial = [];
    keys.forEach(K => { for (let k = 1; k < K.length; k++) for (const X of subsets(K, k)) { const c = closure(X, fds).set; rel.filter(a => !prime.has(a) && c.has(a)).forEach(a => { if (!gPartial.some(p => p.r[0] === a)) gPartial.push({ l: X, r: [a] }); }); } });
    const g3bad = sf.filter(f => !isSuper(f.l, rel, fds) && !prime.has(f.r[0]));
    const g2 = !gPartial.length, g3 = g2 && !g3bad.length, gB = g3 && !bcnf.length;
    return { R, rel, fds, mvds, keys, pk, pkOK, nonPK, prime, partial, transitive, bcnf, mvdBad, course: { n1: true, n2: c2, n3: c3, nB: cB, n4: c4 }, general: { n2: g2, n3: g3, nB: gB, n4: gB && !mvdBad.length }, g3bad };
  }
  const nfName = c => c.n4 ? '4NF' : c.nB ? 'BCNF' : c.n3 ? '3NF' : c.n2 ? '2NF' : '1NF';

  /* ---------- decomposition (course method: remove partial, then transitive, then BCNF, then MVD) ---------- */
  function minimalKeyWithin(Y, rel, fds) { for (let k = 1; k <= Y.length; k++) for (const s of subsets(Y, k)) if (isSuper(s, rel, fds)) return s; return Y; }
  function decompose(A) {
    const fds = A.fds, all = A.rel; let rels = [{ attrs: all.slice(), key: A.pk.slice() }]; const steps = []; let n = 0;
    const tag = r => `R${++n}`;
    function find(rel, kind) {
      const R = rel.attrs, K = rel.key, nonkey = R.filter(a => !K.includes(a));
      if (kind === '2NF') {
        let best = null;
        for (let k = 1; k < K.length; k++) for (const Y of subsets(K, k)) { const c = closure(Y, fds).set; const D = nonkey.filter(a => c.has(a)); if (D.length && (!best || D.length > best.D.length)) best = { Y, D }; }
        return best;
      }
      if (kind === '3NF') {
        let best = null;
        const cands = []; fds.forEach(f => { const Y = f.l; if (Y.every(a => R.includes(a)) && !cands.some(c => c.join() === Y.join())) cands.push(Y); });
        cands.forEach(Y => { if (Y.every(a => K.includes(a)) || isSuper(Y, R, fds)) return; const c = closure(Y, fds).set; const D = nonkey.filter(a => c.has(a) && !Y.includes(a)); if (D.length && (!best || D.length > best.D.length)) best = { Y, D }; });
        return best;
      }
      if (kind === 'BCNF') {
        let best = null;
        const cands = []; fds.forEach(f => { const Y = f.l; if (Y.every(a => R.includes(a)) && !cands.some(c => c.join() === Y.join())) cands.push(Y); });
        cands.forEach(Y => { if (isSuper(Y, R, fds)) return; const c = closure(Y, fds).set; const D = R.filter(a => c.has(a) && !Y.includes(a)); if (D.length && (!best || D.length > best.D.length)) best = { Y, D }; });
        return best;
      }
      if (kind === '4NF') {
        for (const m of A.mvds) {
          if (!m.l.every(a => R.includes(a))) continue;
          const D = m.r.filter(a => R.includes(a) && !m.l.includes(a));
          if (!D.length || m.l.length + D.length >= R.length || isSuper(m.l, R, fds)) continue;
          return { Y: m.l, D, mvd: true };
        }
      }
      return null;
    }
    for (const kind of ['2NF', '3NF', 'BCNF', '4NF']) {
      let guard = 0, again = true;
      while (again && guard++ < 40) {
        again = false;
        for (let i = 0; i < rels.length; i++) {
          const rel = rels[i], v = find(rel, kind); if (!v) continue;
          const r2attrs = order(all, v.Y.concat(v.D));
          const r1attrs = rel.attrs.filter(a => !v.D.includes(a));
          const k2 = v.mvd ? candidateKeys(r2attrs, fds)[0] : minimalKeyWithin(v.Y, r2attrs, fds);
          let k1 = rel.key.filter(a => r1attrs.includes(a));
          if (!isSuper(k1, r1attrs, fds) || !k1.length) k1 = candidateKeys(r1attrs, fds)[0];
          const r1 = { attrs: r1attrs, key: k1 }, r2 = { attrs: r2attrs, key: k2 };
          const why = kind === '2NF' ? `<b>Non-full (partial) dependency</b>: ${esc(showSet(v.Y))} → ${esc(v.D.join(', '))}. ${esc(showSet(v.Y))} is only <i>part</i> of the key ${esc(showSet(rel.key))}, so ${esc(v.D.join(', '))} ${v.D.length > 1 ? 'are' : 'is'} not fully functionally dependent on the key.`
            : kind === '3NF' ? `<b>Transitive dependency</b>: ${esc(showSet(rel.key))} → ${esc(showSet(v.Y))} → ${esc(v.D.join(', '))}. ${esc(v.D.join(', '))} depend${v.D.length > 1 ? '' : 's'} on the key only <i>through</i> the non-key determinant ${esc(showSet(v.Y))}.`
              : kind === 'BCNF' ? `<b>Determinant that is not a candidate key</b>: ${esc(showSet(v.Y))} → ${esc(v.D.join(', '))}, but ${esc(showSet(v.Y))} does not determine all of ${esc(showSet(rel.attrs))}. BCNF requires every determinant to be a candidate key.`
                : `<b>Multivalued dependency</b>: ${esc(showSet(v.Y))} →→ ${esc(v.D.join(', '))}, and ${esc(showSet(v.Y))} is not a superkey. The MVD is not also an FD, so the relation is not in 4NF.`;
          steps.push({ kind, from: rel, Y: v.Y, D: v.D, r1, r2, why });
          rels.splice(i, 1, r1, r2); again = true; break;
        }
      }
    }
    // dependency preservation
    const lost = split(fds).filter(f => {
      let Z = new Set(f.l), ch = true;
      while (ch) { ch = false; for (const r of rels) { const c = closure([...Z].filter(a => r.attrs.includes(a)), fds).set; r.attrs.forEach(a => { if (c.has(a) && !Z.has(a)) { Z.add(a); ch = true; } }); } }
      return !Z.has(f.r[0]);
    });
    return { steps, rels, lost };
  }

  /* ---------- chase test for lossless join ---------- */
  function chase(rel, parts, fds) {
    const T = parts.map((p, i) => rel.map((a, j) => p.includes(a) ? 'a' + (j + 1) : 'b' + (i + 1) + (j + 1)));
    const trace = [];
    let changed = true, guard = 0;
    while (changed && guard++ < 50) {
      changed = false;
      for (const f of split(fds)) {
        const L = f.l.map(a => rel.indexOf(a)), j = rel.indexOf(f.r[0]);
        for (let x = 0; x < T.length; x++) for (let y = x + 1; y < T.length; y++) {
          if (L.every(c => T[x][c] === T[y][c]) && T[x][j] !== T[y][j]) {
            const keep = T[x][j][0] === 'a' ? T[x][j] : T[y][j][0] === 'a' ? T[y][j] : (T[x][j] < T[y][j] ? T[x][j] : T[y][j]);
            const drop = keep === T[x][j] ? T[y][j] : T[x][j];
            T.forEach(row => { if (row[j] === drop) row[j] = keep; });
            trace.push({ f, rows: [x, y], col: rel[j], keep, drop, snap: T.map(r => r.slice()) }); changed = true;
          }
        }
      }
    }
    const win = T.findIndex(r => r.every(v => v[0] === 'a'));
    return { T, trace, win };
  }

  /* ---------- rendering ---------- */
  function fdDiagram(A) {
    const groups = []; split(A.fds).forEach(f => { let g = groups.find(x => x.l.join() === f.l.join()); if (!g) groups.push(g = { l: f.l, r: [] }); if (!g.r.includes(f.r[0]) && !f.l.includes(f.r[0])) g.r.push(f.r[0]); });
    const deps = A.rel.filter(a => groups.some(g => g.r.includes(a)));
    const kind = (l, a) => {
      if (!A.pk.includes(a) && l.every(x => A.pk.includes(x)) && l.length < A.pk.length) return 'partial';
      if (!A.pk.includes(a) && !l.every(x => A.pk.includes(x)) && !A.pk.every(x => l.includes(x))) return 'trans';
      if (!isSuper(l, A.rel, A.fds)) return 'bcnf';
      return 'full';
    };
    const COL = { full: 'var(--ok)', partial: 'var(--amber)', trans: 'var(--coralink)', bcnf: 'var(--blue)' };
    const rowH = 46, H = Math.max(groups.length, deps.length) * rowH + 50, W = 660;
    const gy = i => 30 + i * rowH + (Math.max(groups.length, deps.length) - groups.length) * rowH / 2;
    const dy = i => 30 + i * rowH + (Math.max(groups.length, deps.length) - deps.length) * rowH / 2;
    let s = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="FD diagram"><defs>${Object.keys(COL).map(k => `<marker id="ar-${k}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10z" fill="${COL[k]}"/></marker>`).join('')}</defs>`;
    groups.forEach((g, i) => {
      const y = gy(i); g.r.forEach(a => { const j = deps.indexOf(a), k = kind(g.l, a), y2 = dy(j); s += `<path d="M232,${y} C340,${y} 360,${y2} 448,${y2}" fill="none" stroke="${COL[k]}" stroke-width="2.4" ${k === 'full' ? '' : 'stroke-dasharray="7 4"'} marker-end="url(#ar-${k})"/>`; });
    });
    groups.forEach((g, i) => { const y = gy(i), key = g.l.join() === A.pk.join(); s += `<rect x="20" y="${y - 16}" width="212" height="32" rx="6" fill="${key ? 'var(--gsoft)' : 'var(--panel)'}" stroke="var(--line)"/><text x="126" y="${y + 5}" text-anchor="middle" font-size="13.5" fill="var(--ink)" ${key ? 'font-weight="700" text-decoration="underline"' : ''}>${esc(g.l.join(', '))}</text>`; });
    deps.forEach((a, j) => { const y = dy(j); s += `<rect x="452" y="${y - 16}" width="186" height="32" rx="16" fill="var(--bg)" stroke="var(--line)"/><text x="545" y="${y + 5}" text-anchor="middle" font-size="13.5" fill="var(--ink)">${esc(a)}</text>`; });
    s += `<text x="20" y="${H - 10}" font-size="12" fill="var(--mute)">Determinants (left) → dependents (right). Underlined box = primary key.</text></svg>`;
    const legend = `<div class="row" style="font-size:13px;gap:14px"><span style="color:var(--ok)">━ full dependency on the key</span><span style="color:var(--amber)">╍ non-full (partial)</span><span style="color:var(--coralink)">╍ transitive</span><span style="color:var(--blue)">╍ determinant not a candidate key (BCNF)</span></div>`;
    return `<div class="svgbox">${s}</div>${legend}`;
  }
  const yes = b => b ? '<span class="okt">✓ yes</span>' : '<span class="badt">✗ no</span>';
  function nfHTML(A) {
    const c = A.course, g = A.general;
    let h = `<div class="stat"><div><b>${nfName(c)}</b><span>highest normal form (course definitions, primary key ${esc(showSet(A.pk))})</span></div><div><b>${A.keys.length}</b><span>candidate key${A.keys.length > 1 ? 's' : ''}: ${A.keys.map(k => esc(showSet(k))).join(' · ')}</span></div></div>`;
    if (!A.pkOK) h += `<div class="badbox">${esc(showSet(A.pk))} is not a key: its closure does not contain every attribute. Pick a candidate key as the primary key.</div>`;
    h += `<table class="sch" style="margin-bottom:12px"><thead><tr><th>Normal form</th><th>Satisfied?</th><th>Why</th></tr></thead><tbody>
      <tr><td>1NF</td><td>${yes(true)}</td><td style="white-space:normal">Assumed: every attribute holds one atomic value (no repeating groups).</td></tr>
      <tr><td>2NF</td><td>${yes(c.n2)}</td><td style="white-space:normal">${A.partial.length ? 'Non-full dependencies on the key: ' + A.partial.map(f => `<code>${esc(fdText(f))}</code>`).join(' ') : 'Every non-prime-key attribute is fully functionally dependent on the primary key.'}</td></tr>
      <tr><td>3NF</td><td>${yes(c.n3)}</td><td style="white-space:normal">${!c.n2 ? 'Not in 2NF, so not in 3NF. ' : ''}${A.transitive.length ? 'Transitive dependencies on the key: ' + A.transitive.map(f => `<code>${esc(fdText(f))}</code>`).join(' ') : (c.n2 ? 'No non-prime-key attribute is transitively dependent on the primary key.' : '')}</td></tr>
      <tr><td>BCNF</td><td>${yes(c.nB)}</td><td style="white-space:normal">${A.bcnf.length ? 'Determinants that are not candidate keys: ' + A.bcnf.map(f => `<code>${esc(fdText(f))}</code>`).join(' ') : 'Every determinant is a candidate key.'}</td></tr>
      <tr><td>4NF</td><td>${yes(c.n4)}</td><td style="white-space:normal">${A.mvds.length ? (A.mvdBad.length ? 'MVDs that are not FDs (determinant is not a key): ' + A.mvdBad.map(m => `<code>${esc(showSet(m.l))} →→ ${esc(m.r.join(', '))}</code>`).join(' ') : 'Every MVD is also an FD (its determinant is a key).') : 'No multivalued dependencies given.'}${!c.nB ? ' Must be in BCNF first.' : ''}</td></tr>
      </tbody></table>`;
    const diff = c.n2 !== g.n2 || c.n3 !== g.n3;
    h += `<details class="ex"${diff ? ' open' : ''}><summary>Textbook general definitions (all candidate keys)${diff ? ' — gives a different answer here' : ''}</summary>
      <p>Elmasri &amp; Navathe §14.4 define 2NF/3NF using <i>every</i> candidate key: a <b>prime</b> attribute belongs to <i>any</i> candidate key. Prime attributes here: ${[...A.prime].map(esc).join(', ') || '—'}.</p>
      <p>2NF ${yes(g.n2)} · 3NF ${yes(g.n3)} (every non-trivial X → A has X a superkey or A prime${A.g3bad.length ? '; violated by ' + A.g3bad.map(f => `<code>${esc(fdText(f))}</code>`).join(' ') : ''}) · BCNF ${yes(g.nB)}</p>
      ${diff ? `<div class="note">Your course (Week 7 slide 34) defines a non-prime-key attribute as one that is <b>not part of the primary key</b>, so 2NF/3NF are judged against the chosen primary key. Answer exam questions with the course definition and the key the question gives you.</div>` : ''}</details>`;
    return h;
  }
  function relLine(r) { return `${r.attrs.map(a => r.key.includes(a) ? `<u>${esc(a)}</u>` : esc(a)).join(', ')}`; }
  function decompHTML(A, uid) {
    const D = decompose(A);
    if (!D.steps.length) return `<div class="okbox">Nothing to decompose: ${esc(A.R.name)} is already in ${nfName(A.course)}${A.course.n4 ? '' : ' (no violations the algorithm can split on)'}.</div>`;
    const steps = D.steps.map((s, i) => ({
      t: `${s.kind}: split ${showSet(s.from.attrs)}`,
      h: `<p>${s.why}</p><p>Move the dependents into a new relation with the determinant as its key, and leave the determinant behind as the link:</p>
        <ul class="tight"><li><code>(${relLine(s.r2)})</code> — key ${esc(showSet(s.r2.key))}</li><li><code>(${relLine(s.r1)})</code> — key ${esc(showSet(s.r1.key))}</li></ul>
        <div class="why">Non-loss: the common attribute${s.Y.length > 1 ? 's' : ''} ${esc(showSet(s.Y))} ${s.Y.length > 1 ? 'are' : 'is'} a key of (${esc(s.r2.attrs.join(', '))}), so the natural join of the two pieces gives back exactly the original rows (Rissanen's first rule / Week 7 slide 41).</div>`
    }));
    const final = `<p><b>Result (${D.rels.length} relations):</b></p><ul class="tight">${D.rels.map((r, i) => `<li><code>R${i + 1}(${relLine(r)})</code></li>`).join('')}</ul>
      ${D.lost.length ? `<div class="trap">Dependency not preserved: ${D.lost.map(f => `<code>${esc(fdText(f))}</code>`).join(' ')} can no longer be checked inside a single relation. Rissanen's second rule fails, which is the price of BCNF here (3NF keeps it).</div>` : '<div class="okbox">All functional dependencies are preserved: each one can still be enforced inside a single relation.</div>'}`;
    steps.push({ t: 'Final schema and checks', h: final });
    return App.stepperHTML({ id: 'nd-' + uid, title: `Step-by-step decomposition of ${A.R.name}`, problem: `<p>Course method: remove non-full dependencies (→2NF), then transitive dependencies (→3NF), then determinants that are not candidate keys (→BCNF), then MVDs (→4NF). Underlined = key.</p>`, steps });
  }
  function closureHTML(A, X) {
    const r = closure(X, A.fds); const all = A.rel.every(a => r.set.has(a));
    return `<p><b>${esc(showSet(X))}<sup>+</sup></b> starts as {${esc(X.join(', '))}}.</p>
      ${r.trace.length ? `<ol class="tight">${r.trace.map(t => `<li>${esc(showSet(t.f.l))} ⊆ result, so apply <code>${esc(fdText(t.f))}</code> → add <b>${esc(t.add.join(', '))}</b></li>`).join('')}</ol>` : '<p>No dependency has its left side inside the set, so nothing is added.</p>'}
      <p>Result: <b>${esc(showSet(X))}<sup>+</sup> = {${esc(order(A.rel, r.set).join(', '))}}</b>. ${all ? `It contains every attribute, so ${esc(showSet(X))} is a <b>superkey</b>${A.keys.some(k => k.join() === order(A.rel, X).join()) ? ' and, being minimal, a <b>candidate key</b>' : ''}.` : 'It does not contain every attribute, so it is not a key.'}</p>`;
  }
  function chaseHTML(A, parts) {
    const r = chase(A.rel, parts, A.fds);
    const tbl = (T, hl) => `<table class="t"><thead><tr><th></th>${A.rel.map(a => `<th>${esc(a)}</th>`).join('')}</tr></thead><tbody>${T.map((row, i) => `<tr class="${hl === i ? 'hi' : ''}"><td><b>R${i + 1}</b></td>${row.map(v => `<td class="${v[0] === 'a' ? 'cellhi' : ''}">${v}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
    const init = chase(A.rel, parts, []).T;
    let h = `<p>Tableau: one row per relation; <b>a<sub>j</sub></b> where the relation has attribute j, <b>b<sub>ij</sub></b> otherwise. Then repeatedly apply each FD: rows that agree on the left side are made equal on the right side (prefer an <b>a</b>).</p><div class="scroll">${tbl(init)}</div>`;
    r.trace.forEach((t, i) => { h += `<p class="refs" style="margin-top:8px">Apply <code>${esc(fdText(t.f))}</code>: rows R${t.rows[0] + 1} and R${t.rows[1] + 1} agree on ${esc(t.f.l.join(', '))}, so ${t.drop} becomes ${t.keep} in column ${esc(t.col)}.</p>`; });
    h += `<p style="margin-top:8px"><b>Final tableau</b></p><div class="scroll">${tbl(r.T, r.win)}</div>`;
    h += r.win >= 0 ? `<div class="okbox">Row R${r.win + 1} is all <b>a</b>'s, so the decomposition is <b>non-loss</b> (lossless join).</div>` : `<div class="badbox">No row became all <b>a</b>'s, so the decomposition is <b>lossy</b>: joining the pieces can create spurious tuples.</div>`;
    if (parts.length === 2) { const com = parts[0].filter(a => parts[1].includes(a)); const k1 = com.length && isSuper(com, parts[0], A.fds), k2 = com.length && isSuper(com, parts[1], A.fds); h += `<div class="why">Quick rule for two pieces: common attributes R1 ∩ R2 = {${esc(com.join(', ')) || '∅'}}. ${com.length ? `${k1 ? 'It is a key of R1' : 'Not a key of R1'}; ${k2 ? 'it is a key of R2' : 'not a key of R2'}.` : 'Nothing in common, so the join is a Cartesian product.'} ${k1 || k2 ? 'At least one → non-loss.' : 'Neither → lossy.'}</div>`; }
    return h;
  }

  /* ---------- presets ---------- */
  const PRESETS = [
    { t: 'FIRST (Week 7): S#, STATUS, CITY, P#, QTY', R: 'FIRST(S#, STATUS, CITY, P#, QTY)', D: 'S#, P# -> QTY\nS# -> CITY\nCITY -> STATUS', pk: 'S#, P#' },
    { t: 'SECOND (Week 7): S#, CITY, STATUS', R: 'SECOND(S#, CITY, STATUS)', D: 'S# -> CITY\nCITY -> STATUS', pk: 'S#' },
    { t: 'TEACH (Week 7/8): two overlapping candidate keys', R: 'TEACH(Student, Course, Instructor)', D: 'Student, Course -> Instructor\nInstructor -> Course', pk: 'Student, Course' },
    { t: 'TEACH with (Student, Instructor) as primary key', R: 'TEACH(Student, Course, Instructor)', D: 'Student, Course -> Instructor\nInstructor -> Course', pk: 'Student, Instructor' },
    { t: 'CUSTOMER (Worksheet 7 Q2 / solutions Q3)', R: 'CUSTOMER(CustomerID, Name, Street, City, State, Zip, Phone)', D: 'CustomerID -> Name\nName -> Street, City, State, Zip, Phone\nZip -> City, State', pk: 'CustomerID' },
    { t: 'EMPLOYEE with offices (solutions Q4)', R: 'EMPLOYEE(Name, ProjectName, TaskId, Office, Floor, PhoneExt)', D: 'Name -> Office\nOffice -> Floor, PhoneExt\nName ->> ProjectName\nName ->> TaskId', pk: 'Name, ProjectName, TaskId' },
    { t: 'Tutoring relation (solutions Q1 / Worksheet 7 Q1)', R: 'R(StudentName, YearOfBirth, Course, Instructor, TuitionFees)', D: 'StudentName -> YearOfBirth\nStudentName, Course -> Instructor\nInstructor -> TuitionFees\nInstructor -> Course', pk: 'StudentName, Course' },
    { t: 'R(A, B, C) with B -> C (solutions Q2)', R: 'R(A, B, C)', D: 'A, B -> C\nB -> C', pk: 'A, B' },
    { t: 'Quiz 6: R(A, B, C, D), (A,B) -> C, A -> D', R: 'R(A, B, C, D)', D: 'A, B -> C\nA -> D', pk: 'A, B' },
    { t: 'Quiz 6 Q4: ENROLLMENT', R: 'ENROLLMENT(StudentID, CourseID, StudentName, Grade)', D: 'StudentID -> StudentName\nStudentID, CourseID -> Grade', pk: 'StudentID, CourseID' },
    { t: 'Quiz 6 Q5: EMPLOYEE(EmpID, EmpName, DeptID, DeptName)', R: 'EMPLOYEE(EmpID, EmpName, DeptID, DeptName)', D: 'EmpID -> EmpName, DeptID   -- EmpID is the primary key\nDeptID -> DeptName', pk: 'EmpID' },
    { t: 'CAR_SALE (Worksheet 8 Q3): is it in BCNF?', R: 'CAR_SALE(Car#, Date_sold, Salesman#, Commission%, Discount_amt)', D: 'Car#, Salesman# -> Date_sold\nDate_sold -> Discount_amt\nSalesman# -> Commission%', pk: 'Car#, Salesman#' },
    { t: 'Emp with phones and beers (Worksheet 8 Q2, MVDs)', R: 'Emp(name, address, phoneNumbers, beersLiked)', D: 'name -> address\nname ->> phoneNumbers | beersLiked', pk: 'name, phoneNumbers, beersLiked' },
    { t: 'SCH (Week 8): Student →→ Courses | Hobbies', R: 'SCH(Student, Courses, Hobbies)', D: 'Student ->> Courses | Hobbies', pk: 'Student, Courses, Hobbies' },
    { t: 'Contact (Week 8 denormalization)', R: 'Contact(Name, Street, Zip, City, Province)', D: 'Name -> Street, Zip\nZip -> City, Province', pk: 'Name' },
    { t: 'Letters: R(A, B, C, D, E)', R: 'R(A, B, C, D, E)', D: 'A -> B\nB, C -> D\nD -> A', pk: '' }
  ];

  function labHTML(id, pi) {
    const p = PRESETS[pi || 0];
    return `<div class="lab" id="${id}" data-normlab><div class="lh"><span class="tag">Live lab</span><b>Normalization workbench</b></div>
      <div class="row"><label for="${id}-pre">Example</label><select id="${id}-pre">${PRESETS.map((x, i) => `<option value="${i}" ${i === (pi || 0) ? 'selected' : ''}>${esc(x.t)}</option>`).join('')}</select></div>
      <div class="grid2"><div><label for="${id}-r" class="refs">Relation schema</label><input type="text" id="${id}-r" style="width:100%" value="${esc(p.R)}" spellcheck="false">
      <label for="${id}-d" class="refs" style="display:block;margin-top:8px">Dependencies, one per line: <code>A, B -&gt; C</code> (FD) or <code>A -&gt;&gt; B</code> (MVD)</label><textarea id="${id}-d" rows="5" spellcheck="false">${esc(p.D)}</textarea></div>
      <div><label for="${id}-pk" class="refs">Primary key (blank = first candidate key)</label><input type="text" id="${id}-pk" style="width:100%" value="${esc(p.pk)}" spellcheck="false">
      <label for="${id}-x" class="refs" style="display:block;margin-top:8px">Closure of attribute set X</label><div class="row"><input type="text" id="${id}-x" style="flex:1" placeholder="e.g. S#" spellcheck="false"><button class="btn" data-clo>Compute X⁺</button></div>
      <label for="${id}-dc" class="refs" style="display:block;margin-top:4px">Test your own decomposition (one relation per line)</label><textarea id="${id}-dc" rows="2" spellcheck="false" placeholder="R1(S#, P#, QTY)&#10;R2(S#, CITY, STATUS)"></textarea><button class="btn sm" data-chase style="margin-top:6px">Is it non-loss? (chase test)</button></div></div>
      <div class="row" style="margin-top:10px"><button class="btn pri" data-go>Analyze ▶</button><span class="refs">Finds candidate keys, classifies every dependency, checks 1NF→4NF and decomposes step by step.</span></div>
      <div class="out" aria-live="polite"></div></div>`;
  }
  let uidc = 0;
  function labMount(root) {
    $$('[data-normlab]', root).forEach(el => {
      if (el.dataset.mounted) return; el.dataset.mounted = 1;
      const id = el.id, g = s => $('#' + CSS.escape(id + s), el), out = $('.out', el);
      function read() {
        const R = parseAttrs(g('-r').value), deps = parseDeps(g('-d').value, R.attrs);
        const pkTxt = g('-pk').value.trim(); let pk = null;
        if (pkTxt) pk = parseDeps('x->' + pkTxt.replace(/^\(|\)$/g, ''), R.attrs.concat(['x'])).fds[0].r;
        return analyze(R, deps, pk);
      }
      function go() {
        try {
          const A = read(); const u = ++uidc;
          out.innerHTML = `<div data-tabs><div class="tabs"><button data-k="nf">Normal forms</button><button data-k="dg">FD diagram</button><button data-k="kc">Keys &amp; closures</button><button data-k="dc">Decompose</button></div>
            <div data-pane="nf">${nfHTML(A)}</div><div data-pane="dg">${A.fds.length ? fdDiagram(A) : '<p class="refs">No functional dependencies to draw.</p>'}${A.mvds.length ? `<p class="refs">MVDs: ${A.mvds.map(m => `<code>${esc(showSet(m.l))} →→ ${esc(m.r.join(', '))}</code>`).join(' ')}</p>` : ''}</div>
            <div data-pane="kc"><p>Candidate keys: ${A.keys.map(k => `<b>${esc(showSet(k))}</b>`).join(', ')}. Prime attributes (in some candidate key): ${[...A.prime].map(esc).join(', ')}.</p>${A.keys.map(k => `<div class="panel">${closureHTML(A, k)}</div>`).join('')}
              <p class="refs">Attributes that never appear on a right-hand side must be in every key; attributes that appear only on right-hand sides are never in a key. The search tries the smallest sets first and skips supersets of keys already found.</p></div>
            <div data-pane="dc">${decompHTML(A, u)}</div></div>`;
          App.tabsMount(out); App.stepperMount(out);
        } catch (e) { out.innerHTML = `<p class="err">⚠ ${esc(e.message)}</p>`; }
      }
      g('-pre').addEventListener('change', () => { const p = PRESETS[+g('-pre').value]; g('-r').value = p.R; g('-d').value = p.D; g('-pk').value = p.pk; g('-x').value = ''; g('-dc').value = ''; go(); });
      $('[data-go]', el).addEventListener('click', go);
      $('[data-clo]', el).addEventListener('click', () => { try { const A = read(); const X = parseDeps('x->' + (g('-x').value.trim() || A.pk.join(',')), A.rel.concat(['x'])).fds[0].r; out.innerHTML = `<div class="panel">${closureHTML(A, X)}</div>`; } catch (e) { out.innerHTML = `<p class="err">⚠ ${esc(e.message)}</p>`; } });
      $('[data-chase]', el).addEventListener('click', () => {
        try {
          const A = read(); const lines = g('-dc').value.split('\n').map(s => s.trim()).filter(Boolean);
          if (lines.length < 2) throw new Error('Enter at least two relations, one per line, e.g. R1(S#, P#, QTY).');
          const parts = lines.map(l => { const p = parseAttrs(l); return p.attrs.map(a => { const m = A.rel.find(x => x.toLowerCase() === a.toLowerCase()); if (!m) throw new Error(`${a} is not an attribute of ${A.R.name}.`); return m; }); });
          const miss = A.rel.filter(a => !parts.some(p => p.includes(a)));
          out.innerHTML = (miss.length ? `<div class="badbox">Attribute${miss.length > 1 ? 's' : ''} ${esc(miss.join(', '))} ${miss.length > 1 ? 'are' : 'is'} in no relation: information is lost before we even test the join.</div>` : '') + chaseHTML(A, parts);
        } catch (e) { out.innerHTML = `<p class="err">⚠ ${esc(e.message)}</p>`; }
      });
      [g('-r'), g('-pk'), g('-x')].forEach(inp => inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); inp === g('-x') ? $('[data-clo]', el).click() : go(); } }));
      g('-d').addEventListener('keydown', e => { if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') { e.preventDefault(); go(); } });
      go();
    });
  }

  /* ---------- instance checker: does an FD / MVD hold in this data? ---------- */
  const INST = [
    { t: 'FIRST (Week 7 slide 18)', csv: 'S#,STATUS,CITY,P#,QTY\nS1,20,London,P1,300\nS1,20,London,P2,200\nS1,20,London,P3,400\nS1,20,London,P4,200\nS1,20,London,P5,100\nS1,20,London,P6,100\nS2,10,Paris,P1,300\nS2,10,Paris,P2,400\nS3,10,Paris,P3,200\nS4,20,London,P2,200\nS4,20,London,P4,300\nS4,20,London,P5,400' },
    { t: 'Quiz 6: R(A, B, C, D) with missing values', csv: 'A,B,C,D\na1,b1,c1,d1\na1,b2,c2,?\n?,b1,c1,d3\na4,b1,c4,d4' },
    { t: 'Tutoring instance (Worksheet 7)', csv: 'StudentName,YearOfBirth,Course,Instructor,TuitionFees\nHarry,2005,Math,Ritu,$25\nEllen,2008,Physics,Dan,$35\nAnsh,2005,English,Larry,$40\nGloria,2006,Math,Ritu,$25\nHarry,2005,Computer Science,Christie,$30' },
    { t: 'EMPLOYEE with offices (solutions Q4)', csv: 'Name,ProjectName,TaskId,Office,Floor,PhoneExt\nBill Mazer,ERS,T1,400,4,1400\nBill Mazer,ERS,T2,400,4,1400\nBill Mazer,MUTMRS,T1,400,4,1400\nBill Mazer,MUTMRS,T2,400,4,1400\nSusan Mensah,ERS,T33,442,4,1442\nSusan Mensah,MUTMRS,T33,442,4,1442\nSusan Mensah,HR,T33,442,4,1442\nEdlum Putter,ERS,T2,588,5,1588' },
    { t: 'SCH (Week 8): Student, Courses, Hobbies', csv: 'Student,Courses,Hobbies\nJin,DBMS,Tennis\nJin,DBMS,Cooking\nJin,OS,Tennis\nJin,OS,Cooking\nHabib,C++,Reading\nHabib,C++,Surfing\nHabib,Networking,Reading\nHabib,Networking,Surfing\nHabib,CA,Reading\nHabib,CA,Surfing' },
    { t: 'Emp (Worksheet 8 Q2a)', csv: 'name,address,phoneNumbers,beersLiked\nHarry,50 Stone Wall,519 999 8888,Brahma\nHarry,50 Stone Wall,519 999 8888,Heineken\nHarry,50 Stone Wall,519 999 8888,Coors Light\nHarry,50 Stone Wall,647 999 2233,Brahma\nHarry,50 Stone Wall,647 999 2233,Heineken\nHarry,50 Stone Wall,647 999 2233,Coors Light\nAnsh,3550 Mississauga Road,647 000 1111,Brahma\nAnsh,3550 Mississauga Road,416 321 4133,Brahma' }
  ];
  function parseCSV(s) { const lines = s.split('\n').map(l => l.trim()).filter(Boolean); return { cols: lines[0].split(',').map(x => x.trim()), rows: lines.slice(1).map(l => l.split(',').map(x => x.trim())) }; }
  function fdHolds(T, X, Y) {
    const xi = X.map(a => T.cols.indexOf(a)), yi = Y.map(a => T.cols.indexOf(a)), seen = {}; const bad = [];
    T.rows.forEach((r, i) => { const k = xi.map(j => r[j]).join('\u0001'); if (k in seen) { const o = T.rows[seen[k]]; if (yi.some(j => o[j] !== r[j])) bad.push([seen[k], i]); } else seen[k] = i; });
    return bad;
  }
  function mvdHolds(T, X, Y) {
    const xi = X.map(a => T.cols.indexOf(a)), yi = Y.map(a => T.cols.indexOf(a)).filter(j => !xi.includes(j)), zi = T.cols.map((_, j) => j).filter(j => !xi.includes(j) && !yi.includes(j));
    const key = r => xi.map(j => r[j]).join('\u0001'), set = new Set(T.rows.map(r => r.join('\u0001')));
    for (let a = 0; a < T.rows.length; a++) for (let b = 0; b < T.rows.length; b++) {
      const t1 = T.rows[a], t2 = T.rows[b]; if (key(t1) !== key(t2)) continue;
      const t3 = T.cols.map((_, j) => xi.includes(j) || yi.includes(j) ? t1[j] : t2[j]);
      if (!set.has(t3.join('\u0001'))) return { a, b, t3 };
    }
    return null;
  }
  function instHTML(id) {
    return `<div class="lab" id="${id}" data-fdinst><div class="lh"><span class="tag">Live lab</span><b>Does this dependency hold in the data?</b></div>
      <div class="row"><label for="${id}-pre">Instance</label><select id="${id}-pre">${INST.map((x, i) => `<option value="${i}">${esc(x.t)}</option>`).join('')}</select><button class="btn sm" data-edit>Edit data</button></div>
      <textarea id="${id}-csv" rows="6" spellcheck="false" hidden aria-label="Instance as CSV"></textarea>
      <div data-tbl></div>
      <div class="grid2" style="margin-top:8px"><div><div class="refs">Left side X (determinant)</div><div class="chips" data-x></div></div><div><div class="refs">Right side Y (dependent)</div><div class="chips" data-y></div></div></div>
      <div class="row"><button class="btn pri" data-fd>Check X → Y</button><button class="btn" data-mvd>Check X →→ Y</button><button class="btn" data-all>List FDs that hold (1-attribute left side)</button></div>
      <div class="out" aria-live="polite"></div>
      <p class="refs">An instance can only <b>disprove</b> a dependency. A dependency that holds in these rows might still fail for future rows; real FDs come from the business rules (Week 7 slide 24).</p></div>`;
  }
  function instMount(root) {
    $$('[data-fdinst]', root).forEach(el => {
      if (el.dataset.mounted) return; el.dataset.mounted = 1;
      const id = el.id, pre = $('#' + CSS.escape(id + '-pre'), el), ta = $('#' + CSS.escape(id + '-csv'), el), out = $('.out', el), tb = $('[data-tbl]', el);
      let T = null, X = [], Y = [];
      function load() { T = parseCSV(ta.value); X = X.filter(a => T.cols.includes(a)); Y = Y.filter(a => T.cols.includes(a)); draw(); }
      function chips(box, sel) { box.innerHTML = T.cols.map(c => `<button class="${sel.includes(c) ? 'on' : ''}" data-c="${esc(c)}">${esc(c)}</button>`).join(''); }
      function draw(bad) { tb.innerHTML = `<div class="scroll">${App.relHTML({ cols: T.cols, rows: T.rows }, { cap: '', rowCls: i => bad && bad.includes(i) ? 'bad' : '' })}</div>`; chips($('[data-x]', el), X); chips($('[data-y]', el), Y); }
      pre.addEventListener('change', () => { ta.value = INST[+pre.value].csv; X = []; Y = []; load(); out.innerHTML = ''; });
      $('[data-edit]', el).addEventListener('click', () => { ta.hidden = !ta.hidden; if (!ta.hidden) ta.focus(); });
      ta.addEventListener('input', () => { try { load(); } catch (e) { } });
      $('[data-x]', el).addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const c = b.dataset.c; X = X.includes(c) ? X.filter(x => x !== c) : X.concat(c); draw(); });
      $('[data-y]', el).addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const c = b.dataset.c; Y = Y.includes(c) ? Y.filter(x => x !== c) : Y.concat(c); draw(); });
      $('[data-fd]', el).addEventListener('click', () => {
        if (!X.length || !Y.length) { out.innerHTML = '<p class="badt">Pick at least one attribute on each side.</p>'; return; }
        const bad = fdHolds(T, X, Y);
        if (!bad.length) { draw(); out.innerHTML = `<div class="okbox"><b>${esc(showSet(X))} → ${esc(Y.join(', '))}</b> is not violated: every pair of rows that agrees on ${esc(X.join(', '))} also agrees on ${esc(Y.join(', '))}.</div>`; return; }
        const [a, b] = bad[0]; draw([a, b]);
        out.innerHTML = `<div class="badbox"><b>${esc(showSet(X))} → ${esc(Y.join(', '))}</b> does not hold. Rows ${a + 1} and ${b + 1} (highlighted) agree on ${esc(X.join(', '))} = ${esc(X.map(x => T.rows[a][T.cols.indexOf(x)]).join(', '))} but differ on ${esc(Y.join(', '))}.${bad.length > 1 ? ` (${bad.length} violating pairs in total.)` : ''}</div>`;
      });
      $('[data-mvd]', el).addEventListener('click', () => {
        if (!X.length || !Y.length) { out.innerHTML = '<p class="badt">Pick at least one attribute on each side.</p>'; return; }
        const r = mvdHolds(T, X, Y);
        if (!r) { draw(); out.innerHTML = `<div class="okbox"><b>${esc(showSet(X))} →→ ${esc(Y.join(', '))}</b> holds here: for every ${esc(X.join(', '))} value, each ${esc(Y.join(', '))} value appears with every combination of the remaining attributes (they are independent).</div>`; return; }
        draw([r.a, r.b]);
        out.innerHTML = `<div class="badbox"><b>${esc(showSet(X))} →→ ${esc(Y.join(', '))}</b> fails. Rows ${r.a + 1} and ${r.b + 1} agree on ${esc(X.join(', '))}, so the "swapped" row <code>${esc(r.t3.join(' | '))}</code> must also exist, but it does not.</div>`;
      });
      $('[data-all]', el).addEventListener('click', () => {
        draw(); const res = [];
        T.cols.forEach(a => { const rhs = T.cols.filter(b => b !== a && !fdHolds(T, [a], [b]).length); if (rhs.length) res.push(`<li><code>${esc(a)} → ${esc(rhs.join(', '))}</code></li>`); });
        out.innerHTML = res.length ? `<p>Not violated by these ${T.rows.length} rows:</p><ul class="tight">${res.join('')}</ul><div class="trap">Some of these hold only by coincidence in a small sample (for example YearOfBirth → StudentName can look true). Only the business rules tell you which FDs really hold.</div>` : '<p>No single-attribute FD holds in this instance.</p>';
      });
      ta.value = INST[0].csv; load();
    });
  }

  App.NORM = { parseAttrs, parseDeps, closure, candidateKeys, analyze, decompose, chase, nfName, PRESETS };
  App.NormLab = { html: labHTML, mount: labMount };
  App.FDinst = { html: instHTML, mount: instMount };
})();
