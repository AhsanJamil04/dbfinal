/* SQL playground: sql.js (SQLite 3.45) with PostgreSQL-style strictness checks */
(function () {
  const { esc, $, $$ } = App;
  let MOD = null, loading = null;
  function ready() {
    if (MOD) return Promise.resolve(MOD);
    if (!loading) loading = (typeof initSqlJs === 'function' ? initSqlJs() : Promise.reject(new Error('The SQL engine (sql.js) did not load. Check your connection and reload.'))).then(m => (MOD = m));
    return loading;
  }
  function newDB(key) {
    const db = new MOD.Database();
    db.exec('PRAGMA case_sensitive_like = ON;');
    db.exec(App.SQLDATA[key].sql.replace(/\bINTEGER(\s+PRIMARY\s+KEY)/gi, 'INT$1'));
    db.exec('PRAGMA foreign_keys = ON;');
    return db;
  }

  /* ---------- tiny tokenizer (strings, comments, parens) ---------- */
  function lex(src) {
    const out = []; let i = 0;
    while (i < src.length) {
      const c = src[i], s = i;
      if (/\s/.test(c)) { while (i < src.length && /\s/.test(src[i])) i++; out.push({ k: 'ws', v: src.slice(s, i), i: s }); continue; }
      if (c === '-' && src[i + 1] === '-') { while (i < src.length && src[i] !== '\n') i++; out.push({ k: 'ws', v: src.slice(s, i), i: s }); continue; }
      if (c === '/' && src[i + 1] === '*') { const e = src.indexOf('*/', i + 2); i = e < 0 ? src.length : e + 2; out.push({ k: 'ws', v: src.slice(s, i), i: s }); continue; }
      if (c === "'" || c === '"') { i++; while (i < src.length) { if (src[i] === c && src[i + 1] === c) { i += 2; continue; } if (src[i] === c) { i++; break; } i++; } out.push({ k: c === "'" ? 'str' : 'id', v: src.slice(s, i), i: s }); continue; }
      if (/[A-Za-z_]/.test(c)) { while (i < src.length && /[\w$]/.test(src[i])) i++; out.push({ k: 'id', v: src.slice(s, i), i: s, u: src.slice(s, i).toUpperCase() }); continue; }
      if (/[0-9]/.test(c)) { while (i < src.length && /[0-9.]/.test(src[i])) i++; out.push({ k: 'num', v: src.slice(s, i), i: s }); continue; }
      const two = src.slice(i, i + 2);
      if (['<>', '!=', '<=', '>=', '||', '::'].includes(two)) { i += 2; out.push({ k: 'op', v: two, i: s }); continue; }
      i++; out.push({ k: c === '(' || c === ')' || c === ',' || c === ';' ? c : 'op', v: c, i: s });
    }
    return out;
  }
  const sig = toks => toks.filter(t => t.k !== 'ws');
  function splitStatements(src) {
    const toks = lex(src), res = []; let depth = 0, start = 0;
    toks.forEach(t => { if (t.k === '(') depth++; if (t.k === ')') depth--; if (t.k === ';' && depth <= 0) { res.push(src.slice(start, t.i)); start = t.i + 1; } });
    res.push(src.slice(start));
    return res.filter(s => sig(lex(s)).length);
  }

  /* ---------- rewrites so SQLite behaves like PostgreSQL ---------- */
  function rewriteQuant(s) {
    for (let guard = 0; guard < 30; guard++) {
      const t = sig(lex(s)); let hit = false;
      for (let k = 0; k < t.length - 3; k++) {
        if (!(t[k].k === 'op' && CMP.includes(t[k].v) && ['ALL', 'ANY', 'SOME'].includes(t[k + 1].u) && t[k + 2].k === '(' && t[k + 3].u === 'SELECT')) continue;
        let d = 0, e = k + 2; for (; e < t.length; e++) { if (t[e].k === '(') d++; if (t[e].k === ')') { d--; if (d === 0) break; } }
        const sub = s.slice(t[k + 3].i, t[e].i), op = t[k].v === '!=' ? '<>' : t[k].v, q = t[k + 1].u === 'SOME' ? 'ANY' : t[k + 1].u;
        const agg = f => `(WITH __a(__c) AS (${sub}) SELECT ${f}(__c) FROM __a)`;
        let rep;
        if (q === 'ANY' && op === '=') rep = `IN (${sub})`;
        else if (q === 'ALL' && op === '<>') rep = `NOT IN (${sub})`;
        else if (q === 'ALL' && op === '=') rep = `= (WITH __a(__c) AS (${sub}) SELECT CASE WHEN MIN(__c) = MAX(__c) THEN MIN(__c) END FROM __a)`;
        else if (q === 'ANY' && op === '<>') throw pgError('<> ANY is not supported in this playground', 'Rewrite it with EXISTS or NOT IN.');
        else if (q === 'ALL') { const big = op === '>' || op === '>='; rep = `${op} (CASE WHEN EXISTS (${sub}) THEN ${agg(big ? 'MAX' : 'MIN')} ELSE ${big ? '-1e308' : "x'FFFF'"} END)`; }
        else { const big = op === '>' || op === '>='; rep = `${op} ${agg(big ? 'MIN' : 'MAX')}`; }
        s = s.slice(0, t[k].i) + rep + s.slice(t[e].i + 1); hit = true; break;
      }
      if (!hit) break;
    }
    return s;
  }
  function rewrite(stmt) {
    let s = rewriteQuant(stmt);
    // START TRANSACTION -> BEGIN
    s = s.replace(/^\s*START\s+TRANSACTION\b/i, 'BEGIN');
    // ILIKE -> case-insensitive compare
    s = s.replace(/([\w.]+)\s+(NOT\s+)?ILIKE\s+('(?:[^']|'')*')/gi, (m, a, n, p) => `lower(${a}) ${n || ''}LIKE lower(${p})`);
    // ORDER BY: PostgreSQL puts NULLs last in ASC and first in DESC
    const toks = lex(s); let depth = 0, ob = -1, end = s.length;
    for (let k = 0; k < toks.length; k++) {
      const t = toks[k];
      if (t.k === '(') depth++; else if (t.k === ')') depth--;
      else if (depth === 0 && t.u === 'ORDER') { const n = toks.slice(k + 1).find(x => x.k !== 'ws'); if (n && n.u === 'BY') { ob = toks.indexOf(n) + 1; end = s.length; } }
      else if (depth === 0 && ob >= 0 && k >= ob && (t.u === 'LIMIT' || t.u === 'OFFSET' || t.u === 'FETCH')) { end = t.i; break; }
    }
    if (ob >= 0) {
      const from = toks[ob] ? toks[ob].i : s.length;
      const part = s.slice(from, end); const items = []; let d = 0, st = 0; const pt = lex(part);
      pt.forEach(t => { if (t.k === '(') d++; if (t.k === ')') d--; if (t.k === ',' && d === 0) { items.push(part.slice(st, t.i)); st = t.i + 1; } });
      items.push(part.slice(st));
      const fixed = items.map(it => { const w = it.trimEnd(); const tail = it.slice(w.length); if (/\bNULLS\s+(FIRST|LAST)\s*$/i.test(w) || !w.trim()) return it; return w + (/\bDESC\s*$/i.test(w) ? ' NULLS FIRST' : ' NULLS LAST') + tail; }).join(',');
      s = s.slice(0, from) + fixed + s.slice(end);
    }
    return s;
  }

  /* ---------- PostgreSQL rules SQLite does not enforce ---------- */
  const AGG = ['COUNT', 'SUM', 'AVG', 'MIN', 'MAX'];
  const CMP = ['=', '<>', '!=', '<', '>', '<=', '>='];
  function pgError(msg, hint) { const e = new Error(msg); e.pg = true; e.hint = hint; return e; }
  function checkScalarSubqueries(db, stmt) {
    const t = sig(lex(stmt));
    for (let k = 0; k < t.length; k++) {
      if (t[k].k !== '(' || !t[k + 1] || t[k + 1].u !== 'SELECT') continue;
      let d = 0, e = k; for (; e < t.length; e++) { if (t[e].k === '(') d++; if (t[e].k === ')') { d--; if (d === 0) break; } }
      const prev = t[k - 1], next = t[e + 1];
      const scalar = (prev && prev.k === 'op' && CMP.includes(prev.v)) || (next && next.k === 'op' && CMP.includes(next.v) && !(prev && ['IN', 'EXISTS', 'ANY', 'ALL', 'SOME', 'FROM', 'JOIN'].includes(prev.u)));
      if (!scalar) continue;
      const sub = stmt.slice(t[k + 1].i, t[e].i);
      let st; try { st = db.prepare(sub); } catch (x) { continue; } // correlated: cannot test on its own
      let n = 0; try { while (st.step()) { n++; if (n > 1) break; } } finally { st.free(); }
      if (n > 1) throw pgError('more than one row returned by a subquery used as an expression', `The subquery <code>${esc(sub.trim().replace(/\s+/g, ' '))}</code> returns several rows, but it sits next to <code>${esc((prev && CMP.includes(prev.v) ? prev.v : next.v))}</code>, which needs exactly one value. Use <code>IN</code>, <code>= ANY</code>, or <code>&gt;= ALL</code> instead. (SQLite would silently use the first row.)`);
    }
  }
  function dbColumns(db) {
    const set = new Set(); const r = db.exec("SELECT name FROM sqlite_master WHERE type IN ('table','view')")[0];
    if (r) r.values.forEach(([n]) => { const i = db.exec(`PRAGMA table_info("${n}")`)[0]; if (i) i.values.forEach(c => set.add(String(c[1]).toLowerCase())); });
    return set;
  }
  function checkQuotes(db, stmt) {
    const t = sig(lex(stmt)); let cols = null; const vi = t.findIndex(x => x.u === 'VALUES');
    t.forEach((x, k) => {
      if (x.k !== 'id' || x.v[0] !== '"') return;
      const p = t[k - 1], n = t[k + 1];
      const ctx = (p && p.k === 'op' && CMP.includes(p.v)) || (n && n.k === 'op' && CMP.includes(n.v)) || (p && p.u === 'LIKE') || (vi >= 0 && k > vi);
      if (!ctx) return;
      const name = x.v.slice(1, -1); cols = cols || dbColumns(db);
      if (!(name === name.toLowerCase() && cols.has(name))) throw pgError(`column "${name}" does not exist`, `Double quotes mark an <b>identifier</b> (a column or table name) in SQL. A text value needs <b>single</b> quotes: <code>'${esc(name)}'</code>. (SQLite quietly treats "${esc(name)}" as a string; PostgreSQL does not.)`);
    });
  }
  function checkSelect(db, stmt) {
    const t = sig(lex(stmt));
    const blocks = []; let cur = [], d = 0;
    t.forEach(x => { if (x.k === '(') d++; if (x.k === ')') d--; if (d === 0 && ['UNION', 'INTERSECT', 'EXCEPT'].includes(x.u)) { blocks.push(cur); cur = []; } else cur.push(x); });
    blocks.push(cur);
    let cols = null;
    for (const b of blocks) {
      const si = b.findIndex(x => x.u === 'SELECT'); if (si < 0) continue;
      let dd = 0; const at = {};
      b.forEach((x, k) => { if (x.k === '(') dd++; if (x.k === ')') dd--; if (dd === 0 && k > si && ['FROM', 'WHERE', 'GROUP', 'HAVING', 'ORDER', 'LIMIT', 'WINDOW'].includes(x.u) && at[x.u] === undefined) at[x.u] = k; });
      if (at.FROM === undefined) continue;
      let s0 = si + 1; if (b[s0] && (b[s0].u === 'DISTINCT' || b[s0].u === 'ALL')) s0++;
      const items = splitTop(b.slice(s0, at.FROM));
      const endOf = k => { const ends = ['WHERE', 'GROUP', 'HAVING', 'ORDER', 'LIMIT', 'WINDOW'].map(x => at[x]).filter(v => v !== undefined && v > k); return ends.length ? Math.min(...ends) : b.length; };
      // aliases are not visible in WHERE / HAVING (logical order: FROM, WHERE, GROUP BY, HAVING, SELECT, ORDER BY)
      const aliases = items.map(it => it.length >= 3 && it[it.length - 2].u === 'AS' ? it[it.length - 1] : (it.length >= 2 && it[it.length - 1].k === 'id' && it[it.length - 2].k !== 'op' && it[it.length - 2].v !== '.' ? it[it.length - 1] : null)).filter(Boolean).map(x => x.v.replace(/"/g, ''));
      if (aliases.length) {
        for (const cl of ['WHERE', 'HAVING']) {
          if (at[cl] === undefined) continue;
          const seg = b.slice(at[cl] + 1, endOf(at[cl]));
          for (let k = 0; k < seg.length; k++) {
            const x = seg[k]; if (x.k !== 'id' || (seg[k - 1] && seg[k - 1].v === '.') || (seg[k + 1] && seg[k + 1].v === '.')) continue;
            const nm = x.v.replace(/"/g, ''); const al = aliases.find(a => a.toLowerCase() === nm.toLowerCase()); if (!al) continue;
            cols = cols || dbColumns(db); if (cols.has(nm.toLowerCase())) continue;
            throw pgError(`column "${nm.toLowerCase()}" does not exist`, `<code>${esc(nm)}</code> is a column alias defined in SELECT. ${cl} is evaluated <b>before</b> SELECT, so the alias does not exist yet. Repeat the expression instead${cl === 'HAVING' ? ', e.g. <code>HAVING SUM(qty) &gt; 500</code>' : ''}. (SQLite allows this; PostgreSQL does not.)`);
          }
        }
      }
      let groups = [];
      if (at.GROUP !== undefined) groups = splitTop(b.slice(at.GROUP + 2, endOf(at.GROUP))).map(g => g.map(x => x.v).join('').toLowerCase());
      const hasAgg = items.some(it => it.some((x, k) => AGG.includes(x.u) && it[k + 1] && it[k + 1].k === '('));
      if (at.GROUP === undefined && !hasAgg) continue;
      if (at.GROUP !== undefined && groups.some(g => /^\d+$/.test(g))) continue; // GROUP BY 1
      const inGroup = name => { const low = name.toLowerCase().replace(/"/g, ''), last = low.split('.').pop(); return groups.some(g => { g = g.replace(/"/g, ''); return g === low || g.split('.').pop() === last || aliases.some(a => a.toLowerCase() === g && a.toLowerCase() === last); }); };
      const fail = txt => pgError(`column "${txt}" must appear in the GROUP BY clause or be used in an aggregate function`, at.GROUP === undefined
        ? `This SELECT uses an aggregate, so the whole table becomes <b>one group</b>, but <code>${esc(txt)}</code> has many values in that group. Add <code>GROUP BY ${esc(txt)}</code> or remove it. (SQLite would quietly pick one arbitrary value.)`
        : `Every non-aggregated column in SELECT must be listed in GROUP BY, because each group outputs one row and <code>${esc(txt)}</code> could have several values per group. (SQLite would quietly pick one arbitrary value.)`);
      for (const it of items) {
        let expr = it;
        if (expr.length >= 3 && expr[expr.length - 2].u === 'AS') expr = expr.slice(0, -2);
        else if (expr.length === 2 && expr[1].k === 'id' && expr[0].k === 'id') expr = expr.slice(0, 1);
        const txt = expr.map(x => x.v).join('');
        if (txt === '*' || /\.\*$/.test(txt)) {
          // expand * using the prepared statement's column names
          let names = []; try { const st = db.prepare(rewrite(stmt)); names = st.getColumnNames(); st.free(); } catch (e) { names = []; }
          const bad = names.find(n => !inGroup(n) && !/\(/.test(n)); if (bad) throw fail(bad);
          continue;
        }
        const bare = /^(?:"?\w+"?\.)?"?\w+"?$/.test(txt) && expr[0].k === 'id';
        if (!bare) continue;
        if (!inGroup(txt)) throw fail(txt);
      }
    }
  }
  function splitTop(toks) { const out = []; let cur = [], d = 0; toks.forEach(x => { if (x.k === '(') d++; if (x.k === ')') d--; if (x.k === ',' && d === 0) { out.push(cur); cur = []; } else cur.push(x); }); if (cur.length) out.push(cur); return out; }

  const MAP = [
    [/no such table: ([\w.]+)/i, m => `relation "${m[1]}" does not exist`],
    [/no such column: ([\w.]+)/i, m => `column ${m[1]} does not exist`],
    [/ambiguous column name: ([\w.]+)/i, m => `column reference "${m[1]}" is ambiguous`, 'Two tables in FROM have this column. Qualify it, e.g. <code>S.sno</code>.'],
    [/misuse of aggregate/i, () => 'aggregate functions are not allowed in WHERE', 'WHERE filters single rows before grouping, so it cannot see COUNT/SUM/MAX. Put the condition in HAVING, or compute the aggregate in a subquery: <code>qty = (SELECT MAX(qty) FROM SP)</code>.'],
    [/UNIQUE constraint failed: (.*)/i, m => `duplicate key value violates unique constraint (${m[1]})`, 'A primary key or UNIQUE column already holds this value; entity integrity forbids duplicates.'],
    [/FOREIGN KEY constraint failed/i, () => 'insert, update or delete violates a foreign key constraint', 'Referential integrity: a foreign key value must match an existing primary key in the referenced table (or be NULL), and you cannot delete a parent row that is still referenced unless ON DELETE CASCADE / SET NULL is declared.'],
    [/NOT NULL constraint failed: (.*)/i, m => `null value in column "${m[1]}" violates not-null constraint`],
    [/CHECK constraint failed: (.*)/i, m => `new row violates check constraint "${m[1]}"`],
    [/do not have the same number of result columns/i, () => 'each UNION / INTERSECT / EXCEPT query must have the same number of columns', 'Set operators need union-compatible operands: same number of columns with compatible types.'],
    [/incomplete input/i, () => 'syntax error at end of input', 'A bracket or quote is probably not closed.'],
    [/near "(.*?)": syntax error/i, m => `syntax error at or near "${m[1]}"`]
  ];
  function translate(e) {
    if (e.pg) return e;
    for (const [re, f, h] of MAP) { const m = String(e.message).match(re); if (m) { const x = pgError(f(m), h); x.raw = e.message; return x; } }
    const x = pgError(e.message); x.raw = e.message; return x;
  }

  /* ---------- execution ---------- */
  // PostgreSQL forbids NULL in any primary-key column (entity integrity); SQLite allows it, so check after the write
  function pkNullCheck(db, raw) {
    const m = raw.match(/^\s*(?:INSERT\s+INTO|UPDATE)\s+"?(\w+)"?/i); if (!m) return;
    const info = db.exec(`PRAGMA table_info("${m[1]}")`)[0]; if (!info) return;
    const pk = info.values.filter(c => c[5]).map(c => c[1]);
    for (const c of pk) {
      const r = db.exec(`SELECT 1 FROM "${m[1]}" WHERE "${c}" IS NULL LIMIT 1`);
      if (r.length && r[0].values.length) throw pgError(`null value in column "${String(c).toLowerCase()}" of relation "${m[1].toLowerCase()}" violates not-null constraint`, 'Entity integrity: no part of a primary key may be NULL, because the key is what identifies the row.');
    }
  }
  // PostgreSQL DROP TABLE: RESTRICT (default) refuses if another table's FK depends on it; CASCADE drops those FK constraints
  function dropTable(db, raw) {
    const m = raw.match(/^\s*DROP\s+TABLE\s+(IF\s+EXISTS\s+)?"?(\w+)"?\s*(CASCADE|RESTRICT)?\s*;?\s*$/i);
    if (!m) throw pgError('This playground supports DROP TABLE [IF EXISTS] name [CASCADE | RESTRICT] for one table at a time.');
    const all = (db.exec("SELECT name FROM sqlite_master WHERE type='table'")[0] || { values: [] }).values.map(x => x[0]);
    const name = all.find(n => n.toLowerCase() === m[2].toLowerCase());
    if (!name) { if (m[1]) return { sql: raw.trim(), msg: `NOTICE:  table "${m[2].toLowerCase()}" does not exist, skipping\nDROP TABLE` }; throw pgError(`table "${m[2].toLowerCase()}" does not exist`, 'Use <code>DROP TABLE IF EXISTS</code> to avoid this error.'); }
    const deps = all.filter(t => t !== name && ((db.exec(`PRAGMA foreign_key_list("${t}")`)[0] || { values: [] }).values.some(r => String(r[2]).toLowerCase() === name.toLowerCase())));
    if (deps.length && !/CASCADE/i.test(m[3] || '')) throw pgError(`cannot drop table ${name.toLowerCase()} because other objects depend on it`, `A foreign key in ${deps.map(d => `<b>${esc(d.toLowerCase())}</b>`).join(', ')} references ${esc(name.toLowerCase())}. RESTRICT is the default. Use <code>DROP TABLE ${esc(name)} CASCADE;</code> to also drop those foreign-key constraints (the other tables and their rows stay).`);
    db.exec('PRAGMA foreign_keys = OFF;');
    try { db.exec(`DROP TABLE "${name}"`); } finally { db.exec('PRAGMA foreign_keys = ON;'); }
    return { sql: raw.trim(), msg: (deps.length ? deps.map(d => `NOTICE:  drop cascades to constraint on table ${d.toLowerCase()}`).join('\n') + '\n' : '') + 'DROP TABLE' };
  }
  function verb(stmt) { const t = sig(lex(stmt)); return t[0] ? t[0].u || t[0].v : ''; }
  function execAll(db, src) {
    const out = [];
    for (const raw of splitStatements(src)) {
      const v = verb(raw);
      try {
        if (v === 'SELECT' || v === 'WITH') { checkQuotes(db, raw); checkSelect(db, raw); checkScalarSubqueries(db, raw); }
        else if (['UPDATE', 'DELETE', 'INSERT'].includes(v)) { checkQuotes(db, raw); checkScalarSubqueries(db, raw); }
        if (v === 'DROP' && /^\s*DROP\s+TABLE\b/i.test(raw)) { out.push(dropTable(db, raw)); continue; }
        if (v === 'ALTER' && /^\s*ALTER\s+TABLE\s+\w+\s+(ADD|DROP|ALTER)\s+(CONSTRAINT|PRIMARY|FOREIGN|UNIQUE|CHECK)\b|\bALTER\s+(COLUMN\s+)?\w+\s+TYPE\b/i.test(raw)) throw pgError('This playground cannot change constraints or column types of an existing table (an SQLite limitation). The statement is valid in PostgreSQL.', 'In PostgreSQL: <code>ALTER TABLE t ADD CONSTRAINT name FOREIGN KEY (col) REFERENCES other(col);</code> — useful when two tables reference each other, so one FK must be added after both tables exist (Week 9 p.19-22).');
        let s = rewrite(raw);
        if (v === 'TRUNCATE') s = s.replace(/^\s*TRUNCATE\s+(TABLE\s+)?("?\w+"?)[\s\S]*$/i, 'DELETE FROM $2');
        if (v === 'CREATE') s = s.replace(/\bINTEGER(\s+PRIMARY\s+KEY)/gi, 'INT$1').replace(/\bAS\s*\(\s*(SELECT[\s\S]*)\)\s*;?\s*$/i, 'AS $1');
        const guard = v === 'INSERT' || v === 'UPDATE';
        if (guard) db.exec('SAVEPOINT pk_chk');
        const rows = []; let cols = [], n = 0;
        try {
          const st = db.prepare(s); cols = st.getColumnNames();
          try { while (st.step()) rows.push(st.get()); } finally { st.free(); }
          n = db.getRowsModified();
          const ca = v === 'CREATE' && /\bAS\s*\(?\s*SELECT/i.test(raw) && raw.match(/CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?("?\w+"?)/i);
          if (ca) { const c = db.exec(`SELECT COUNT(*) FROM ${ca[1]}`)[0]; n = c ? c.values[0][0] : 0; }
          if (guard) { pkNullCheck(db, raw); db.exec('RELEASE pk_chk'); }
        } catch (e) { if (guard) { try { db.exec('ROLLBACK TO pk_chk'); db.exec('RELEASE pk_chk'); } catch (x) { } } throw e; }
        if (cols.length) out.push({ sql: raw.trim(), cols, rows });
        else out.push({ sql: raw.trim(), msg: v === 'INSERT' ? `INSERT 0 ${n}` : v === 'UPDATE' || v === 'DELETE' ? `${v} ${n}` : v === 'TRUNCATE' ? 'TRUNCATE TABLE' : v === 'CREATE' && /\bAS\s*\(?\s*SELECT/i.test(raw) ? `SELECT ${n}` : v === 'CREATE' || v === 'DROP' || v === 'ALTER' ? `${v} ${sig(lex(raw))[1] ? sig(lex(raw))[1].u : ''}` : v === 'BEGIN' || v === 'START' ? 'BEGIN' : v });
      } catch (e) { out.push({ sql: raw.trim(), err: translate(e) }); break; }
    }
    return out;
  }
  function fmt(v) { if (v === null) return null; if (typeof v === 'number' && !Number.isInteger(v)) return +v.toFixed(6); return v; }
  function resultHTML(r, opts) {
    opts = opts || {};
    if (r.err) return `<div class="badbox"><div class="err">ERROR:  ${esc(r.err.message)}</div>${r.err.hint ? `<div style="margin-top:6px;font-size:14.5px">${r.err.hint}</div>` : ''}${r.err.raw && r.err.raw !== r.err.message ? `<div class="refs" style="margin-top:4px">SQLite said: ${esc(r.err.raw)}</div>` : ''}</div>`;
    if (r.msg) return `<div class="refs" style="font-family:var(--mono);white-space:pre-line">${esc(r.msg)}</div>`;
    const rows = r.rows.map(x => x.map(fmt));
    return App.relHTML({ cols: r.cols, rows }, { cap: '', nodim: true }) + `<div class="dim">(${rows.length} row${rows.length === 1 ? '' : 's'})</div>`;
  }
  function runHTML(db, src) {
    const res = execAll(db, src);
    if (!res.length) return '<p class="refs">Nothing to run.</p>';
    return res.map((r, k) => `<div style="margin:0 0 12px">${res.length > 1 ? `<div class="refs"><code>${esc(r.sql.length > 90 ? r.sql.slice(0, 90).replace(/\s+/g, ' ') + '…' : r.sql.replace(/\s+/g, ' '))}</code></div>` : ''}${resultHTML(r)}</div>`).join('');
  }
  function query(db, sql) { const r = execAll(db, sql).pop(); if (!r || r.err) throw (r ? r.err : new Error('no result')); return r; }

  /* ---------- answer checking (bag comparison) ---------- */
  function hasTopOrder(sql) { const t = sig(lex(sql)); let d = 0; return t.some((x, k) => { if (x.k === '(') d++; if (x.k === ')') d--; return d === 0 && x.u === 'ORDER' && t[k + 1] && t[k + 1].u === 'BY'; }); }
  function key(row) { return JSON.stringify(row.map(v => typeof v === 'string' ? v.trim() : fmt(v))); }
  function compare(dsKey, user, ref) {
    const dbU = newDB(dsKey), dbR = newDB(dsKey);
    try {
      const ru = execAll(dbU, user); const last = ru[ru.length - 1];
      if (!last) return { ok: false, html: '<p class="badt">Write a query first.</p>' };
      if (last.err) return { ok: false, html: resultHTML(last) };
      if (!last.cols) return { ok: false, html: '<p class="badt">Your last statement does not return rows. End with a SELECT.</p>' };
      const rr = query(dbR, ref);
      const ordered = hasTopOrder(ref);
      const a = last.rows.map(key), b = rr.rows.map(key);
      let msg = [];
      if (last.cols.length !== rr.cols.length) msg.push(`Expected <b>${rr.cols.length}</b> column(s) (${esc(rr.cols.join(', '))}); yours has ${last.cols.length}.`);
      else {
        const cnt = {}; b.forEach(x => cnt[x] = (cnt[x] || 0) + 1); const extra = [];
        a.forEach(x => { if (cnt[x]) cnt[x]--; else extra.push(x); });
        const missing = []; Object.keys(cnt).forEach(x => { for (let i = 0; i < cnt[x]; i++) missing.push(x); });
        if (extra.length) msg.push(`<b>${extra.length}</b> extra row(s), e.g. <code>${esc(JSON.parse(extra[0]).join(' | '))}</code>${extra.length && missing.length === 0 && new Set(a).size < a.length ? ' — duplicates? Try <code>DISTINCT</code>.' : ''}`);
        if (missing.length) msg.push(`<b>${missing.length}</b> missing row(s), e.g. <code>${esc(JSON.parse(missing[0]).join(' | '))}</code>`);
        if (!msg.length && ordered && a.join() !== b.join()) msg.push('Right rows, wrong order. Check your <code>ORDER BY</code> (ASC is the default; DESC flips it).');
      }
      const tbl = resultHTML(last);
      if (!msg.length) return { ok: true, html: `<p class="okt">✓ Correct: ${a.length} row(s) match the reference answer${ordered ? ' in the required order' : ''}.</p>${tbl}` };
      return { ok: false, html: `<p class="badt">✗ Not yet.</p><ul class="tight">${msg.map(m => `<li>${m}</li>`).join('')}</ul>${tbl}` };
    } catch (e) { return { ok: false, html: resultHTML({ err: translate(e) }) }; }
    finally { dbU.close(); dbR.close(); }
  }

  /* ---------- schema view ---------- */
  function schemaHTML(db) {
    const r = db.exec("SELECT name FROM sqlite_master WHERE type='table' ORDER BY rowid")[0];
    if (!r) return '<p class="refs">No tables.</p>';
    return `<div class="rels">${r.values.map(([n]) => {
      const info = db.exec(`PRAGMA table_info("${n}")`)[0].values; const pk = info.filter(c => c[5]).map(c => c[1]);
      const rows = db.exec(`SELECT * FROM "${n}" LIMIT 60`)[0];
      const cnt = db.exec(`SELECT COUNT(*) FROM "${n}"`)[0].values[0][0];
      return App.relHTML({ name: n, cols: info.map(c => c[1]), rows: rows ? rows.values.map(x => x.map(fmt)) : [], pk }, { cap: `<b>${esc(n)}</b> (${cnt} rows${cnt > 60 ? ', first 60 shown' : ''})`, nodim: true });
    }).join('')}</div>`;
  }

  /* ---------- lab widget ---------- */
  const PRESETS = [
    { ds: 'sp', t: 'Lab 2 1a: suppliers of a red part (Cartesian product)', q: "SELECT DISTINCT sname\nFROM S, SP, P\nWHERE S.sno = SP.sno AND SP.pno = P.pno AND P.color = 'RED'\nORDER BY sname;" },
    { ds: 'sp', t: 'Lab 2 1b: same with JOIN', q: "SELECT DISTINCT sname\nFROM S JOIN SP ON S.sno = SP.sno\n     JOIN P ON SP.pno = P.pno\nWHERE P.color = 'RED'\nORDER BY sname;" },
    { ds: 'sp', t: 'Lab 2 Q2: pairs of suppliers in a city containing N', q: "SELECT X.sno AS \"SuppNo#1\", Y.sno AS \"SuppNo#2\"\nFROM S X, S Y\nWHERE X.city LIKE '%N%' AND Y.city LIKE '%N%' AND X.sno < Y.sno\nORDER BY 1, 2;" },
    { ds: 'sp', t: 'Lab 2 Q4b: suppliers with no RED part (EXCEPT)', q: "SELECT sno, sname FROM S\nEXCEPT\nSELECT S.sno, sname FROM S NATURAL JOIN SP JOIN P USING (pno) WHERE color = 'RED'\nORDER BY sno;" },
    { ds: 'sp', t: 'GROUP BY + HAVING: suppliers with more than 2 parts', q: 'SELECT sno, COUNT(pno) AS nparts, SUM(qty) AS total\nFROM SP\nGROUP BY sno\nHAVING COUNT(pno) > 2\nORDER BY total DESC;' },
    { ds: 'sp', t: 'Worksheet 4 1.1 (broken on purpose): aggregate without GROUP BY', q: 'SELECT sno, COUNT(*)\nFROM SP;' },
    { ds: 'sp', t: 'Worksheet 4 1.2 (broken on purpose): = with a multi-row subquery', q: "SELECT sname\nFROM S\nWHERE sno = (SELECT sno FROM SP WHERE pno IN ('P2','P3'));" },
    { ds: 'sp', t: 'Max quantity with a subquery (fixes WS4 1.4)', q: 'SELECT DISTINCT sname\nFROM S JOIN SP ON S.sno = SP.sno\nWHERE qty = (SELECT MAX(qty) FROM SP);' },
    { ds: 'sp', t: 'Division with double NOT EXISTS: suppliers of ALL parts', q: 'SELECT sname\nFROM S\nWHERE NOT EXISTS (SELECT *\n                  FROM P\n                  WHERE NOT EXISTS (SELECT *\n                                    FROM SP\n                                    WHERE SP.sno = S.sno\n                                      AND SP.pno = P.pno));' },
    { ds: 'sp', t: 'Correlated subquery: qty above that supplier’s own average', q: 'SELECT sno, pno, qty\nFROM SP X\nWHERE qty > (SELECT AVG(qty) FROM SP Y WHERE Y.sno = X.sno)\nORDER BY sno, pno;' },
    { ds: 'sp', t: '>= ALL: supplier(s) with the highest total', q: 'SELECT sno, SUM(qty)\nFROM SP\nGROUP BY sno\nHAVING SUM(qty) >= ALL (SELECT SUM(qty) FROM SP GROUP BY sno);' },
    { ds: 'sp', t: 'LEFT OUTER JOIN keeps suppliers with no shipments', q: 'SELECT S.sno, sname, COUNT(SP.pno) AS nparts\nFROM S LEFT JOIN SP ON S.sno = SP.sno\nGROUP BY S.sno, sname\nORDER BY S.sno;' },
    { ds: 'sp', t: 'COUNT(*) vs COUNT(col) vs COUNT(DISTINCT col)', q: 'SELECT COUNT(*) AS all_rows, COUNT(sno) AS non_null_sno, COUNT(DISTINCT sno) AS distinct_suppliers\nFROM SP;' },
    { ds: 'sp', t: 'UPDATE then look (press Reset DB to undo)', q: "UPDATE SP SET qty = qty + 100 WHERE sno = 'S1';\nSELECT * FROM SP WHERE sno = 'S1';" },
    { ds: 'sp', t: 'Transaction: ROLLBACK undoes the DELETE', q: "BEGIN;\nDELETE FROM SP WHERE sno = 'S1';\nSELECT COUNT(*) AS during FROM SP;\nROLLBACK;\nSELECT COUNT(*) AS after_rollback FROM SP;" },
    { ds: 'concert', t: 'Referential integrity: RSVP for a student who does not exist', q: "INSERT INTO rsvp VALUES (9, 1, 'going');" },
    { ds: 'sp', t: 'Entity integrity: duplicate primary key', q: "INSERT INTO S VALUES ('S1', 'NEW', 10, 'ROME');" },
    { ds: 'sp', t: 'Alias in HAVING (works in SQLite, error in PostgreSQL)', q: 'SELECT sno, SUM(qty) AS total\nFROM SP\nGROUP BY sno\nHAVING total > 500;' },
    { ds: 'sp', t: 'Double quotes are identifiers, not strings', q: 'SELECT * FROM P WHERE color = "RED";' },
    { ds: 'movies', t: 'Worksheet 3 Q2b: artists NOT in a Lucas movie', q: "SELECT aName FROM Artists\nWHERE aID NOT IN (SELECT aID FROM Roles NATURAL JOIN Movies WHERE director = 'Lucas');" },
    { ds: 'movies', t: 'Worksheet 3 Q5: pairs of movies with the same director', q: 'SELECT M1.title, M2.title\nFROM Movies M1, Movies M2\nWHERE M1.director = M2.director AND M1.mID < M2.mID;' },
    { ds: 'courses', t: 'Lab 3 e: F2017 courses with current enrollment', q: "SELECT O.cNum, O.dept, O.oID, COUNT(T.sID) AS enrolled\nFROM Offering O LEFT JOIN Took T ON O.oID = T.oID\nWHERE O.term = 'F' AND O.year = 2017\nGROUP BY O.oID, O.cNum, O.dept\nORDER BY O.cNum;" },
    { ds: 'concert', t: 'Lab 4 c: going count incl. zero (LEFT JOIN + COALESCE)', q: "SELECT e.eid, e.title, COALESCE(g.cnt, 0) AS goingCount\nFROM events e LEFT JOIN (SELECT eid, COUNT(*) AS cnt FROM rsvp WHERE status = 'going' GROUP BY eid) g\n     ON e.eid = g.eid\nORDER BY e.eid;" },
    { ds: 'company', t: 'COMPANY: employees and their supervisors (self-join)', q: 'SELECT E.fname, E.lname, S.fname AS sup_fname, S.lname AS sup_lname\nFROM employee E LEFT JOIN employee S ON E.superssn = S.ssn\nORDER BY E.lname\nLIMIT 12;' },
    { ds: 'examjam', t: 'Exam Jam I Q1: GROUP BY a, f HAVING COUNT(*) > 1', q: 'SELECT a, f, SUM(c), SUM(d)\nFROM r, s, t\nWHERE b = c AND d = e\nGROUP BY a, f\nHAVING COUNT(*) > 1;' },
    { ds: 'examjam', t: 'Exam Jam I Q2: U NATURAL JOIN V, then FULL OUTER JOIN', q: 'SELECT * FROM U NATURAL JOIN V;\nSELECT * FROM U FULL OUTER JOIN V ON U.b = V.b;' },
    { ds: 'examjam', t: 'Exam Jam I Q3: double NOT EXISTS returns 3 three times', q: 'SELECT a FROM W W1\nWHERE NOT EXISTS (SELECT *\n                  FROM X\n                  WHERE NOT EXISTS (SELECT * FROM W W2\n                                    WHERE W2.a = W1.a\n                                      AND W2.b = X.b));' },
    { ds: 'quiz4', t: 'Quiz 4: ORDER BY x DESC, y', q: 'SELECT * FROM One ORDER BY x DESC, y;' },
    { ds: 'quiz4', t: 'Quiz 4: = (SELECT x FROM Two) is an error', q: 'SELECT * FROM One WHERE x = (SELECT x FROM Two);' },
    { ds: 'quiz4', t: 'Quiz 4: SELECT * with GROUP BY is an error', q: 'SELECT *\nFROM One\nGROUP BY x\nHAVING COUNT(y) > 2;' },
    { ds: 'quiz4', t: 'Quiz 4 Q1: Two EXCEPT (x, z of One)', q: 'SELECT * FROM Two\nEXCEPT\nSELECT x, z FROM One;' },
    { ds: 'le2', t: 'NULLs: = NULL never matches, IS NULL does', q: 'SELECT title FROM Movie WHERE director = NULL;\nSELECT title FROM Movie WHERE director IS NULL;' }
  ];
  function labHTML(id, opts) {
    opts = opts || {}; const ds = opts.ds || 'sp'; const list = opts.presets || PRESETS; LISTS[id] = list;
    return `<div class="lab" id="${id}" data-sqllab><div class="lh"><span class="tag">Live lab</span><b>${esc(opts.title || 'SQL playground')}</b><span class="refs">SQLite engine with PostgreSQL rules emulated</span></div>
      <div class="row"><label for="${id}-ds">Database</label><select id="${id}-ds">${Object.keys(App.SQLDATA).map(k => `<option value="${k}" ${k === ds ? 'selected' : ''}>${esc(App.SQLDATA[k].label)}</option>`).join('')}</select>
      ${list.length ? `<label for="${id}-pre">Example</label><select id="${id}-pre"><option value="">— pick an example —</option>${list.map((x, i) => `<option value="${i}">${esc(x.t)}</option>`).join('')}</select>` : ''}</div>
      <textarea id="${id}-src" rows="${opts.rows || 6}" spellcheck="false" aria-label="SQL query">${esc(opts.q || (list[0] ? list[0].q : 'SELECT * FROM S;'))}</textarea>
      <div class="row" style="margin-top:8px"><button class="btn pri" data-run>Run ▶</button><button class="btn" data-schema>Show tables</button><button class="btn" data-reset title="Reload the original data">Reset DB</button><span class="refs"><span class="kbd">Ctrl</span>/<span class="kbd">⌘</span>+<span class="kbd">Enter</span> runs. Several statements separated by <code>;</code> run in order.</span></div>
      <div class="out" aria-live="polite"><p class="refs">Loading SQL engine…</p></div></div>`;
  }
  const LISTS = {};
  function labMount(root, opts) {
    opts = opts || {};
    $$('[data-sqllab]', root).forEach(el => {
      if (el.dataset.mounted) return; el.dataset.mounted = 1;
      const id = el.id, src = $('textarea', el), out = $('.out', el), ds = $(`#${CSS.escape(id)}-ds`, el), pre = $(`#${CSS.escape(id)}-pre`, el);
      const list = LISTS[id] || PRESETS; let db = null;
      function fresh() { if (db) db.close(); db = newDB(ds.value); }
      function run() { try { if (!db) fresh(); out.innerHTML = runHTML(db, src.value); } catch (e) { out.innerHTML = resultHTML({ err: translate(e) }); } }
      ready().then(() => { fresh(); if (el.dataset.autorun !== '0') run(); else out.innerHTML = ''; }).catch(e => { out.innerHTML = `<p class="err">${esc(e.message)}</p>`; });
      ds.addEventListener('change', () => { if (!MOD) return; fresh(); out.innerHTML = schemaHTML(db); });
      if (pre) pre.addEventListener('change', () => { if (pre.value === '') return; const p = list[+pre.value]; if (ds.value !== p.ds) { ds.value = p.ds; } if (MOD) fresh(); src.value = p.q; run(); });
      $('[data-run]', el).addEventListener('click', run);
      $('[data-schema]', el).addEventListener('click', () => { if (!MOD) return; if (!db) fresh(); out.innerHTML = schemaHTML(db); });
      $('[data-reset]', el).addEventListener('click', () => { if (!MOD) return; fresh(); out.innerHTML = '<p class="okt">Database reloaded with the original rows.</p>'; });
      src.addEventListener('keydown', e => { if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') { e.preventDefault(); run(); } });
    });
  }

  /* ---------- exercise widget (auto-checked) ---------- */
  const EX = {};
  function exHTML(id, list, title) {
    EX[id] = list;
    const done = App.S.map('sqlx');
    return `<div class="lab" id="${id}" data-sqlex><div class="lh"><span class="tag">Auto-checked</span><b>${esc(title || 'SQL exercises')}</b><span class="refs" data-score></span></div>
      <div class="chips" data-list>${list.map((x, i) => `<button data-i="${i}" class="${i === 0 ? 'on' : ''}">${done[x.id] ? '✓ ' : ''}${esc(x.short || 'Q' + (i + 1))}</button>`).join('')}</div>
      <div data-q></div>
      <textarea rows="7" spellcheck="false" aria-label="Your SQL answer"></textarea>
      <div class="row" style="margin-top:8px"><button class="btn pri" data-check>Check answer</button><button class="btn" data-run>Run only</button><button class="btn" data-hint>Hint</button><button class="btn" data-sol>Show solution</button><button class="btn" data-schema>Tables</button></div>
      <div class="out" aria-live="polite"></div></div>`;
  }
  function exMount(root) {
    $$('[data-sqlex]', root).forEach(el => {
      if (el.dataset.mounted) return; el.dataset.mounted = 1;
      const list = EX[el.id]; let i = 0; const ta = $('textarea', el), out = $('.out', el), qbox = $('[data-q]', el);
      const drafts = {};
      function score() { const d = App.S.map('sqlx'); $('[data-score]', el).textContent = `${list.filter(x => d[x.id]).length}/${list.length} solved`; }
      function show(k) {
        drafts[list[i].id] = ta.value; i = k; const x = list[i];
        $$('[data-list] button', el).forEach((b, j) => b.classList.toggle('on', j === i));
        qbox.innerHTML = `<div class="q" style="margin-bottom:10px"><div class="qmeta"><span class="tag g">${esc(App.SQLDATA[x.ds].label.split(' (')[0].split(':')[0])}</span>${x.src ? `<span class="tag">${esc(x.src)}</span>` : ''}${x.hot ? '<span class="tag hot">exam-style</span>' : ''}</div><div class="qt">${x.t}</div>${x.expect ? `<div class="refs">Expected: ${x.expect}</div>` : ''}</div>`;
        ta.value = drafts[x.id] !== undefined ? drafts[x.id] : (x.start || '');
        out.innerHTML = '';
      }
      $('[data-list]', el).addEventListener('click', e => { const b = e.target.closest('button'); if (b) show(+b.dataset.i); });
      $('[data-check]', el).addEventListener('click', () => ready().then(() => {
        const x = list[i]; const r = compare(x.ds, ta.value, x.ref);
        out.innerHTML = r.html + (r.ok && x.why ? `<div class="why">${x.why}</div>` : '');
        if (r.ok) { App.S.put('sqlx', x.id, 1); const b = $$('[data-list] button', el)[i]; if (!/^✓/.test(b.textContent)) b.textContent = '✓ ' + b.textContent; score(); }
      }));
      $('[data-run]', el).addEventListener('click', () => ready().then(() => { const db = newDB(list[i].ds); try { out.innerHTML = runHTML(db, ta.value); } finally { db.close(); } }));
      $('[data-hint]', el).addEventListener('click', () => { out.innerHTML = `<div class="note">${list[i].hint || 'Break the question into: which tables (FROM), which rows (WHERE), per what (GROUP BY), which output (SELECT).'}</div>`; });
      $('[data-sol]', el).addEventListener('click', () => ready().then(() => { const x = list[i]; const db = newDB(x.ds); try { out.innerHTML = `<div class="stitle">Reference solution</div><pre><code>${esc(x.ref)}</code></pre>${x.why ? `<div class="why">${x.why}</div>` : ''}${runHTML(db, x.ref)}`; } finally { db.close(); } }));
      $('[data-schema]', el).addEventListener('click', () => ready().then(() => { const db = newDB(list[i].ds); try { out.innerHTML = schemaHTML(db); } finally { db.close(); } }));
      ta.addEventListener('keydown', e => { if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') { e.preventDefault(); $('[data-check]', el).click(); } });
      show(0); score();
    });
  }

  App.SQL = { ready, newDB, execAll, runHTML, resultHTML, query, compare, schemaHTML, rewrite, splitStatements, fmt };
  App.SQLlab = { html: labHTML, mount: labMount, PRESETS };
  App.SQLex = { html: exHTML, mount: exMount };
})();
