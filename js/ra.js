/* Relational algebra engine: parser + set-semantics evaluator with per-node trace */
(function () {
  const { esc } = App;
  /* ---------- course datasets (shared with SQL playground) ---------- */
  const D = {};
  D.movies = {
    label: 'Movies DB (Week 2 slides, Quiz 2)',
    rels: {
      Movies: { cols: ['mID', 'title', 'director', 'year', 'length'], pk: ['mID'], rows: [[1, 'Shining', 'Kubrick', 1980, 146], [2, 'Player', 'Altman', 1992, 146], [3, 'Chinatown', 'Polaski', 1974, 131], [4, 'Repulsion', 'Polaski', 1965, 143], [5, 'Star Wars IV', 'Lucas', 1977, 126], [6, 'American Graffiti', 'Lucas', 1973, 110], [7, 'Full Metal Jacket', 'Kubrick', 1987, 156]] },
      Artists: { cols: ['aID', 'aName', 'nationality'], pk: ['aID'], rows: [[1, 'Nicholson', 'American'], [2, 'Ford', 'American'], [3, 'Stone', 'British'], [4, 'Fisher', 'American']] },
      Roles: { cols: ['mID', 'aID', 'character'], pk: ['mID', 'aID'], rows: [[1, 1, 'Jack Torrance'], [3, 1, 'Jake Gittes'], [1, 3, 'Delbert Grady'], [5, 2, 'Han Solo'], [6, 2, 'Bob Falfa'], [5, 4, 'Princess Leia Organa']] }
    }
  };
  D.moviesDiv = {
    label: 'Movies DB, division instance (Week 3 Part I, slide 2)',
    rels: {
      Movies: { cols: ['mID', 'title', 'director', 'year', 'length'], pk: ['mID'], rows: [[1, 'Shining', 'Kubrick', 1980, 146], [3, 'Chinatown', 'Polaski', 1974, 131], [5, 'Star Wars IV', 'Lucas', 1977, 126], [6, 'American Graffiti', 'Lucas', 1973, 110]] },
      Artists: { cols: ['aID', 'aName', 'nationality'], pk: ['aID'], rows: [[1, 'Nicholson', 'American'], [2, 'Ford', 'American'], [3, 'Stone', 'British'], [4, 'Fisher', 'American'], [5, 'Bachchan', 'Indian']] },
      Roles: { cols: ['mID', 'aID', 'character'], pk: ['mID', 'aID'], rows: [[1, 1, 'Jack Torrance'], [3, 1, 'Jake Gittes'], [1, 3, 'Delbert Grady'], [5, 1, 'Han Solo'], [6, 1, 'Bob Falfa'], [5, 4, 'Princess Leia Organa']] }
    }
  };
  D.sp = {
    label: 'S-P-SP suppliers DB (Lab 1/2, Worksheet 4)',
    rels: {
      S: { cols: ['sno', 'sname', 'status', 'city'], pk: ['sno'], rows: [['S1', 'SMITH', 20, 'LONDON'], ['S2', 'JONES', 10, 'PARIS'], ['S3', 'BLAKE', 30, 'PARIS'], ['S4', 'CLARK', 20, 'LONDON'], ['S5', 'ADAMS', 30, 'ATHENS'], ['S6', 'HENRY', 12, 'GUELPH']] },
      P: { cols: ['pno', 'pname', 'color', 'weight', 'city'], pk: ['pno'], rows: [['P1', 'NUT', 'RED', 12, 'LONDON'], ['P2', 'BOLT', 'GREEN', 17, 'PARIS'], ['P3', 'SCREW', 'BLUE', 17, 'ROME'], ['P4', 'SCREW', 'RED', 14, 'LONDON'], ['P5', 'CAN', 'BLUE', 12, 'PARIS'], ['P6', 'COG', 'RED', 19, 'LONDON']] },
      SP: { cols: ['sno', 'pno', 'qty'], pk: ['sno', 'pno'], rows: [['S1', 'P1', 200], ['S2', 'P3', 400], ['S2', 'P5', 100], ['S3', 'P3', 200], ['S3', 'P4', 500], ['S4', 'P6', 300], ['S5', 'P2', 200], ['S5', 'P5', 500], ['S5', 'P6', 200], ['S5', 'P1', 100], ['S5', 'P3', 200], ['S5', 'P4', 800]] }
    }
  };
  D.quiz = {
    label: 'Quiz 2 & Quiz 4 small tables',
    rels: {
      Rel1: { cols: ['A', 'C'], rows: [[3, 3], [6, 4], [2, 3], [7, 5]] },
      Rel2: { cols: ['B', 'C', 'D'], rows: [[5, 1, 6], [1, 5, 9], [2, 3, 8]] },
      R: { cols: ['A', 'B', 'C'], rows: [['a1', 'b1', 'c1'], ['a1', 'b1', 'c2'], ['a1', 'b1', 'c3'], ['a1', 'b2', 'c2'], ['a1', 'b2', 'c3'], ['a2', 'b1', 'c1'], ['a2', 'b2', 'c2'], ['a3', 'b2', 'c2'], ['a3', 'b2', 'c3']] },
      Cs: { cols: ['C'], rows: [['c1'], ['c2'], ['c3']] },
      One: { cols: ['x', 'y', 'z'], rows: [[4, 7, 8], [4, 11, 5], [4, 11, 2], [6, 11, 5], [0, 3, 6], [1, 3, 6], [1, 3, 6], [1, 3, 5], [5, 5, 2], [5, 2, 5]] },
      Two: { cols: ['x', 'y'], rows: [[1, 3], [4, 11], [4, 11], [5, 5]] }
    }
  };
  App.DATA = D;

  /* ---------- relation helpers ---------- */
  // internal relation: {name, cols:[{n,q}], rows}
  const key = r => JSON.stringify(r);
  function dedup(rows) { const s = new Set(), o = []; for (const r of rows) { const k = key(r); if (!s.has(k)) { s.add(k); o.push(r); } } return o; }
  function fromBase(name, b) { return { name, cols: b.cols.map(n => ({ n, q: name })), rows: dedup(b.rows.map(r => r.slice())) }; }
  function colLabel(rel, i) {
    const c = rel.cols[i]; const dup = rel.cols.filter(x => x.n.toLowerCase() === c.n.toLowerCase()).length > 1;
    return dup && c.q ? c.q + '.' + c.n : c.n;
  }
  function findCol(rel, ref) {
    const parts = ref.split('.'); let q = null, n = ref;
    if (parts.length === 2) { q = parts[0].toLowerCase(); n = parts[1]; }
    const hits = [];
    rel.cols.forEach((c, i) => { if (c.n.toLowerCase() === n.toLowerCase() && (!q || (c.q && c.q.toLowerCase() === q))) hits.push(i); });
    if (!hits.length) throw new Error(`Unknown attribute "${ref}". Available: ${rel.cols.map((_, i) => colLabel(rel, i)).join(', ')}`);
    if (hits.length > 1) throw new Error(`Attribute "${ref}" is ambiguous here (${hits.map(i => colLabel(rel, i)).join(', ')}). Qualify it, e.g. ${hits.map(i => (rel.cols[i].q || 'R') + '.' + rel.cols[i].n)[0]}, or rename with ρ.`);
    return hits[0];
  }
  function toPublic(rel, name) { return { name: name || rel.name || '', cols: rel.cols.map((_, i) => colLabel(rel, i)), rows: rel.rows }; }

  /* ---------- tokenizer ---------- */
  const SYM = [':=', '<=', '>=', '<>', '!=', '≤', '≥', '≠', '=', '<', '>', '(', ')', '[', ']', ',', ';', 'σ', 'π', 'Π', '∏', 'ρ', '⋈', '⨝', '∞', '×', '÷', '∪', '∩', '−', '-', '⟕', '⟖', '⟗', '∧', '∨', '¬', '*', '/'];
  function tokenize(src) {
    src = src.replace(/[‘’′]/g, "'").replace(/[“”]/g, '"');
    const t = []; let i = 0;
    while (i < src.length) {
      const c = src[i];
      if (/\s/.test(c)) { if (c === '\n') t.push({ k: 'nl' }); i++; continue; }
      if (c === '-' && src[i + 1] === '-') { while (i < src.length && src[i] !== '\n') i++; continue; }
      if (c === "'" || c === '"') { let j = i + 1; while (j < src.length && src[j] !== c) j++; if (j >= src.length) throw new Error('Unclosed quote'); t.push({ k: 'str', v: src.slice(i + 1, j) }); i = j + 1; continue; }
      if (/[0-9]/.test(c)) { let j = i; while (j < src.length && /[0-9.]/.test(src[j])) j++; t.push({ k: 'num', v: parseFloat(src.slice(i, j)) }); i = j; continue; }
      if (/[A-Za-z_#]/.test(c)) { let j = i; while (j < src.length && /[A-Za-z0-9_#.]/.test(src[j])) j++; t.push({ k: 'id', v: src.slice(i, j) }); i = j; continue; }
      const s = SYM.find(x => src.startsWith(x, i));
      if (s) { t.push({ k: 'sym', v: s }); i += s.length; continue; }
      throw new Error(`Unexpected character "${c}"`);
    }
    return t;
  }

  /* ---------- parser ---------- */
  const KW = { sigma: 'σ', select: 'σ', pi: 'π', project: 'π', rho: 'ρ', rename: 'ρ', join: '⋈', natjoin: '⋈', cross: '×', times: '×', divide: '÷', divideby: '÷', union: '∪', intersect: '∩', minus: '−', except: '−', ljoin: '⟕', rjoin: '⟖', fjoin: '⟗' };
  function parseProgram(src) {
    const toks = tokenize(src); let p = 0;
    const peek = () => toks[p], next = () => toks[p++];
    const isSym = (v) => { const t = peek(); return t && ((t.k === 'sym' && norm(t.v) === v) || (t.k === 'id' && KW[t.v.toLowerCase()] === v)); };
    function norm(v) { return ({ 'Π': 'π', '∏': 'π', '⨝': '⋈', '∞': '⋈', '-': '−', '≤': '<=', '≥': '>=', '≠': '<>', '!=': '<>', '*': '⋈', '/': '÷' })[v] || v; }
    function expect(v) { if (!isSym(v)) { const t = peek(); throw new Error(`Expected "${v}" but found ${t ? '"' + (t.v || t.k) + '"' : 'end of input'}`); } return next(); }
    function skipNl() { while (peek() && (peek().k === 'nl' || (peek().k === 'sym' && peek().v === ';'))) p++; }
    const stmts = [];
    skipNl();
    while (peek()) {
      let name = null;
      if (peek().k === 'id' && toks[p + 1] && toks[p + 1].k === 'sym' && toks[p + 1].v === ':=') { name = next().v; next(); }
      else if (peek().k === 'id' && toks[p + 1] && toks[p + 1].k === 'sym' && toks[p + 1].v === '(' ) {
        // R(A,B) := expr
        let save = p; let q = p + 2, ok = true, cols = [];
        while (toks[q] && !(toks[q].k === 'sym' && toks[q].v === ')')) { if (toks[q].k === 'id') cols.push(toks[q].v); else if (!(toks[q].k === 'sym' && toks[q].v === ',')) { ok = false; break; } q++; }
        if (ok && toks[q + 1] && toks[q + 1].k === 'sym' && toks[q + 1].v === ':=') { name = toks[p].v; p = q + 2; stmts.colNames = stmts.colNames || {}; stmts.colNames[name] = cols; } else p = save;
      }
      const e = parseSet();
      stmts.push({ name, e, cols: name && stmts.colNames ? stmts.colNames[name] : null });
      if (peek() && peek().k !== 'nl' && !(peek().k === 'sym' && peek().v === ';')) throw new Error(`Unexpected "${peek().v}" — did you forget an operator or a closing bracket?`);
      skipNl();
    }
    if (!stmts.length) throw new Error('Type an expression first.');
    return stmts;

    function parseSet() {
      let l = parseInter();
      while (isSym('∪') || isSym('−')) { const op = norm(next().v); const o = KW[String(op).toLowerCase()] || op; l = { op: o === '∪' || o === 'union' ? '∪' : '−', l, r: parseInter() }; }
      return l;
    }
    function parseInter() { let l = parseJoin(); while (isSym('∩')) { next(); l = { op: '∩', l, r: parseJoin() }; } return l; }
    function parseJoin() {
      let l = parseUnary();
      for (;;) {
        if (isSym('⋈')) {
          next();
          let kind = '⋈';
          const t = peek();
          if (t && t.k === 'id' && /^(left|right|full)$/i.test(t.v)) { next(); kind = { left: '⟕', right: '⟖', full: '⟗' }[t.v.toLowerCase()]; }
          let cond = null;
          if (isSym('[')) { next(); cond = parseOr(); expect(']'); }
          l = { op: kind, cond, l, r: parseUnary() }; continue;
        }
        if (isSym('⟕') || isSym('⟖') || isSym('⟗')) { const v = next(); const o = norm(v.k === 'id' ? KW[v.v.toLowerCase()] : v.v); let cond = null; if (isSym('[')) { next(); cond = parseOr(); expect(']'); } l = { op: o, cond, l, r: parseUnary() }; continue; }
        if (isSym('×') || (peek() && peek().k === 'id' && peek().v === 'X' && toks[p + 1] && (toks[p + 1].k === 'id' || (toks[p + 1].k === 'sym' && /[(σπρΠ∏]/.test(toks[p + 1].v))))) { next(); l = { op: '×', l, r: parseUnary() }; continue; }
        if (isSym('÷')) { next(); l = { op: '÷', l, r: parseUnary() }; continue; }
        return l;
      }
    }
    function parseUnary() {
      const t = peek(); if (!t) throw new Error('Expression ended too early.');
      if (isSym('σ')) { next(); expect('['); const c = parseOr(); expect(']'); return { op: 'σ', cond: c, e: parseUnary() }; }
      if (isSym('π')) { next(); expect('['); const list = []; do { const a = next(); if (!a || a.k !== 'id') throw new Error('π needs a list of attribute names, e.g. π[aName](Artists)'); list.push(a.v); } while (isSym(',') && next()); expect(']'); return { op: 'π', list, e: parseUnary() }; }
      if (isSym('ρ')) { next(); expect('['); const a = next(); if (!a || a.k !== 'id') throw new Error('ρ needs a new name, e.g. ρ[a1](Artists)'); let cols = null; if (isSym('(')) { next(); cols = []; do { const c = next(); if (!c || c.k !== 'id') throw new Error('Bad attribute list in ρ'); cols.push(c.v); } while (isSym(',') && next()); expect(')'); } expect(']'); return { op: 'ρ', name: a.v, cols, e: parseUnary() }; }
      if (isSym('(')) { next(); const e = parseSet(); expect(')'); return e; }
      if (t.k === 'id') { next(); return { op: 'rel', name: t.v }; }
      throw new Error(`Unexpected "${t.v || t.k}"`);
    }
    function parseOr() { let l = parseAnd(); while (isWord('or') || isSym('∨')) { next(); l = { b: 'or', l, r: parseAnd() }; } return l; }
    function parseAnd() { let l = parseNot(); while (isWord('and') || isSym('∧')) { next(); l = { b: 'and', l, r: parseNot() }; } return l; }
    function parseNot() {
      if (isWord('not') || isSym('¬')) { next(); return { b: 'not', e: parseNot() }; }
      if (isSym('(')) { next(); const e = parseOr(); expect(')'); return e; }
      const a = operand(); const o = peek();
      if (!o || o.k !== 'sym' || !['=', '<', '>', '<=', '>=', '<>', '!=', '≤', '≥', '≠'].includes(o.v)) throw new Error('Conditions compare two values, e.g. year >= 1970 or aName = \'Ford\'');
      next(); return { b: 'cmp', o: norm(o.v), l: a, r: operand() };
    }
    function isWord(w) { const t = peek(); return t && t.k === 'id' && t.v.toLowerCase() === w; }
    function operand() { const t = next(); if (!t) throw new Error('Condition ended too early'); if (t.k === 'num') return { c: t.v }; if (t.k === 'str') return { c: t.v }; if (t.k === 'id') return { a: t.v }; throw new Error(`Unexpected "${t.v}" in condition`); }
  }

  /* ---------- evaluator ---------- */
  function evalProgram(src, dsKey) {
    const stmts = parseProgram(src);
    const env = {}; const base = D[dsKey].rels;
    Object.keys(base).forEach(n => env[n.toLowerCase()] = fromBase(n, base[n]));
    const out = [];
    stmts.forEach((s, k) => {
      const trace = [];
      let r = ev(s.e, env, trace);
      if (s.name) {
        r = { name: s.name, cols: r.cols.map((c, i) => ({ n: s.cols && s.cols[i] ? s.cols[i] : c.n, q: s.cols ? s.name : c.q })), rows: r.rows };
        if (s.cols && s.cols.length !== r.cols.length) throw new Error(`${s.name}(${s.cols.join(',')}) names ${s.cols.length} attributes but the expression has ${r.cols.length}.`);
        if (base[s.name] && !Object.keys(base).every(x => x !== s.name)) throw new Error(`${s.name} is a relation in the schema; assignment must use a new temporary name.`);
        env[s.name.toLowerCase()] = r;
      }
      out.push({ name: s.name || (k === stmts.length - 1 ? 'Result' : 'Expr ' + (k + 1)), rel: r, trace, text: show(s.e) });
    });
    return out;
  }
  function ev(n, env, tr) {
    let r;
    switch (n.op) {
      case 'rel': { const x = env[n.name.toLowerCase()]; if (!x) throw new Error(`No relation called "${n.name}". Available: ${Object.values(env).map(v => v.name).join(', ')}`); r = { name: x.name, cols: x.cols.map(c => Object.assign({}, c)), rows: x.rows }; return r; }
      case 'σ': { const a = ev(n.e, env, tr); const f = cond(n.cond, a); r = { name: a.name, cols: a.cols, rows: a.rows.filter(f) }; break; }
      case 'π': { const a = ev(n.e, env, tr); const idx = n.list.map(x => findCol(a, x)); r = { name: a.name, cols: idx.map(i => a.cols[i]), rows: dedup(a.rows.map(row => idx.map(i => row[i]))) }; break; }
      case 'ρ': { const a = ev(n.e, env, tr); if (n.cols && n.cols.length !== a.cols.length) throw new Error(`ρ[${n.name}(...)] lists ${n.cols.length} names but the relation has ${a.cols.length} attributes`); r = { name: n.name, cols: a.cols.map((c, i) => ({ n: n.cols ? n.cols[i] : c.n, q: n.name })), rows: a.rows }; break; }
      case '×': { const a = ev(n.l, env, tr), b = ev(n.r, env, tr); r = { name: '', cols: a.cols.concat(b.cols), rows: [] }; a.rows.forEach(x => b.rows.forEach(y => r.rows.push(x.concat(y)))); r.rows = dedup(r.rows); break; }
      case '⋈': case '⟕': case '⟖': case '⟗': { const a = ev(n.l, env, tr), b = ev(n.r, env, tr); r = n.cond ? thetaJoin(a, b, n.cond, n.op) : natJoin(a, b, n.op); break; }
      case '÷': { const a = ev(n.l, env, tr), b = ev(n.r, env, tr); r = divide(a, b); break; }
      case '∪': case '∩': case '−': { const a = ev(n.l, env, tr), b = ev(n.r, env, tr); if (a.cols.length !== b.cols.length) throw new Error(`Not union compatible: left has degree ${a.cols.length}, right has degree ${b.cols.length}. Project (π) both sides onto matching attributes first.`); const bs = new Set(b.rows.map(key)); const as = new Set(a.rows.map(key)); r = { name: a.name, cols: a.cols, rows: n.op === '∪' ? dedup(a.rows.concat(b.rows)) : n.op === '∩' ? a.rows.filter(x => bs.has(key(x))) : a.rows.filter(x => !bs.has(key(x))) }; if (n.op === '∪') void as; break; }
      default: throw new Error('Unknown operator ' + n.op);
    }
    tr.push({ text: show(n), rel: r, op: n.op });
    return r;
  }
  function natJoin(a, b, kind) {
    const common = [];
    a.cols.forEach((c, i) => { const j = b.cols.findIndex(d => d.n.toLowerCase() === c.n.toLowerCase()); if (j >= 0) common.push([i, j]); });
    const keepB = b.cols.map((_, j) => j).filter(j => !common.some(c => c[1] === j));
    const cols = a.cols.concat(keepB.map(j => b.cols[j]));
    const rows = [], usedB = new Set();
    a.rows.forEach(x => {
      let hit = false;
      b.rows.forEach((y, yi) => { if (common.every(([i, j]) => x[i] !== null && x[i] === y[j])) { hit = true; usedB.add(yi); rows.push(x.concat(keepB.map(j => y[j]))); } });
      if (!hit && (kind === '⟕' || kind === '⟗')) rows.push(x.concat(keepB.map(() => null)));
    });
    if (kind === '⟖' || kind === '⟗') b.rows.forEach((y, yi) => { if (!usedB.has(yi)) { const row = a.cols.map((c, i) => { const cm = common.find(q => q[0] === i); return cm ? y[cm[1]] : null; }); rows.push(row.concat(keepB.map(j => y[j]))); } });
    return { name: '', cols, rows: dedup(rows) };
  }
  function thetaJoin(a, b, c, kind) {
    const cols = a.cols.concat(b.cols); const tmp = { cols, rows: [] }; const f = cond(c, tmp);
    const rows = [], usedB = new Set();
    a.rows.forEach(x => { let hit = false; b.rows.forEach((y, yi) => { const row = x.concat(y); if (f(row)) { hit = true; usedB.add(yi); rows.push(row); } }); if (!hit && (kind === '⟕' || kind === '⟗')) rows.push(x.concat(b.cols.map(() => null))); });
    if (kind === '⟖' || kind === '⟗') b.rows.forEach((y, yi) => { if (!usedB.has(yi)) rows.push(a.cols.map(() => null).concat(y)); });
    return { name: '', cols, rows: dedup(rows) };
  }
  function divide(a, b) {
    const bIdx = b.cols.map(c => { const j = a.cols.findIndex(x => x.n.toLowerCase() === c.n.toLowerCase()); if (j < 0) throw new Error(`Division needs every attribute of the divisor to be in the dividend; "${c.n}" is missing.`); return j; });
    const keep = a.cols.map((_, i) => i).filter(i => !bIdx.includes(i));
    if (!keep.length) throw new Error('Division would leave no attributes: the divisor has all of the dividend\'s attributes.');
    const have = new Set(a.rows.map(key));
    const cands = dedup(a.rows.map(r => keep.map(i => r[i])));
    const rows = cands.filter(t => b.rows.every(s => { const full = new Array(a.cols.length); keep.forEach((i, k) => full[i] = t[k]); bIdx.forEach((i, k) => full[i] = s[k]); return have.has(key(full)); }));
    return { name: a.name, cols: keep.map(i => a.cols[i]), rows };
  }
  function cond(c, rel) {
    const val = (o) => { if ('c' in o) return () => o.c; const i = findCol(rel, o.a); return row => row[i]; };
    function build(c) {
      if (c.b === 'and') { const l = build(c.l), r = build(c.r); return row => l(row) && r(row); }
      if (c.b === 'or') { const l = build(c.l), r = build(c.r); return row => l(row) || r(row); }
      if (c.b === 'not') { const e = build(c.e); return row => !e(row); }
      const l = val(c.l), r = val(c.r);
      return row => { let x = l(row), y = r(row); if (x === null || y === null) return false; if (typeof x !== typeof y) { if (!isNaN(+x) && !isNaN(+y)) { x = +x; y = +y; } else { x = String(x); y = String(y); } } switch (c.o) { case '=': return x === y; case '<>': return x !== y; case '<': return x < y; case '>': return x > y; case '<=': return x <= y; case '>=': return x >= y; } };
    }
    return build(c);
  }
  function showC(c) { if (c.b === 'and' || c.b === 'or') return `${showC(c.l)} ${c.b.toUpperCase()} ${showC(c.r)}`; if (c.b === 'not') return `NOT ${showC(c.e)}`; const s = o => 'c' in o ? (typeof o.c === 'string' ? `'${o.c}'` : o.c) : o.a; return `${s(c.l)} ${c.o} ${s(c.r)}`; }
  function show(n) {
    switch (n.op) {
      case 'rel': return n.name;
      case 'σ': return `σ[${showC(n.cond)}](${show(n.e)})`;
      case 'π': return `π[${n.list.join(', ')}](${show(n.e)})`;
      case 'ρ': return `ρ[${n.name}${n.cols ? '(' + n.cols.join(',') + ')' : ''}](${show(n.e)})`;
      default: return `(${show(n.l)} ${n.op}${n.cond ? '[' + showC(n.cond) + ']' : ''} ${show(n.r)})`;
    }
  }
  App.RA = { evalProgram, toPublic, parseProgram };

  /* ---------- UI: RA lab ---------- */
  const PRESETS = [
    { ds: 'movies', t: 'Names of British actors (W2 slide 13)', q: "π[aName](σ[nationality = 'British'](Artists))" },
    { ds: 'movies', t: 'Characters in 1970s movies — natural join', q: "π[character](σ[year >= 1970 AND year < 1980](Roles ⋈ Movies))" },
    { ds: 'movies', t: 'Same query with × then σ (cartesianProduct.pdf)', q: "R1 := σ[Roles.mID = Movies.mID](Roles × Movies)\nR2 := σ[year >= 1970 AND year < 1980](R1)\nπ[character](R2)" },
    { ds: 'movies', t: 'Pairs of artists with same nationality (self-join, ρ)', q: "π[a1.aName, a2.aName](σ[a1.nationality = a2.nationality AND a1.aID < a2.aID](ρ[a1](Artists) × ρ[a2](Artists)))" },
    { ds: 'movies', t: 'Quiz 2 Q6: titles of movies with Ford', q: "π[title](σ[aName = 'Ford'](Artists) ⋈ Roles ⋈ Movies)" },
    { ds: 'movies', t: 'Quiz 2 Q7: π nationality (Artists ⋈ Roles)', q: 'π[nationality](Artists ⋈ Roles)' },
    { ds: 'movies', t: 'Kubrick actors (W2 slide 33, Q3)', q: "π[aName](σ[director = 'Kubrick'](Artists ⋈ Roles ⋈ Movies))" },
    { ds: 'movies', t: 'Artists and roles, keep artists with none (left outer)', q: 'Artists ⟕ Roles' },
    { ds: 'movies', t: 'IDs of actors NOT in movie 1 (set difference)', q: "π[aID](Artists) − π[aID](σ[mID = 1](Roles))" },
    { ds: 'moviesDiv', t: 'Actors in EVERY movie (division, solutions_slides)', q: 'R1 := π[mID, aID](Roles)\nR2 := π[mID](Movies)\nR3 := R1 ÷ R2\nπ[aName](R3 ⋈ Artists)' },
    { ds: 'sp', t: 'Lab 1 Q1: suppliers of P2', q: "π[sname](σ[pno = 'P2'](SP) ⋈ S)" },
    { ds: 'sp', t: 'Lab 1 Q2: suppliers NOT supplying P2', q: "π[sname](S) − π[sname](σ[pno = 'P2'](SP) ⋈ S)" },
    { ds: 'sp', t: 'Lab 1 Q4: supply ALL blue parts', q: "π[sname]((π[sno, pno](SP) ÷ π[pno](σ[color = 'BLUE'](P))) ⋈ S)" },
    { ds: 'sp', t: 'Lab 1 Q6: max quantity (via ×)', q: "Q1 := ρ[a](π[qty](SP))\nQ2 := ρ[b](π[qty](SP))\nNotMax := π[a.qty](σ[a.qty < b.qty](Q1 × Q2))\nπ[qty](SP) − NotMax" },
    { ds: 'sp', t: 'Natural join over-matches: S ⋈ P joins on city too!', q: 'S ⋈ P' },
    { ds: 'quiz', t: 'Quiz 2 Q1: degree/cardinality of Rel1 ⋈ Rel2', q: 'Rel1 ⋈ Rel2' },
    { ds: 'quiz', t: 'Quiz 2 Q3: Rel1 ⟕ Rel2', q: 'Rel1 ⋈ left Rel2' },
    { ds: 'quiz', t: 'Quiz 2 Q4: π A,C (R) ÷ Cs', q: 'π[A, C](R) ÷ Cs' }
  ];
  function labHTML(id, preset) {
    const p = PRESETS[preset || 0];
    return `<div class="lab" id="${id}" data-ralab><div class="lh"><span class="tag">Live lab</span><b>Relational algebra evaluator</b></div>
      <div class="row"><label for="${id}-ds">Database</label><select id="${id}-ds">${Object.keys(D).map(k => `<option value="${k}" ${k === p.ds ? 'selected' : ''}>${esc(D[k].label)}</option>`).join('')}</select>
      <label for="${id}-pre">Example</label><select id="${id}-pre"><option value="">— pick an example —</option>${PRESETS.map((x, i) => `<option value="${i}">${esc(x.t)}</option>`).join('')}</select></div>
      <div class="opgrid" aria-label="Insert operator">${[['σ[]()', 'σ select'], ['π[]()', 'π project'], ['ρ[]()', 'ρ rename'], [' ⋈ ', '⋈ natural join'], [' ⋈[] ', '⋈θ theta join'], [' × ', '× product'], [' ÷ ', '÷ divide'], [' ∪ ', '∪ union'], [' ∩ ', '∩ intersect'], [' − ', '− difference'], [' ⟕ ', '⟕ left outer'], [' ⟖ ', '⟖ right outer'], [' ⟗ ', '⟗ full outer'], [' := ', ':= assign']].map(([s, t]) => `<button class="btn sm" data-ins="${esc(s)}" title="${esc(t)}">${esc(s.trim().replace('[]()', '').replace('[]', 'θ'))}</button>`).join('')}</div>
      <textarea id="${id}-src" rows="4" spellcheck="false" aria-label="Relational algebra expression">${esc(p.q)}</textarea>
      <div class="row" style="margin-top:8px"><button class="btn pri" data-run>Run ▶</button><button class="btn" data-schema>Show tables</button><span class="refs">Syntax: σ[cond](R), π[a, b](R), ρ[New](R), R ⋈ S, R ⋈[cond] S, R ⋈ left S, R ÷ S. Words work too: sigma, pi, join, cross, divide, union, minus. One assignment per line.</span></div>
      <div class="out" aria-live="polite"></div></div>`;
  }
  function labMount(root) {
    App.$$('[data-ralab]', root).forEach(el => {
      if (el.dataset.kind) return;
      const id = el.id, src = el.querySelector('textarea'), out = el.querySelector('.out'), ds = el.querySelector(`#${id}-ds`), pre = el.querySelector(`#${id}-pre`);
      el.dataset.kind = 'ra';
      el.querySelectorAll('[data-ins]').forEach(b => b.addEventListener('click', () => {
        const s = b.dataset.ins, a = src.selectionStart, z = src.selectionEnd; src.value = src.value.slice(0, a) + s + src.value.slice(z);
        const caret = s.indexOf('[') >= 0 ? a + s.indexOf('[') + 1 : a + s.length; src.focus(); src.setSelectionRange(caret, caret);
      }));
      pre.addEventListener('change', () => { if (pre.value === '') return; const p = PRESETS[+pre.value]; ds.value = p.ds; src.value = p.q; run(); });
      el.querySelector('[data-schema]').addEventListener('click', () => { const r = D[ds.value].rels; out.innerHTML = `<div class="rels">${Object.keys(r).map(n => App.relHTML({ name: n, cols: r[n].cols, rows: r[n].rows, pk: r[n].pk })).join('')}</div>`; });
      el.querySelector('[data-run]').addEventListener('click', run);
      src.addEventListener('keydown', e => { if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') { e.preventDefault(); run(); } });
      function run() {
        try {
          const res = evalProgram(src.value, ds.value);
          let h = '';
          res.forEach((r, k) => {
            const last = k === res.length - 1; const pub = toPublic(r.rel, r.name);
            h += `<div class="${last ? '' : 'panel'}" style="${last ? '' : 'padding:10px 12px'}"><div class="refs">${esc(r.name)} = <code>${esc(r.text)}</code></div>${App.relHTML(pub, { cap: '' })}`;
            if (r.trace.length > 1) h += `<details class="ex"><summary>Show every intermediate relation (${r.trace.length} operator steps, evaluated inside-out)</summary>${r.trace.map((t, i) => `<div style="margin:10px 0"><div class="refs">Step ${i + 1}: <code>${esc(t.text)}</code></div>${App.relHTML(toPublic(t.rel, ''), { cap: '' })}</div>`).join('')}</details>`;
            h += '</div>';
          });
          out.innerHTML = h;
        } catch (e) { out.innerHTML = `<p class="err">⚠ ${esc(e.message)}</p>`; }
      }
      run();
    });
  }
  App.RAlab = { html: labHTML, mount: labMount, PRESETS };
})();
