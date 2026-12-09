/* explore: visual explorers injected into the SQL chapter (joins, NULL / 3VL, correlated subqueries) */
(function () {
  const { $, $$, esc, relHTML } = App;
  const c = App.chapters.find(x => x.id === 'sql'); if (!c) return;
  const extend = (id, html, mount) => {
    const s = c.sections.find(x => x.id === id); if (!s) return;
    const h0 = s.h, m0 = s.mount;
    s.h = () => (typeof h0 === 'function' ? h0() : h0) + html();
    s.mount = el => { if (m0) m0(el); const box = $('[data-x="' + id + '"]', el); if (box) mount(box); };
  };

  /* ---------------- 1. join explorer ---------------- */
  const SL = { name: 'S', cols: ['sno', 'sname'], rows: [['S1', 'SMITH'], ['S2', 'JONES'], ['S3', 'BLAKE'], ['S6', 'HENRY']] };
  const SPR = { name: 'SP', cols: ['sno', 'pno'], rows: [['S1', 'P1'], ['S2', 'P3'], ['S2', 'P5'], ['S9', 'P2']] };
  const JT = {
    inner: { t: 'INNER JOIN', sql: 'SELECT * FROM S JOIN SP ON S.sno = SP.sno;', say: 'Only matching pairs. HENRY (no shipment) and the orphan S9 shipment both disappear.' },
    left: { t: 'LEFT JOIN', sql: 'SELECT * FROM S LEFT JOIN SP ON S.sno = SP.sno;', say: 'Every S row is kept. BLAKE and HENRY have no match, so the SP side is NULL.' },
    right: { t: 'RIGHT JOIN', sql: 'SELECT * FROM S RIGHT JOIN SP ON S.sno = SP.sno;', say: 'Every SP row is kept. The S9 shipment has no supplier, so the S side is NULL.' },
    full: { t: 'FULL OUTER JOIN', sql: 'SELECT * FROM S FULL JOIN SP ON S.sno = SP.sno;', say: 'Matches, plus unmatched rows from both sides, padded with NULL.' },
    cross: { t: 'CROSS JOIN (S, SP)', sql: 'SELECT * FROM S, SP;', say: 'Every S row with every SP row: 4 × 4 = 16 rows, most of them meaningless. A WHERE S.sno = SP.sno turns it into the inner join.' },
    natural: { t: 'NATURAL JOIN', sql: 'SELECT * FROM S NATURAL JOIN SP;', say: 'Same rows as the inner join, but the common column sno appears only once.' }
  };
  function joinRows(k) {
    const L = SL.rows, Rr = SPR.rows, out = [], usedL = new Set(), usedR = new Set();
    if (k === 'cross') { L.forEach((l, i) => Rr.forEach((r, j) => out.push({ row: l.concat(r), li: i, ri: j, m: l[0] === r[0] }))); return out; }
    L.forEach((l, i) => Rr.forEach((r, j) => { if (l[0] === r[0]) { usedL.add(i); usedR.add(j); out.push({ row: k === 'natural' ? [l[0], l[1], r[1]] : l.concat(r), li: i, ri: j, m: true }); } }));
    if (k === 'left' || k === 'full') L.forEach((l, i) => { if (!usedL.has(i)) out.push({ row: l.concat([null, null]), li: i, ri: -1, pad: 'R' }); });
    if (k === 'right' || k === 'full') Rr.forEach((r, j) => { if (!usedR.has(j)) out.push({ row: [null, null].concat(r), li: -1, ri: j, pad: 'L' }); });
    return out;
  }
  const joinHTML = () => `<div class="xbox" data-x="joins"><div class="xhead"><b>Join explorer</b><span class="refs">pick a join; hover a result row to see where it came from</span></div>
    <div class="seg" role="tablist">${Object.entries(JT).map(([k, v], i) => `<button class="${i ? '' : 'on'}" data-jk="${k}">${v.t}</button>`).join('')}</div>
    <pre data-jsql></pre><div class="xjoin"><div data-jl></div><div data-jr></div><div data-jo></div></div><p data-jsay class="xsay"></p></div>`;
  function joinMount(box) {
    let k = 'inner';
    const draw = () => {
      const res = joinRows(k), cols = k === 'natural' ? ['sno', 'sname', 'pno'] : ['S.sno', 'sname', 'SP.sno', 'pno'];
      const usedL = new Set(res.filter(r => r.li >= 0 && (k !== 'cross' || r.m)).map(r => r.li)), usedR = new Set(res.filter(r => r.ri >= 0 && (k !== 'cross' || r.m)).map(r => r.ri));
      $('[data-jsql]', box).textContent = JT[k].sql;
      $('[data-jl]', box).innerHTML = relHTML(SL, { rowCls: i => usedL.has(i) ? 'jm' : 'jx', nodim: true });
      $('[data-jr]', box).innerHTML = relHTML(SPR, { rowCls: i => usedR.has(i) ? 'jm' : 'jx', nodim: true });
      $('[data-jo]', box).innerHTML = relHTML({ cols, rows: res.map(r => r.row) }, { cap: `<b>${JT[k].t}</b> · ${res.length} rows`, nodim: true, rowCls: i => (res[i].pad ? 'new ' : '') + (k === 'cross' && !res[i].m ? 'lo' : '') });
      $$('[data-jo] tbody tr', box).forEach((tr, i) => { tr.dataset.li = res[i] ? res[i].li : -1; tr.dataset.ri = res[i] ? res[i].ri : -1; });
      $('[data-jsay]', box).textContent = JT[k].say;
      $$('[data-jk]', box).forEach(b => b.classList.toggle('on', b.dataset.jk === k));
    };
    box.addEventListener('click', e => { const b = e.target.closest('[data-jk]'); if (b) { k = b.dataset.jk; draw(); } });
    const hl = (li, ri) => { $$('[data-jl] tbody tr', box).forEach((tr, i) => tr.classList.toggle('src', i === li)); $$('[data-jr] tbody tr', box).forEach((tr, i) => tr.classList.toggle('src', i === ri)); };
    box.addEventListener('mouseover', e => { const tr = e.target.closest('[data-jo] tbody tr'); if (tr) hl(+tr.dataset.li, +tr.dataset.ri); });
    box.addEventListener('mouseleave', () => hl(-1, -1));
    draw();
  }
  extend('joins', joinHTML, joinMount);

  /* ---------------- 2. NULL / 3VL lab (real SQL engine) ---------------- */
  App.SQLDATA.nulllab = { label: 'NULL lab: Emp with missing values', sql: `CREATE TABLE Emp (eid INT PRIMARY KEY, name VARCHAR(10), dept VARCHAR(5), salary INT);
INSERT INTO Emp VALUES (1, 'Ana', 'CS', 60), (2, 'Ben', 'MATH', NULL), (3, 'Cai', NULL, 50), (4, 'Dee', 'CS', 40), (5, 'Eli', NULL, NULL);` };
  const NCONDS = ["dept = 'CS'", "dept <> 'CS'", 'dept IS NULL', 'dept IS NOT NULL', 'salary > 45', 'NOT (salary > 45)', "salary > 45 OR dept = 'CS'", "salary > 45 AND dept = 'CS'", 'dept = NULL', "dept IN ('CS', NULL)", "dept NOT IN ('CS', NULL)", 'salary = salary'];
  const nullHTML = () => `<div class="xbox" data-x="where"><div class="xhead"><b>NULL lab: what does WHERE keep?</b><span class="refs">evaluated by the SQL engine, row by row</span></div>
    <div class="row"><label>WHERE <input data-nc list="nconds" value="dept <> 'CS'" style="width:min(340px,70vw)" spellcheck="false" autocomplete="off"></label><datalist id="nconds">${NCONDS.map(x => `<option value="${esc(x)}">`).join('')}</datalist><button class="btn sm pri" data-nrun>Evaluate</button></div>
    <div class="chips xchips">${NCONDS.map(x => `<button data-np="${esc(x)}">${esc(x)}</button>`).join('')}</div><div data-nout></div></div>`;
  function nullMount(box) {
    let db = null;
    const run = () => {
      const cond = $('[data-nc]', box).value.trim(); if (!cond) return;
      if (/;|--|\b(drop|delete|insert|update|create|alter)\b/i.test(cond)) { $('[data-nout]', box).innerHTML = '<p class="err">Enter only a condition.</p>'; return; }
      try {
        const r = db.exec(`SELECT eid, name, dept, salary, CASE WHEN (${cond}) THEN 'TRUE' WHEN NOT (${cond}) THEN 'FALSE' ELSE 'UNKNOWN' END FROM Emp ORDER BY eid`)[0];
        const rows = r.values, kept = rows.filter(x => x[4] === 'TRUE').length;
        $('[data-nout]', box).innerHTML = relHTML({ cols: ['eid', 'name', 'dept', 'salary', 'condition'], rows }, { cap: `<code>WHERE ${esc(cond)}</code> keeps <b>${kept}</b> of ${rows.length} rows`, nodim: true, rowCls: i => rows[i][4] === 'TRUE' ? 'new' : 'lo', cellCls: (i, j) => j === 4 ? ('v3 v' + rows[i][4][0]) : '' })
          + `<p class="xsay">${rows.some(x => x[4] === 'UNKNOWN') ? 'UNKNOWN rows are dropped exactly like FALSE rows: WHERE keeps only TRUE. ' : ''}${/=\s*NULL|<>\s*NULL/i.test(cond) ? '<b>= NULL is never TRUE</b>: use IS NULL. ' : ''}${/NOT IN[^)]*NULL/i.test(cond) ? '<b>NOT IN with a NULL in the list never returns TRUE.</b> ' : ''}${/OR/i.test(cond) ? 'TRUE OR UNKNOWN = TRUE; FALSE OR UNKNOWN = UNKNOWN. ' : ''}${/AND/i.test(cond) ? 'FALSE AND UNKNOWN = FALSE; TRUE AND UNKNOWN = UNKNOWN. ' : ''}${/^NOT/i.test(cond) ? 'NOT UNKNOWN is still UNKNOWN, so NULL salaries fail both a condition and its negation. ' : ''}</p>`;
      } catch (e) { $('[data-nout]', box).innerHTML = `<p class="err">${esc(e.message)}</p>`; }
    };
    box.addEventListener('click', e => { const p = e.target.closest('[data-np]'); if (p) { $('[data-nc]', box).value = p.dataset.np; run(); } if (e.target.closest('[data-nrun]')) run(); });
    $('[data-nc]', box).addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); run(); } });
    App.SQL.ready().then(() => { db = App.SQL.newDB('nulllab'); run(); }).catch(e => { $('[data-nout]', box).innerHTML = `<p class="err">${esc(e.message)}</p>`; });
  }
  extend('where', nullHTML, nullMount);

  /* ---------------- 3. correlated subquery stepper ---------------- */
  const SUBQ = [
    { t: 'EXISTS: suppliers of part P3', q: "SELECT sname FROM S\nWHERE EXISTS (SELECT * FROM SP\n              WHERE SP.sno = S.sno AND SP.pno = 'P3');", inner: s => `SELECT * FROM SP WHERE SP.sno = '${s}' AND SP.pno = 'P3'`, test: n => n > 0, rule: 'EXISTS is TRUE when the inner query returns at least one row.' },
    { t: 'NOT EXISTS: suppliers with no shipments', q: 'SELECT sname FROM S\nWHERE NOT EXISTS (SELECT * FROM SP WHERE SP.sno = S.sno);', inner: s => `SELECT * FROM SP WHERE SP.sno = '${s}'`, test: n => n === 0, rule: 'NOT EXISTS is TRUE when the inner query returns no rows.' },
    { t: 'Correlated scalar: above own average', q: 'SELECT sname FROM S\nWHERE status > (SELECT AVG(status) FROM S X WHERE X.city = S.city);', inner: (s, row) => `SELECT AVG(status) FROM S X WHERE X.city = '${row[3]}'`, test: (n, v, row) => v !== null && row[2] > v, scalar: true, rule: 'A scalar subquery returns one value, re-computed for each outer row (here: the average status of that supplier\'s city).' },
    { t: 'Double NOT EXISTS: supplies every part', q: 'SELECT sname FROM S\nWHERE NOT EXISTS (SELECT * FROM P\n  WHERE NOT EXISTS (SELECT * FROM SP\n    WHERE SP.sno = S.sno AND SP.pno = P.pno));', inner: s => `SELECT pno FROM P WHERE NOT EXISTS (SELECT * FROM SP WHERE SP.sno = '${s}' AND SP.pno = P.pno)`, test: n => n === 0, rule: 'The middle query lists the parts this supplier is <b>missing</b>. No missing part ⇒ supplies all.', missing: true }
  ];
  const subqHTML = () => `<div class="xbox" data-x="subq"><div class="xhead"><b>Correlated subquery stepper</b><span class="refs">the inner query runs once per outer row</span></div>
    <div class="seg">${SUBQ.map((x, i) => `<button class="${i ? '' : 'on'}" data-sq="${i}">${esc(x.t)}</button>`).join('')}</div>
    <pre data-sqq></pre><div class="row"><button class="btn sm" data-sqs="-1">◀ Prev row</button><button class="btn sm pri" data-sqs="1">Next outer row ▶</button><button class="btn sm" data-sqall>Run all</button><span class="refs" data-sqpos></span></div>
    <div class="xjoin2"><div data-sqo></div><div data-sqi></div></div><p class="xsay" data-sqsay></p></div>`;
  function subqMount(box) {
    let db = null, k = 0, i = -1, outer = null, verdicts = [];
    const reset = () => { i = -1; verdicts = []; outer = App.SQL.query(db, 'SELECT sno, sname, status, city FROM S ORDER BY sno'); draw(); };
    const evalRow = j => { const x = SUBQ[k], row = outer.rows[j], r = App.SQL.query(db, x.inner(row[0], row)); const v = x.scalar ? (r.rows[0] ? r.rows[0][0] : null) : null; return { r, v, ok: x.test(r.rows.length, v, row) }; };
    function draw() {
      const x = SUBQ[k];
      $('[data-sqq]', box).textContent = x.q;
      $$('[data-sq]', box).forEach(b => b.classList.toggle('on', +b.dataset.sq === k));
      $('[data-sqo]', box).innerHTML = relHTML({ cols: outer.cols.concat(['WHERE']), rows: outer.rows.map((r, j) => r.concat([verdicts[j] === undefined ? '' : verdicts[j] ? 'TRUE ✓' : 'FALSE'])) }, { cap: '<b>outer S</b>', nodim: true, rowCls: j => (j === i ? 'cur ' : '') + (verdicts[j] === true ? 'new' : verdicts[j] === false ? 'lo' : '') });
      $('[data-sqpos]', box).textContent = i < 0 ? 'press Next to start' : `outer row ${i + 1} of ${outer.rows.length}`;
      if (i < 0) { $('[data-sqi]', box).innerHTML = ''; $('[data-sqsay]', box).innerHTML = x.rule; return; }
      const row = outer.rows[i], e = evalRow(i);
      $('[data-sqi]', box).innerHTML = `<pre class="xinner">${esc(x.inner(row[0], row))}</pre>` + relHTML({ cols: e.r.cols, rows: e.r.rows.map(rr => rr.map(App.SQL.fmt)) }, { cap: `<b>inner result for ${esc(row[0])}</b>${x.missing ? ' (parts missing)' : ''}`, nodim: true });
      const done = verdicts.filter(v => v !== undefined).length === outer.rows.length;
      $('[data-sqsay]', box).innerHTML = `${x.rule} For <b>${esc(row[1])}</b>: ${x.scalar ? `inner value ${e.v === null ? 'NULL' : (+e.v).toFixed(2)}, ${row[2]} &gt; it is ${e.ok ? 'TRUE' : 'FALSE'}` : `${e.r.rows.length} inner row${e.r.rows.length === 1 ? '' : 's'}, so the condition is ${e.ok ? 'TRUE' : 'FALSE'}`}.${done ? ` <b>Result: ${outer.rows.filter((r, j) => verdicts[j]).map(r => esc(r[1])).join(', ') || 'no rows'}.</b>` : ''}`;
    }
    box.addEventListener('click', e => {
      if (!db) return;
      const q = e.target.closest('[data-sq]'); if (q) { k = +q.dataset.sq; reset(); return; }
      const s = e.target.closest('[data-sqs]'); if (s) { i = Math.max(-1, Math.min(outer.rows.length - 1, i + +s.dataset.sqs)); if (i >= 0) verdicts[i] = evalRow(i).ok; draw(); return; }
      if (e.target.closest('[data-sqall]')) { outer.rows.forEach((r, j) => { verdicts[j] = evalRow(j).ok; }); i = outer.rows.length - 1; draw(); }
    });
    App.SQL.ready().then(() => { db = App.SQL.newDB('sp'); reset(); }).catch(err => { $('[data-sqsay]', box).innerHTML = `<span class="err">${esc(err.message)}</span>`; });
  }
  extend('subq', subqHTML, subqMount);
})();
