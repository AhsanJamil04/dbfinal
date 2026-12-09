/* Chapter: SQL DML (Weeks 3-4) */
(function () {
  const { esc, $, $$, relHTML } = App;
  const Q = App.quick, T = App.trap, W = App.why, D = App.def;

  /* ---------- logical processing order visualizer ---------- */
  const PIPE = [
    { t: 'Exam Jam I Q1: r, s, t with GROUP BY a, f HAVING COUNT(*) > 1', ds: 'examjam', from: 'r, s, t', where: 'b = c AND d = e', group: 'a, f', having: 'COUNT(*) > 1', select: 'a, f, SUM(c), SUM(d)', order: '' },
    { t: 'Quiz 4 Q3: SELECT x, COUNT(x) AS y FROM One GROUP BY x ORDER BY x DESC', ds: 'quiz4', from: 'One', where: '', group: 'x', having: '', select: 'x, COUNT(x) AS y', order: 'x DESC' },
    { t: 'SP: suppliers with at least 2 shipments of more than 100', ds: 'sp', from: 'SP', where: 'qty > 100', group: 'sno', having: 'COUNT(*) >= 2', select: 'sno, COUNT(*) AS shipments, SUM(qty) AS total', order: 'total DESC' },
    { t: 'Lab 4 b: going count per event', ds: 'concert', from: 'rsvp NATURAL JOIN events', where: "status = 'going'", group: 'eid, title', having: '', select: 'eid, title, COUNT(*) AS goingCount', order: 'eid' },
    { t: 'Quiz 4 data: x, y ordered by x DESC, then y', ds: 'quiz4', from: 'One', where: 'z > 2', group: '', having: '', select: 'x, y', order: 'x DESC, y' }
  ];
  function pipeHTML() {
    return `<div class="lab" data-pipe><div class="lh"><span class="tag">Animated</span><b>How PostgreSQL evaluates a SELECT, clause by clause</b></div>
      <div class="row"><label for="pp-s">Query</label><select id="pp-s">${PIPE.map((p, i) => `<option value="${i}">${esc(p.t)}</option>`).join('')}</select></div>
      <pre data-sql></pre><div class="chips" data-stages></div><div data-out aria-live="polite"><p class="refs">Loading the SQL engine…</p></div></div>`;
  }
  function pipeMount(root) {
    const el = $('[data-pipe]', root); if (!el) return;
    const sel = $('#pp-s', el), out = $('[data-out]', el), chips = $('[data-stages]', el), pre = $('[data-sql]', el);
    let stage = 0, dbs = {};
    const ex = (db, sql) => { const r = db.exec(sql)[0]; return r ? { cols: r.columns, rows: r.values.map(x => x.map(App.SQL.fmt)) } : { cols: [], rows: [] }; };
    function draw() {
      const p = PIPE[+sel.value]; const db = dbs[p.ds] || (dbs[p.ds] = App.SQL.newDB(p.ds));
      const full = `SELECT ${p.select}\nFROM ${p.from}${p.where ? `\nWHERE ${p.where}` : ''}${p.group ? `\nGROUP BY ${p.group}` : ''}${p.having ? `\nHAVING ${p.having}` : ''}${p.order ? `\nORDER BY ${p.order}` : ''};`;
      pre.textContent = full;
      const st = [['FROM', 1], ['WHERE', !!p.where], ['GROUP BY', !!p.group], ['HAVING', !!p.having], ['SELECT', 1], ['ORDER BY', !!p.order]];
      chips.innerHTML = st.map((s, i) => `<button data-k="${i}" class="${i === stage ? 'on' : ''}" ${s[1] ? '' : 'disabled title="not in this query"'}>${i + 1}. ${s[0]}</button>`).join('') + `<button data-nx>Next ▶</button>`;
      const base = `SELECT * FROM ${p.from}${p.where ? ` WHERE ${p.where}` : ''}`;
      const W0 = `WITH base AS (${base}) `;
      let h = '';
      try {
        if (stage === 0) { const r = ex(db, `SELECT * FROM ${p.from}`); h = `<p><b>FROM</b> builds the working table first: ${/,/.test(p.from) ? 'a comma list is a <b>Cartesian product</b>' : /JOIN/i.test(p.from) ? 'the join is computed' : 'one table'}, giving <b>${r.rows.length}</b> rows and ${r.cols.length} columns. Nothing else is known yet: not even the aliases defined in SELECT.</p>` + relHTML(r, { cap: '<b>after FROM</b>' }); }
        if (stage === 1) { const all = ex(db, `SELECT * FROM ${p.from}`), r = ex(db, base); const keep = r.rows.map(x => JSON.stringify(x)); const used = {}; h = `<p><b>WHERE ${esc(p.where)}</b> tests each row on its own; ${r.rows.length} of ${all.rows.length} rows survive. Aggregates like COUNT cannot appear here, because groups do not exist yet.</p>` + relHTML(all, { cap: '<b>rows tested by WHERE</b>', rowCls: i => { const k = JSON.stringify(all.rows[i]); const n = keep.filter(x => x === k).length; used[k] = (used[k] || 0) + 1; return used[k] <= n ? 'new' : 'lo'; } }); }
        if (stage === 2) { const r = ex(db, `${W0}SELECT * FROM base ORDER BY ${p.group}`); const gi = p.group.split(',').map(s => r.cols.findIndex(c => c.toLowerCase() === s.trim().toLowerCase())); const keys = []; r.rows.forEach(x => { const k = JSON.stringify(gi.map(i => x[i])); if (!keys.includes(k)) keys.push(k); }); h = `<p><b>GROUP BY ${esc(p.group)}</b> sorts the surviving rows into <b>${keys.length}</b> groups (alternating shading). From here on, each group becomes <b>one</b> output row, so SELECT may only use the grouping columns and aggregates.</p>` + relHTML({ cols: ['group'].concat(r.cols), rows: r.rows.map(x => [gi.map(i => x[i]).join(', ')].concat(x)) }, { rowCls: i => keys.indexOf(JSON.stringify(gi.map(k => r.rows[i][k]))) % 2 ? 'hi' : '', cap: '<b>groups</b>' }); }
        if (stage === 3) { const r = ex(db, `${W0}SELECT * FROM base ORDER BY ${p.group}`); const ok = ex(db, `${W0}SELECT ${p.group} FROM base GROUP BY ${p.group} HAVING ${p.having}`).rows.map(x => JSON.stringify(x)); const gi = p.group.split(',').map(s => r.cols.findIndex(c => c.toLowerCase() === s.trim().toLowerCase())); h = `<p><b>HAVING ${esc(p.having)}</b> tests each <b>group</b> (WHERE tested rows). ${ok.length} group${ok.length === 1 ? '' : 's'} pass; the struck rows belong to groups that are dropped.</p>` + relHTML({ cols: ['group'].concat(r.cols), rows: r.rows.map(x => [gi.map(i => x[i]).join(', ')].concat(x)) }, { rowCls: i => ok.includes(JSON.stringify(gi.map(k => r.rows[i][k]))) ? 'new' : 'lo', cap: '<b>groups tested by HAVING</b>' }); }
        if (stage === 4) { const r = ex(db, `${W0}SELECT ${p.select} FROM base${p.group ? ` GROUP BY ${p.group}` : ''}${p.having ? ` HAVING ${p.having}` : ''}`); h = `<p><b>SELECT ${esc(p.select)}</b> computes the output columns${p.group ? ' once per group' : ' once per row'}. Aliases are created <b>here</b>, which is why WHERE and HAVING cannot use them in PostgreSQL. Row order is <b>not</b> guaranteed yet.</p>` + relHTML(r, { cap: '<b>after SELECT</b>' }); }
        if (stage === 5) { const r = App.SQL.query(db, full); h = `<p><b>ORDER BY ${esc(p.order)}</b> sorts last, so it <i>can</i> use SELECT aliases. ${/DESC/i.test(p.order) ? 'DESC applies only to the column right before it; any later column is ascending unless it says DESC too.' : ''}</p>` + relHTML({ cols: r.cols, rows: r.rows.map(x => x.map(App.SQL.fmt)) }, { cap: '<b>final result</b>' }); }
      } catch (e) { h = `<p class="err">${esc(e.message)}</p>`; }
      out.innerHTML = h;
    }
    chips.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.disabled) return; const p = PIPE[+sel.value]; const has = [1, !!p.where, !!p.group, !!p.having, 1, !!p.order]; if (b.dataset.nx !== undefined) { do { stage = (stage + 1) % 6; } while (!has[stage]); } else stage = +b.dataset.k; draw(); });
    sel.addEventListener('change', () => { stage = 0; draw(); });
    App.SQL.ready().then(draw).catch(e => { out.innerHTML = `<p class="err">${esc(e.message)}</p>`; });
  }

  /* ---------- ORDER BY trainer ---------- */
  function orderHTML() {
    const o = c => `<option>${c}</option>`;
    return `<div class="lab" data-order><div class="lh"><span class="tag">Interactive</span><b>ORDER BY trainer on Quiz 4's table One</b></div>
      <div class="row"><label>1st key <select data-k1>${['x', 'y', 'z'].map(o).join('')}</select><select data-d1><option>ASC</option><option selected>DESC</option></select></label>
      <label>2nd key <select data-k2><option value="">none</option>${['x', 'y', 'z'].map(c => `<option ${c === 'y' ? 'selected' : ''}>${c}</option>`).join('')}</select><select data-d2><option>ASC</option><option>DESC</option></select></label></div>
      <pre data-sql></pre><div data-out></div></div>`;
  }
  function orderMount(root) {
    const el = $('[data-order]', root); if (!el) return; let db;
    function draw() {
      const k1 = $('[data-k1]', el).value, d1 = $('[data-d1]', el).value, k2 = $('[data-k2]', el).value, d2 = $('[data-d2]', el).value;
      const sql = `SELECT x, y, z FROM One ORDER BY ${k1}${d1 === 'DESC' ? ' DESC' : ''}${k2 ? `, ${k2}${d2 === 'DESC' ? ' DESC' : ''}` : ''};`;
      $('[data-sql]', el).textContent = sql;
      const r = App.SQL.query(db, sql); const i1 = r.cols.indexOf(k1);
      $('[data-out]', el).innerHTML = relHTML({ cols: r.cols, rows: r.rows }, { cellCls: (i, j) => r.cols[j] === k1 ? 'cellhi' : '', rowCls: i => i && r.rows[i][i1] !== r.rows[i - 1][i1] ? '' : '' }) + `<p class="refs">Highlighted column = 1st key. Rows that tie on ${k1} are ordered by ${k2 ? `${k2} ${d2}` : 'nothing (arbitrary order)'}.</p>`;
    }
    el.addEventListener('change', draw);
    App.SQL.ready().then(() => { db = App.SQL.newDB('quiz4'); draw(); }).catch(e => { $('[data-out]', el).innerHTML = `<p class="err">${esc(e.message)}</p>`; });
  }

  /* ---------- division grid ---------- */
  const DIV = [
    { t: 'all BLUE parts (Lab 1 Q4)', w: "color = 'BLUE'" },
    { t: 'all RED parts', w: "color = 'RED'" },
    { t: 'every part supplied by S2', w: "pno IN (SELECT pno FROM SP WHERE sno = 'S2')" },
    { t: 'ALL parts', w: '1 = 1' }
  ];
  function divHTML() {
    return `<div class="lab" data-divgrid><div class="lh"><span class="tag">Interactive</span><b>Division as a grid: suppliers who supply …</b></div>
      <div class="row"><label for="dg-s">Divisor</label><select id="dg-s">${DIV.map((d, i) => `<option value="${i}">${esc(d.t)}</option>`).join('')}</select></div><div data-out></div></div>`;
  }
  function divMount(root) {
    const el = $('[data-divgrid]', root); if (!el) return; let db;
    function draw() {
      const d = DIV[+$('#dg-s', el).value];
      const parts = db.exec(`SELECT pno FROM P WHERE ${d.w} ORDER BY pno`)[0]; const P = parts ? parts.values.map(x => x[0]) : [];
      const S = db.exec('SELECT sno, sname FROM S ORDER BY sno')[0].values;
      const has = new Set(db.exec('SELECT sno, pno FROM SP')[0].values.map(x => x[0] + '|' + x[1]));
      const ans = App.SQL.query(db, `SELECT sname FROM S WHERE NOT EXISTS (SELECT * FROM P WHERE ${d.w} AND NOT EXISTS (SELECT * FROM SP WHERE SP.sno = S.sno AND SP.pno = P.pno)) ORDER BY sname;`).rows.map(r => r[0]);
      let h = `<table class="t"><tr><th>supplier</th>${P.map(p => `<th>${p}</th>`).join('')}<th>verdict</th></tr>`;
      S.forEach(([sno, sname]) => { const miss = P.filter(p => !has.has(sno + '|' + p)); h += `<tr class="${miss.length ? '' : 'new'}"><td>${sno} ${sname}</td>${P.map(p => has.has(sno + '|' + p) ? '<td class="okt">✓</td>' : '<td class="badt">✗</td>').join('')}<td>${miss.length ? `missing ${miss.join(', ')}` : '<b>supplies all</b>'}</td></tr>`; });
      h += '</table>';
      h += `<p>Read the double NOT EXISTS row by row: for supplier s, "there does <b>not exist</b> a ${esc(d.t.replace(/^(all|every|ALL) /, ''))} part p for which there does <b>not exist</b> a shipment (s, p)". A single ✗ in the row is exactly a part that makes the inner NOT EXISTS true, so the outer NOT EXISTS fails.</p>
        <pre>SELECT sname FROM S
WHERE NOT EXISTS (SELECT * FROM P
                  WHERE ${d.w}
                  AND NOT EXISTS (SELECT * FROM SP
                                  WHERE SP.sno = S.sno AND SP.pno = P.pno));</pre>
        <div class="okbox">Query result: <b>${ans.length ? ans.map(esc).join(', ') : '(0 rows)'}</b> — the same suppliers whose row has no ✗.${P.length ? '' : ' The divisor is empty, so every supplier qualifies vacuously.'}</div>`;
      $('[data-out]', el).innerHTML = h;
    }
    el.addEventListener('change', draw);
    App.SQL.ready().then(() => { db = App.SQL.newDB('sp'); draw(); }).catch(e => { $('[data-out]', el).innerHTML = `<p class="err">${esc(e.message)}</p>`; });
  }

  /* ---------- auto-checked exercises ---------- */
  const EX = [
    { id: 'l2-1a', ds: 'sp', short: 'Lab 2 1a', src: 'Lab 2 Q1a', t: 'Supplier names for suppliers who supply at least one RED part, ascending by name. Use a Cartesian product (comma list in FROM).', ref: "SELECT DISTINCT sname FROM S, SP, P WHERE S.sno = SP.sno AND SP.pno = P.pno AND color = 'RED' ORDER BY sname;", hint: 'Three tables in FROM, two join conditions, one colour test. Will a supplier of two red parts appear twice?', why: 'A comma list is a Cartesian product; the WHERE join conditions turn it into a join. DISTINCT is needed because a supplier of two red parts would appear twice.' },
    { id: 'l2-2', ds: 'sp', short: 'Lab 2 Q2', src: 'Lab 2 Q2', t: 'All pairs of supplier numbers (as <code>"SuppNo#1"</code>, <code>"SuppNo#2"</code>) where both suppliers live in a city containing the letter N. Order by the first, then the second.', ref: `SELECT X.sno AS "SuppNo#1", Y.sno AS "SuppNo#2" FROM S X, S Y WHERE X.city LIKE '%N%' AND Y.city LIKE '%N%' AND X.sno < Y.sno ORDER BY X.sno, Y.sno;`, hint: 'Self-join S with two aliases. How do you avoid (S1,S1) and both (S1,S4) and (S4,S1)?', why: 'X.sno &lt; Y.sno removes self-pairs and mirrored duplicates. LIKE is case-sensitive in PostgreSQL, and the cities are stored in capitals, so \'%N%\' (not \'%n%\').', hot: 1 },
    { id: 'l2-3', ds: 'sp', short: 'Lab 2 Q3', src: 'Lab 2 Q3', t: 'Names of suppliers who supply at least one of the parts supplied by S2. Ascending by name. Use IN.', ref: "SELECT DISTINCT sname FROM S, SP WHERE S.sno = SP.sno AND pno IN (SELECT pno FROM SP WHERE sno = 'S2') ORDER BY sname;", hint: 'The subquery returns S2\'s parts. JONES (S2) itself is part of the expected answer.', why: 'IN accepts a multi-row subquery. Expected: ADAMS, BLAKE, JONES.' },
    { id: 'l2-4a', ds: 'sp', short: 'Lab 2 4a', src: 'Lab 2 Q4a', t: 'sno and sname of suppliers who do <b>not</b> supply any RED part, ascending by sno. Use a subquery.', ref: "SELECT sno, sname FROM S WHERE sno NOT IN (SELECT sno FROM SP NATURAL JOIN P WHERE color = 'RED') ORDER BY sno;", hint: 'Find the suppliers who DO supply a red part, then take everyone else with NOT IN.', why: 'A negative query needs set difference: all suppliers minus red-part suppliers. <code>WHERE color &lt;&gt; \'RED\'</code> would wrongly keep suppliers who supply red and non-red parts. Expected: S2 JONES, S6 HENRY.', hot: 1 },
    { id: 'ws4-11', ds: 'sp', short: 'WS4 1.1', src: 'Worksheet 4 Q1.1 (fixed)', t: 'Each supplier number and the total number of parts they supply.', ref: 'SELECT sno, COUNT(*) FROM SP GROUP BY sno;', hint: 'The broken version had COUNT(*) with sno but no GROUP BY.', why: 'Mixing a plain column with an aggregate requires GROUP BY on that column.' },
    { id: 'ws4-14', ds: 'sp', short: 'WS4 1.4', src: 'Worksheet 4 Q1.4 (fixed)', t: 'Names of suppliers that supply the maximum quantity (in any single shipment).', ref: 'SELECT sname FROM S, SP WHERE S.sno = SP.sno AND qty = (SELECT MAX(qty) FROM SP);', hint: 'MAX cannot be used directly in WHERE. Compute it in a scalar subquery.', why: 'The subquery returns exactly one value, so = is safe here.', hot: 1 },
    { id: 'ws4-15', ds: 'sp', short: 'WS4 1.5', src: 'Worksheet 4 Q1.5 (fixed)', t: 'sno of suppliers who supply more than 2 parts, with the count.', ref: 'SELECT sno, COUNT(pno) FROM SP GROUP BY sno HAVING COUNT(pno) > 2;', hint: 'A condition on a COUNT belongs in HAVING, after GROUP BY.', why: 'WHERE runs before grouping, so it cannot see COUNT.', hot: 1 },
    { id: 'ws4-16', ds: 'sp', short: 'WS4 1.6', src: 'Worksheet 4 Q1.6 (fixed)', t: 'The number of different suppliers that supply at least one part.', ref: 'SELECT COUNT(DISTINCT sno) FROM SP;', hint: 'COUNT(sno) counts shipments, not suppliers.', why: 'COUNT(DISTINCT col) counts distinct non-null values.' },
    { id: 'div-blue', ds: 'sp', short: 'All blue', src: 'Lab 1 Q4 in SQL', t: 'Names of suppliers who supply <b>all</b> BLUE parts.', ref: "SELECT sname FROM S WHERE NOT EXISTS (SELECT * FROM P WHERE color = 'BLUE' AND NOT EXISTS (SELECT * FROM SP WHERE SP.sno = S.sno AND SP.pno = P.pno));", hint: 'Double NOT EXISTS: no blue part that this supplier does not supply.', why: 'Division in SQL. Alternative: GROUP BY sno HAVING COUNT(DISTINCT pno) = (SELECT COUNT(*) FROM P WHERE color = \'BLUE\') after restricting SP to blue parts.', hot: 1 },
    { id: 'ws3-2b', ds: 'movies', short: 'WS3 2b', src: 'Worksheet 3 Q2b', t: 'Names of all artists who have <b>not</b> acted in a movie directed by Lucas.', ref: "SELECT aName FROM Artists WHERE aID NOT IN (SELECT aID FROM Roles NATURAL JOIN Movies WHERE director = 'Lucas');", hint: 'First find artists who HAVE acted for Lucas.', why: 'Set difference again: everyone minus Lucas actors.' },
    { id: 'ws3-4', ds: 'movies', short: 'WS3 Q4', src: 'Worksheet 3 Q4', t: 'The various nationalities in the database (each once).', ref: 'SELECT DISTINCT nationality FROM Artists;', hint: 'SQL keeps duplicates unless told otherwise.', why: 'DISTINCT gives the set semantics that π has in RA.' },
    { id: 'ws3-5', ds: 'movies', short: 'WS3 Q5', src: 'Worksheet 3 Q5', t: 'Pairs of movie titles that have the same director (each pair once).', ref: 'SELECT m1.title, m2.title FROM Movies m1, Movies m2 WHERE m1.director = m2.director AND m1.mID < m2.mID;', hint: 'Self-join with aliases and a &lt; on the key.', why: '&lt; (not &lt;&gt;) prevents both (A,B) and (B,A).' },
    { id: 'l3-c', ds: 'courses', short: 'Lab 3 c', src: 'Lab 3 c', t: 'sID, firstName, lastName of all students who have <b>not</b> taken CIS 3530.', ref: "SELECT sID, firstName, lastName FROM Student WHERE sID NOT IN (SELECT sID FROM Took NATURAL JOIN Offering WHERE cNum = 3530 AND dept = 'CIS');", hint: 'A course is identified by (cNum, dept), and Took only knows oID: join Took with Offering.', why: 'Joining Student with Took and writing cNum &lt;&gt; 3530 would keep students who took 3530 and something else.' },
    { id: 'l3-f', ds: 'courses', short: 'Lab 3 f', src: 'Lab 3 f', t: 'sID, firstName, lastName of students who took CIS 3530 <b>more than once</b>, ordered by lastName, firstName.', ref: "SELECT sID, firstName, lastName FROM Student NATURAL JOIN Took NATURAL JOIN Offering WHERE cNum = 3530 AND dept = 'CIS' GROUP BY sID, firstName, lastName HAVING COUNT(*) > 1 ORDER BY lastName, firstName;", hint: 'Group by student, count their 3530 offerings.', why: 'Every non-aggregated SELECT column must be in GROUP BY in PostgreSQL (sID alone is the key, but list all three to be safe).' },
    { id: 'l4-a', ds: 'concert', short: 'Lab 4 a', src: 'Lab 4 a', t: 'sid and name of students who are \'going\' to the event titled \'Winter Beats Night\'.', ref: "SELECT sid, name FROM students NATURAL JOIN rsvp NATURAL JOIN events WHERE title = 'Winter Beats Night' AND status = 'going';", hint: 'Three tables: students, rsvp, events.', why: 'Expected: 1 Aisha, 2 Liam, 3 Noah.' },
    { id: 'l4-c', ds: 'concert', short: 'Lab 4 c', src: 'Lab 4 c', t: 'For <b>every</b> event: eid, title and the number of students going (0 if none), ordered by eid.', ref: "SELECT e.eid, e.title, COALESCE(COUNT(r.sid), 0) AS goingcount FROM events e LEFT JOIN rsvp r ON e.eid = r.eid AND r.status = 'going' GROUP BY e.eid, e.title ORDER BY e.eid;", hint: 'Inner joins drop events with no RSVPs: use LEFT JOIN, and put the status test in ON (not WHERE).', why: 'A WHERE r.status = \'going\' after a LEFT JOIN removes the null-padded rows again. COUNT(r.sid) counts only non-null sids, giving 0 for unmatched events.', hot: 1 },
    { id: 'q4-3', ds: 'quiz4', short: 'Quiz 4 Q3', src: 'Quiz 4 Q3', t: 'For each x in One, x and the number of rows with that x (call it y), highest x first.', ref: 'SELECT x, COUNT(x) AS y FROM One GROUP BY x ORDER BY x DESC;', hint: 'DESC must follow the column it applies to.', why: 'Expected (6,1), (5,2), (4,3), (1,3), (0,1). The order is checked.', hot: 1 },
    { id: 'co-a', ds: 'company', short: 'Hours/project', src: 'Exam Jam I Q4a style', t: 'For each project: pname and the total hours per week worked on it.', ref: 'SELECT pname, SUM(hours) FROM project, works_on WHERE pnumber = pno GROUP BY pname;', hint: 'Join project with works_on and group by project.', why: 'Same shape as Exam Jam I Q4(a): "for each X, total Y" = GROUP BY X with SUM(Y).' },
    { id: 'co-c', ds: 'company', short: 'Supervised', src: 'Exam Jam I Q4c style', t: 'fname, lname of employees directly supervised by Franklin Wong.', ref: "SELECT e.fname, e.lname FROM employee e, employee s WHERE e.superssn = s.ssn AND s.fname = 'Franklin' AND s.lname = 'Wong';", hint: 'Self-join employee: one copy as the worker, one as the supervisor.', why: 'Recursive relationships (SUPERVISION) become self-joins in SQL.' },
    { id: 'co-e', ds: 'company', short: 'No project', src: 'Exam Jam I Q4e style', t: 'fname, lname of employees who do not work on any project.', ref: 'SELECT fname, lname FROM employee e WHERE NOT EXISTS (SELECT * FROM works_on w WHERE w.essn = e.ssn);', hint: 'Correlated NOT EXISTS, or ssn NOT IN (SELECT essn FROM works_on).', why: 'NOT EXISTS is safest: NOT IN returns nothing if the subquery yields a NULL.' }
  ];

  App.chapter({
    id: 'sql', title: 'SQL: querying and changing data (DML)', short: 'SQL DML', week: 'Weeks 3-4',
    refs: 'Week3_part2_SQL_DML.pdf · Week4_SQL_DML.pdf · Labs 2-4 · Worksheets 3-4 · Quizzes 3-4 · Exam Jam I · Elmasri & Navathe 7e Ch. 6.3-6.4, 7.1',
    intro: 'The review lecture said SELECT is <b>heavily tested</b>, along with INSERT, UPDATE and DELETE. Every query box on this page runs real SQL against the course databases, with PostgreSQL\'s error rules emulated (GROUP BY, scalar subqueries, double quotes, case-sensitive LIKE).',
    sections: [
      { id: 'order', t: 'Logical order of a SELECT', h: () => `
        <p>You write SELECT first, but the DBMS logically evaluates <b>FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY</b> (Week3 p.11).</p>
        ${pipeHTML()}
        ${W('This order explains most SQL rules at once: WHERE cannot use aggregates (no groups yet); HAVING can (groups exist); neither can use SELECT aliases (not created yet) but ORDER BY can (it runs after SELECT).')}
        ${Q('Exam Jam I Q1: what does <code>SELECT a, f, SUM(c), SUM(d) FROM r, s, t WHERE b = c AND d = e GROUP BY a, f HAVING COUNT(*) &gt; 1</code> return? (Step through the first example above.)', ['(0,1,2,1), (1,0,1,2), (1,1,2,2)', '(0,1,1,1), (1,1,2,2)', 'An error: SUM needs DISTINCT', '(1,1,2,2) only'], 0, 'After the product and the two join conditions, the groups (a,f) = (0,1), (1,0), (1,1) each have two rows; summing c and d gives the three rows in the first choice.')}` },
      { id: 'where', t: 'WHERE: comparisons, LIKE, IN, BETWEEN, NULL', h: () => `
        <ul class="tight"><li>Comparison <code>= &lt;&gt; &lt; &lt;= &gt; &gt;=</code>, combined with AND, OR, NOT.</li><li><code>LIKE '%N%'</code>: % = any string, _ = one character. <b>Case-sensitive in PostgreSQL</b> (ILIKE ignores case).</li><li><code>BETWEEN 1970 AND 1979</code> is inclusive on both ends. <code>IN ('P2','P3')</code> tests membership.</li><li>Strings use <b>single quotes</b>. <code>"RED"</code> in PostgreSQL is a column name, which produces "column RED does not exist".</li></ul>
        <h3>NULL and three-valued logic</h3>
        <p>Any comparison with NULL is <b>UNKNOWN</b>, and WHERE keeps only rows that are TRUE. Use <code>IS NULL</code> / <code>IS NOT NULL</code> (Week3 p.21).</p>
        <table class="t"><tr><th>AND</th><th>T</th><th>U</th><th>F</th><th></th><th>OR</th><th>T</th><th>U</th><th>F</th></tr><tr><th>T</th><td>T</td><td>U</td><td>F</td><td></td><th>T</th><td>T</td><td>T</td><td>T</td></tr><tr><th>U</th><td>U</td><td>U</td><td>F</td><td></td><th>U</th><td>T</td><td>U</td><td>U</td></tr><tr><th>F</th><td>F</td><td>F</td><td>F</td><td></td><th>F</th><td>T</td><td>U</td><td>F</td></tr></table><p class="refs">NOT U = U.</p>
        ${App.SQLlab.html('sql-null', { ds: 'le2', title: 'Try it: NULL comparisons (Snow White has no director)', q: "SELECT title FROM Movie WHERE director = NULL;     -- 0 rows: = NULL is UNKNOWN\nSELECT title FROM Movie WHERE director IS NULL;   -- correct\nSELECT COUNT(*), COUNT(director) FROM Movie;      -- COUNT(col) skips NULLs", presets: [], rows: 4 })}
        ${T('<code>WHERE director &lt;&gt; \'Spielberg\'</code> does <b>not</b> return Snow White: NULL &lt;&gt; \'Spielberg\' is UNKNOWN, not TRUE.')}` },
      { id: 'orderby', t: 'ORDER BY', h: () => `
        <p><code>ORDER BY a DESC, b</code> sorts by a descending, and only <b>ties</b> on a are broken by b <b>ascending</b>. ASC is the default; DESC belongs to the single column before it. PostgreSQL puts NULLs last in ASC and first in DESC.</p>
        ${orderHTML()}
        ${Q('Quiz 4 Q3: <code>SELECT x, COUNT(x) AS y FROM One GROUP BY x ORDER BY x DESC;</code> with One.x = 4, 4, 4, 6, 0, 1, 1, 1, 5, 5. Which is the result?', ['(0,1), (1,3), (4,3), (5,2), (6,1)', '(6,1), (5,2), (4,3), (1,3), (0,1)', '(4,3), (1,3), (5,2), (6,1), (0,1)', '(6,1), (5,2), (4,3), (1,3)'], 1, 'Group sizes: 6→1, 5→2, 4→3, 1→3, 0→1, listed from highest x down. The first choice is the ASC order, the third sorts by count.')}
        ${T('<code>ORDER BY x, y DESC</code> is NOT "both descending". Only y is descending.')}` },
      { id: 'joins', t: 'Joins in SQL', h: () => `
        <table class="t"><tr><th>Form</th><th>Meaning</th></tr><tr><td><code>FROM S, SP WHERE S.sno = SP.sno</code></td><td>Cartesian product + selection (theta/equijoin), as in Lab 2 1a</td></tr><tr><td><code>FROM S JOIN SP ON S.sno = SP.sno</code></td><td>inner join; join condition in ON</td></tr><tr><td><code>FROM S NATURAL JOIN SP</code></td><td>joins on <b>all</b> same-named columns; common column appears once</td></tr><tr><td><code>FROM events e LEFT JOIN rsvp r ON …</code></td><td>keeps unmatched left rows with NULLs (Lab 4 c)</td></tr><tr><td><code>FROM S X, S Y</code></td><td>self-join using aliases (Lab 2 Q2)</td></tr></table>
        ${App.SQLlab.html('sql-joins', { ds: 'examjam', title: 'Exam Jam I Q2: natural vs full outer join', q: 'SELECT * FROM U NATURAL JOIN V;\nSELECT * FROM U FULL OUTER JOIN V ON U.b = V.b;', presets: [], rows: 3 })}
        ${T('An unqualified column that exists in two FROM tables is <b>ambiguous</b> (e.g., sno in S, SP). Qualify it: S.sno. With NATURAL JOIN the common column is merged, so plain sno is fine.')}` },
      { id: 'subq', t: 'Subqueries: IN, =, ANY/ALL, EXISTS, correlated', h: () => `
        ${D('IN / NOT IN', 'Compare a value with the <b>set</b> returned by a subquery (many rows allowed).', 'Week3 p.25-31')}
        ${D('= (scalar subquery)', 'The subquery must return <b>at most one row</b>. If it returns several, PostgreSQL raises "more than one row returned by a subquery used as an expression" at run time.', 'Worksheet 4 Q1.2 · Quiz 4 Q2e')}
        ${D('&gt; ALL / &gt;= ANY', '<code>qty &gt;= ALL (SELECT qty FROM SP)</code> is the maximum; <code>= ANY</code> is the same as IN.')}
        ${D('EXISTS / NOT EXISTS', 'True if the subquery returns at least one row / no rows. Usually <b>correlated</b>: the inner query refers to the outer row (S.sno), so it is re-evaluated for each outer row.', 'Week4 p.19-21')}
        ${App.SQLlab.html('sql-subq', { ds: 'sp', title: 'Worksheet 4 Q1.2: why = fails and IN works', q: "-- broken (Worksheet 4 Q1.2): the subquery returns several snos\nSELECT sname FROM S\nWHERE sno = (SELECT sno FROM SP WHERE pno IN ('P2', 'P3'));", presets: [{ t: 'Broken: = with a multi-row subquery', ds: 'sp', q: "SELECT sname FROM S\nWHERE sno = (SELECT sno FROM SP WHERE pno IN ('P2', 'P3'));" }, { t: 'Fixed: IN', ds: 'sp', q: "SELECT sname FROM S\nWHERE sno IN (SELECT sno FROM SP WHERE pno IN ('P2', 'P3'));" }, { t: 'Max with >= ALL', ds: 'sp', q: 'SELECT sno, qty FROM SP\nWHERE qty >= ALL (SELECT qty FROM SP);' }, { t: 'Correlated: above-average quantity for that supplier', ds: 'sp', q: 'SELECT sno, pno, qty FROM SP X\nWHERE qty > (SELECT AVG(qty) FROM SP Y WHERE Y.sno = X.sno);' }, { t: 'NOT EXISTS: suppliers with no shipments', ds: 'sp', q: 'SELECT sname FROM S\nWHERE NOT EXISTS (SELECT * FROM SP WHERE SP.sno = S.sno);' }], rows: 4 })}
        ${Q('Quiz 4 Q2: which of these have an error in PostgreSQL? (a) <code>… AND One.y &gt; MAX(One.x)</code> in WHERE; (c) <code>WHERE x IN (SELECT x FROM Two)</code>; (d) <code>SELECT * FROM One GROUP BY x HAVING COUNT(y) &gt; 2</code>; (e) <code>WHERE x = (SELECT x FROM Two)</code>.', ['(a)', '(c)', '(d)', '(e)'], [0, 2, 3], '(a) aggregate in WHERE; (d) SELECT * with GROUP BY x lists y and z, which are neither grouped nor aggregated; (e) Two has 4 rows, so the scalar subquery returns more than one row. (c) is fine: IN takes a set. This was the question that cost points on Quiz 4: (e) is a run-time error, still counted as failing.')}
        ${T('NOT IN with a subquery that returns a NULL yields <b>no rows</b> (x NOT IN (…, NULL) is never TRUE). NOT EXISTS does not have this problem.')}` },
      { id: 'setops', t: 'UNION, INTERSECT, EXCEPT', h: () => `
        <p>Operands must be <b>union-compatible</b> (same number of columns, compatible types). They remove duplicates; add ALL (UNION ALL, …) to keep them. Column names come from the <b>first</b> query.</p>
        ${Q('Quiz 4 Q1: Two = {(1,3), (4,11), (4,11), (5,5)}. What is <code>SELECT * FROM Two EXCEPT SELECT x, z FROM One</code>? (One has (x,z) pairs (4,8), (4,5), (4,2), (6,5), (0,6), (1,6), (1,6), (1,5), (5,2), (5,5).)', ['(5,5)', '(1,3), (4,11)', '(1,3), (4,11), (4,11)', 'Error: different column names'], 1, '(5,5) is removed because One contains x=5, z=5. EXCEPT removes duplicates, so (4,11) appears once. Column names need not match, only the number and types of columns.')}
        ${T('<code>SELECT * FROM S INTERSECT SELECT * FROM SP</code> (Worksheet 4 Q1.7) is an error: S has 4 columns, SP has 3. Intersect the sno columns instead.')}` },
      { id: 'agg', t: 'Aggregates, GROUP BY, HAVING', h: () => `
        <ul class="tight"><li>COUNT, SUM, AVG, MIN, MAX. <b>COUNT(*)</b> counts rows; <b>COUNT(col)</b> counts non-null values; <b>COUNT(DISTINCT col)</b> counts distinct non-null values. All others ignore NULLs.</li><li><b>GROUP BY restriction</b>: every SELECT column must be in GROUP BY or inside an aggregate (Week4 p.11-12).</li><li><b>HAVING</b> filters groups and may use aggregates; WHERE filters rows and may not (Week4 p.14-15).</li></ul>
        ${App.SQLlab.html('sql-agg', { ds: 'sp', title: 'Aggregates and GROUP BY errors', q: 'SELECT sno, COUNT(*), SUM(qty), MAX(qty)\nFROM SP\nGROUP BY sno\nHAVING COUNT(*) >= 2\nORDER BY sno;', presets: [{ t: 'Works: groups with at least 2 shipments', ds: 'sp', q: 'SELECT sno, COUNT(*), SUM(qty), MAX(qty)\nFROM SP\nGROUP BY sno\nHAVING COUNT(*) >= 2\nORDER BY sno;' }, { t: 'Error: Worksheet 4 Q1.1 (no GROUP BY)', ds: 'sp', q: 'SELECT sno, COUNT(*)\nFROM SP;' }, { t: 'Error: Worksheet 4 Q1.3 (sname not grouped)', ds: 'sp', q: 'SELECT sname, COUNT(*)\nFROM S, SP\nWHERE S.sno = SP.sno\nGROUP BY S.sno;' }, { t: 'Error: Worksheet 4 Q1.5 (COUNT in WHERE)', ds: 'sp', q: 'SELECT sno, COUNT(pno)\nFROM SP\nWHERE COUNT(pno) > 2\nGROUP BY sno;' }, { t: 'Error: alias used in HAVING', ds: 'sp', q: 'SELECT sno, COUNT(*) AS n\nFROM SP\nGROUP BY sno\nHAVING n > 2;' }, { t: 'COUNT(*) vs COUNT(col) vs COUNT(DISTINCT col)', ds: 'sp', q: 'SELECT COUNT(*), COUNT(sno), COUNT(DISTINCT sno) FROM SP;' }], rows: 5 })}
        ${T('An aggregate over zero rows: COUNT gives 0 but SUM/AVG/MAX give NULL. With GROUP BY, an empty input gives zero groups (no rows at all).')}` },
      { id: 'division', t: 'Division in SQL (double NOT EXISTS)', h: () => `
        <p>SQL has no ÷. "X that relate to <b>all</b> Y" becomes: <b>there is no Y that X does not relate to</b> (Week4 p.22-30).</p>
        ${divHTML()}
        ${App.stepperHTML({ id: 'sql-ej3', title: 'Exam Jam I Q3: trace a double NOT EXISTS by hand', problem: '<p>W(a, b) = {(1,2), (3,4), (5,6), (3,6), (3,8)}; X(b) = {4, 6, 8}.</p><pre>SELECT a FROM W W1\nWHERE NOT EXISTS (SELECT * FROM X\n   WHERE NOT EXISTS (SELECT * FROM W W2\n                     WHERE W2.a = W1.a AND W2.b = X.b));</pre>', refs: 'Exam Jam I Q3',
          steps: [{ t: 'Read it as division', h: '<p>Keep W1.a if no b in X is missing from W\'s b-values for that a. So we need each a\'s set of b values.</p>' },
          { t: 'a = 1', h: '<p>a = 1 has b ∈ {2}. X contains 4, which is missing ⇒ inner NOT EXISTS is TRUE for b=4 ⇒ outer NOT EXISTS is FALSE ⇒ row (1,2) is <b>not</b> output.</p>' },
          { t: 'a = 3', h: '<p>a = 3 has b ∈ {4, 6, 8} ⊇ X ⇒ for every X.b a matching W2 row exists ⇒ inner query empty ⇒ outer NOT EXISTS TRUE ⇒ output a = 3 <b>for each W1 row with a = 3</b>.</p>' },
          { t: 'a = 5', h: '<p>a = 5 has b ∈ {6}: 4 and 8 missing ⇒ not output.</p>' },
          { t: 'Count duplicates', h: '<p>The outer query runs once per W1 <b>row</b>, and there is no DISTINCT. W has three rows with a = 3, so the result is <b>3, 3, 3</b>.</p>' + W('A frequent trap: in RA the answer would be {3} (sets); SQL keeps one output row per qualifying W1 row.') }] })}` },
      { id: 'dml', t: 'INSERT, UPDATE, DELETE and transactions', h: () => `
        <pre>INSERT INTO S VALUES ('S7', 'PATEL', 20, 'GUELPH');
INSERT INTO S (sno, sname) VALUES ('S8', 'LEE');          -- other columns NULL
INSERT INTO S2 SELECT * FROM S WHERE city = 'PARIS';     -- insert query results
UPDATE SP SET qty = qty * 1.1 WHERE sno = 'S1';          -- no WHERE = every row
DELETE FROM SP WHERE pno = 'P2';                          -- no WHERE = every row</pre>
        <p>Every change is checked against the constraints; a violation rejects the <b>whole statement</b>. Inside <code>BEGIN … ROLLBACK</code> changes can be undone; <code>COMMIT</code> makes them permanent (see Transactions).</p>
        ${App.SQLlab.html('sql-dml', { ds: 'sp', title: 'Change data safely', q: "BEGIN;\nUPDATE SP SET qty = qty + 100 WHERE sno = 'S1';\nSELECT * FROM SP WHERE sno = 'S1';\nROLLBACK;\nSELECT * FROM SP WHERE sno = 'S1';", presets: [{ t: 'BEGIN / UPDATE / ROLLBACK', ds: 'sp', q: "BEGIN;\nUPDATE SP SET qty = qty + 100 WHERE sno = 'S1';\nSELECT * FROM SP WHERE sno = 'S1';\nROLLBACK;\nSELECT * FROM SP WHERE sno = 'S1';" }, { t: 'Duplicate primary key', ds: 'sp', q: "INSERT INTO S VALUES ('S1', 'NEW', 10, 'TORONTO');" }, { t: 'NULL primary key', ds: 'sp', q: "INSERT INTO S VALUES (NULL, 'NEW', 10, 'TORONTO');" }, { t: 'Foreign key violation (Lab 4 rsvp)', ds: 'concert', q: "INSERT INTO rsvp VALUES (9, 1, 'going');" }, { t: 'Delete with a subquery', ds: 'sp', q: "DELETE FROM SP WHERE sno IN (SELECT sno FROM S WHERE city = 'PARIS');\nSELECT * FROM SP;" }], rows: 5 })}
        ${T('UPDATE or DELETE <b>without WHERE</b> changes every row of the table.')}` },
      { id: 'ex', t: 'Auto-checked exercises', h: () => `<p>Write the query; <b>Check</b> runs it and compares the result with a reference answer as a multiset (order matters only when the question asks for an order). Hot topics are marked.</p>${App.SQLex.html('sql-ex', EX, 'SQL exercises from the labs, worksheets, quizzes and Exam Jam')}` },
      { id: 'lab', t: 'Free SQL playground', h: () => `<p>All course databases are loaded: SP, Movies, courses (Lab 3), concert (Lab 4), COMPANY, LE1, LE2, Exam Jam and Quiz 4 tables. Press <span class="kbd">Ctrl/⌘ Enter</span> to run.</p>${App.SQLlab.html('sql-free', { ds: 'sp' })}` },
      { id: 'sum', t: 'Summary & exam traps', h: () => `
        <ul class="tight"><li>FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY.</li><li>SELECT keeps duplicates (bag); DISTINCT and set operators remove them.</li><li>Negative queries ("not", "never", "no") need NOT IN / NOT EXISTS / EXCEPT, not &lt;&gt;.</li><li>"All / every" = division = double NOT EXISTS.</li><li>Scalar subquery with = must return ≤ 1 row; otherwise use IN.</li></ul>
        ${T('Strings use single quotes. Double quotes name identifiers in PostgreSQL.')}
        ${T('LIKE is case-sensitive in PostgreSQL: <code>city LIKE \'%n%\'</code> finds nothing in SP (cities are stored in capitals).')}
        ${T('Aliases from SELECT cannot be used in WHERE or HAVING; they can be used in ORDER BY.')}` }
    ]
  });
  const c = App.chapters[App.chapters.length - 1];
  const mountLabs = sec => { App.SQLlab.mount(sec); };
  c.sections.find(s => s.id === 'order').mount = pipeMount;
  c.sections.find(s => s.id === 'orderby').mount = orderMount;
  c.sections.find(s => s.id === 'division').mount = divMount;
  ['where', 'joins', 'subq', 'agg', 'dml', 'lab'].forEach(id => c.sections.find(s => s.id === id).mount = mountLabs);
  c.sections.find(s => s.id === 'ex').mount = sec => App.SQLex.mount(sec);
  App.SQL_EXERCISES = EX;
})();
