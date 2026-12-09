/* Class quizzes: every CourseLink quiz (1-6, 8-10; there was no Quiz 7) with its data, the original
   options in their original order, the answer key and why each answer is right. No personal marks are stored. */
(function () {
  const { esc, $, $$, S } = App;
  const L = i => String.fromCharCode(97 + i);
  const strip = h => { const d = document.createElement('div'); d.innerHTML = h; return d.textContent.replace(/\s+/g, ' ').trim(); };
  const code = s => `<pre><code>${esc(s)}</code></pre>`;
  const rel = (name, cols, rows, pk) => App.relHTML({ name, cols, rows, pk }, { nodim: true });
  const mini = (cols, rows, note) => `<table class="t qzmini"><tr>${cols.map(c => `<th>${esc(c)}</th>`).join('')}</tr>${rows.map(r => `<tr>${r.map(v => `<td>${v === null ? '<span class="null">null</span>' : esc(v)}</td>`).join('')}</tr>`).join('')}</table>${note ? `<div class="refs">${note}</div>` : ''}`;
  const sch = (name, cols) => `<code class="qzsch">${esc(name)}(${cols.map(c => c[0] === '_' ? `<u><b>${esc(c.slice(1))}</b></u>` : esc(c)).join(', ')})</code>`;
  const N = s => `<span class="nopt">${s}</span>`;
  const NONE = 'None of the given choices';

  /* ---------- extra data for the labs ---------- */
  App.SQLDATA.quiz1 = { label: 'Quiz 1: dept and course', sql: `CREATE TABLE dept (dno INTEGER PRIMARY KEY, dname VARCHAR(20), profId VARCHAR(5));
CREATE TABLE course (courseCode INTEGER, courseName VARCHAR(40), courseCredit NUMERIC(3,1), courseType VARCHAR(10), dno INTEGER REFERENCES dept(dno), PRIMARY KEY (courseCode, dno));
INSERT INTO dept VALUES (60, 'SoCS', 'RC'), (61, 'Math', NULL);
INSERT INTO course VALUES (1050, 'Legacy Systems', 0.5, 'core', 60), (1300, 'Programming in C', 0.5, 'core', 60), (2500, 'Advanced concepts in C', 0.5, 'core', 60);` };
  App.SQLDATA.quiz8s = { label: 'Quiz 8 Section A: S referenced by SP (fk_s)', sql: `CREATE TABLE S (sno VARCHAR(3) CONSTRAINT pk_s PRIMARY KEY, sname VARCHAR(10), status INTEGER, city VARCHAR(10));
CREATE TABLE SP (sno VARCHAR(3) CONSTRAINT fk_s REFERENCES S(sno), pno VARCHAR(3), qty INTEGER, PRIMARY KEY (sno, pno));
INSERT INTO S VALUES ('S1', 'SMITH', 20, 'LONDON'), ('S4', 'CLARK', 20, 'LONDON'), ('S5', 'ADAMS', 30, 'ATHENS'), ('S6', 'HENRY', 12, 'GUELPH'), ('S2', 'JONES', 10, 'PARIS'), ('S3', 'BLAKE', 10, 'PARIS');
INSERT INTO SP VALUES ('S1', 'P1', 200), ('S2', 'P3', 400), ('S2', 'P5', 100), ('S3', 'P3', 200), ('S3', 'P4', 500), ('S4', 'P6', 300), ('S5', 'P2', 200), ('S5', 'P5', 500), ('S5', 'P6', 200), ('S5', 'P1', 100), ('S5', 'P3', 200), ('S5', 'P4', 800);` };
  App.RAlab.PRESETS.push(
    { ds: 'quiz', t: 'Quiz 2 Q5: π C (Rel1) removes duplicates', q: 'π[C](Rel1)' },
    { ds: 'quiz', t: 'Quiz 2 Q2 option c: σ on Rel1 × Rel2 keeps both C columns', q: 'σ[Rel1.C = Rel2.C](Rel1 × Rel2)' },
    { ds: 'movies', t: 'Quiz 2 Q6 option e: Artists ⋈ Movies has no common attribute', q: "π[title](σ[aName = 'Ford'](Artists) ⋈ Movies)" }
  );
  App.TXlab.PRESETS.push({ t: 'Quiz 10 Q2: precedence graph with a cycle', init: '', s: 'T1: read(X)\nT1: write(X)\nT2: read(X)\nT2: write(X)\nT2: read(Y)\nT2: write(Y)\nT1: read(Y)\nT1: write(Y)' });
  const raIdx = t => Math.max(0, App.RAlab.PRESETS.findIndex(p => p.t.startsWith(t)));
  const txIdx = (P, t) => Math.max(0, P.findIndex(p => p.t.startsWith(t)));

  /* ---------- diagrams ---------- */
  function erQ5() {
    const ent = (x, n) => `<rect class="ers" x="${x - 28}" y="88" width="56" height="36"/><text x="${x}" y="111" text-anchor="middle" font-weight="700">${n}</text>`;
    const dia = (x, n) => `<polygon class="ers" points="${x - 34},106 ${x},84 ${x + 34},106 ${x},128"/><text x="${x}" y="111" text-anchor="middle" font-weight="700">${n}</text>`;
    const att = (x, ex, n, key) => `<line class="ers2" x1="${ex}" y1="88" x2="${x}" y2="52"/><ellipse class="ers" cx="${x}" cy="36" rx="22" ry="16"/><text x="${x}" y="41" text-anchor="middle" ${key ? 'text-decoration="underline"' : ''}>${n}</text>`;
    const ln = (x1, x2) => `<line class="ers2" x1="${x1}" y1="106" x2="${x2}" y2="106"/>`;
    return `<svg class="er qzer" viewBox="0 0 680 140" role="img" aria-label="ER model: entity A (key a, attribute d) related N to 1 with B through R; B (key b, attribute e) related N to 1 with C through S; C (key c, attribute f) has total participation in S">
      ${ln(88, 166)}${ln(234, 312)}${ln(368, 446)}
      <line class="ers2" x1="514" y1="102" x2="592" y2="102"/><line class="ers2" x1="514" y1="110" x2="592" y2="110"/>
      ${att(30, 50, 'a', 1)}${att(95, 75, 'd')}${att(310, 330, 'b', 1)}${att(375, 355, 'e')}${att(590, 610, 'c', 1)}${att(655, 635, 'f')}
      ${ent(60, 'A')}${dia(200, 'R')}${ent(340, 'B')}${dia(480, 'S')}${ent(620, 'C')}
      <text x="127" y="98" text-anchor="middle" font-weight="700">N</text><text x="273" y="98" text-anchor="middle" font-weight="700">1</text>
      <text x="407" y="98" text-anchor="middle" font-weight="700">N</text><text x="553" y="95" text-anchor="middle" font-weight="700">1</text></svg>`;
  }
  // instance diagram: R = [[a, r, b]], S = [[b, s, c]] with 1-based numbers
  function inst(R, Sx) {
    const X = [40, 130, 220, 310, 400], Y = [34, 64], lab = ['A', 'R', 'B', 'S', 'C'];
    let s = `<svg class="qzinst" viewBox="0 0 440 96" role="img" aria-label="Relationship instance diagram">`;
    lab.forEach((l, i) => { s += `<text x="${X[i]}" y="11" text-anchor="middle" font-size="11" font-weight="700">${l}</text><ellipse cx="${X[i]}" cy="49" rx="28" ry="36" class="qzell"/>`; });
    const items = [['a1', 'a2'], R.map((_, k) => 'r' + (k + 1)), ['b1', 'b2'], Sx.map((_, k) => 's' + (k + 1)), ['c1', 'c2']];
    items.forEach((col, i) => col.forEach((t, k) => { s += `<text x="${X[i]}" y="${Y[k] + 4}" text-anchor="middle" font-size="12">${t}</text>`; }));
    const line = (c1, k1, c2, k2) => `<line x1="${X[c1] + 10}" y1="${Y[k1]}" x2="${X[c2] - 10}" y2="${Y[k2]}" class="qzlink"/>`;
    R.forEach(([a, b], k) => { s += line(0, a - 1, 1, k) + line(1, k, 2, b - 1); });
    Sx.forEach(([b, c], k) => { s += line(2, b - 1, 3, k) + line(3, k, 4, c - 1); });
    return s + '</svg>';
  }
  function pg(edges, self) {
    let s = `<svg class="qzpg" viewBox="0 -6 236 76" role="img" aria-label="Precedence graph"><defs><marker id="qzarr${edges.join('') + (self ? 's' : '')}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="currentColor"/></marker></defs>`;
    const mk = `url(#qzarr${edges.join('') + (self ? 's' : '')})`;
    if (edges.includes('12')) s += `<line x1="62" y1="${edges.includes('21') ? 28 : 35}" x2="156" y2="${edges.includes('21') ? 28 : 35}" stroke="currentColor" stroke-width="1.6" marker-end="${mk}"/>`;
    if (edges.includes('21')) s += `<line x1="158" y1="44" x2="64" y2="44" stroke="currentColor" stroke-width="1.6" marker-end="${mk}"/>`;
    if (self) s += `<path d="M52,16 C70,-4 86,18 62,26" fill="none" stroke="currentColor" stroke-width="1.6" marker-end="${mk}"/><path d="M192,16 C210,-4 226,18 202,26" fill="none" stroke="currentColor" stroke-width="1.6" marker-end="${mk}"/>`;
    s += `<circle cx="40" cy="36" r="22" class="qzell"/><text x="40" y="41" text-anchor="middle" font-style="italic" font-size="15">T1</text><circle cx="180" cy="36" r="22" class="qzell"/><text x="180" y="41" text-anchor="middle" font-style="italic" font-size="15">T2</text>`;
    return s + '</svg>';
  }
  const schedTable = (cols, rows) => `<table class="sch">${'<tr>' + cols.map(c => `<th>${esc(c)}</th>`).join('') + '</tr>'}${rows.map(r => `<tr>${r.map(v => `<td>${esc(v || '')}</td>`).join('')}</tr>`).join('')}</table>`;

  /* ---------- shared data ---------- */
  const SPdata = `<div class="rels">${rel('S', ['sno', 'sname', 'status', 'city'], [['S1', 'SMITH', 20, 'LONDON'], ['S2', 'JONES', 10, 'PARIS'], ['S3', 'BLAKE', 30, 'PARIS'], ['S4', 'CLARK', 20, 'LONDON'], ['S5', 'ADAMS', 30, 'ATHENS'], ['S6', 'HENRY', 12, 'GUELPH']], ['sno'])}
    ${rel('P', ['pno', 'pname', 'color', 'weight', 'city'], [['P1', 'NUT', 'RED', '12.00', 'LONDON'], ['P2', 'BOLT', 'GREEN', '17.00', 'PARIS'], ['P3', 'SCREW', 'BLUE', '17.00', 'ROME'], ['P4', 'SCREW', 'RED', '14.00', 'LONDON'], ['P5', 'CAN', 'BLUE', '12.00', 'PARIS'], ['P6', 'COG', 'RED', '19.00', 'LONDON']], ['pno'])}
    ${rel('SP', ['sno', 'pno', 'qty'], [['S1', 'P1', 200], ['S2', 'P3', 400], ['S2', 'P5', 100], ['S3', 'P3', 200], ['S3', 'P4', 500], ['S4', 'P6', 300], ['S5', 'P2', 200], ['S5', 'P5', 500], ['S5', 'P6', 200], ['S5', 'P1', 100], ['S5', 'P3', 200], ['S5', 'P4', 800]], ['sno', 'pno'])}</div>
    <p class="refs">S(<u>SNO</u>, sname, status, city) · P(<u>PNO</u>, pname, colour, weight, city) · SP(<u>SNO, PNO</u>, qty); SNO in SP references S, PNO in SP references P. Quiz 3 showed these instances as psql screenshots.</p>`;
  const ONE = [[4, 7, 8], [4, 11, 5], [4, 11, 2], [6, 11, 5], [0, 3, 6], [1, 3, 6], [1, 3, 6], [1, 3, 5], [5, 5, 2], [5, 2, 5]];
  const TWO = [[1, 3], [4, 11], [4, 11], [5, 5]];
  const sqlRes = (cols, rows) => `<pre class="qzres">${esc(' ' + cols.join(' | ') + '\n' + cols.map(c => '-'.repeat(c.length + 2)).join('+') + '\n' + rows.map(r => ' ' + r.join(' | ')).join('\n') + `\n(${rows.length} row${rows.length === 1 ? '' : 's'})`)}</pre>`;

  /* ================= THE QUIZZES ================= */
  const QZ = [
    {
      n: 1, t: 'Relational model, keys and integrity constraints', when: 'Week 2', max: 10, ch: ['model'],
      data: () => `<p>Schema used for questions 1 and 2 (primary keys underlined):</p>
        <ul class="tight"><li>${sch('course', ['_courseCode', 'courseName', 'courseCredit', 'courseType', '_dno'])}: dno references dept</li>
        <li>${sch('lab', ['_labId', 'courseCode', 'qtrCode', 'profId', 'time', 'length', 'days', 'room'])}: courseCode references course, profId references prof</li>
        <li>${sch('prof', ['_profId', 'fname', 'lname', 'position', 'dno', 'salary'])}: dno references dept</li>
        <li>${sch('dept', ['_dno', 'dname', 'profId'])}: profId references prof</li></ul>`,
      lab: () => App.SQLlab.html('qz-sql-1', { ds: 'quiz1', title: 'Quiz 1 Q2 in PostgreSQL rules: try each operation', rows: 4, presets: [
        { ds: 'quiz1', t: 'Q2: insert dept <62, Math, null>', q: "INSERT INTO dept VALUES (62, 'Math', NULL);\nSELECT * FROM dept;" },
        { ds: 'quiz1', t: 'Q2: insert course <1300, Programming, 0.5, null, null>', q: "INSERT INTO course VALUES (1300, 'Programming', 0.5, NULL, NULL);" },
        { ds: 'quiz1', t: 'Q2: delete dept where dno = 60', q: 'DELETE FROM dept WHERE dno = 60;' },
        { ds: 'quiz1', t: 'Q1(1): the same courseCode in another department is fine', q: "INSERT INTO course VALUES (1300, 'Programming in C', 0.5, 'core', 61);\nSELECT * FROM course ORDER BY courseCode, dno;" }] }),
      qs: [
        { n: 1, type: 'match', q: 'True or false?', keys: [['True', 'True'], ['False', 'False']], items: [
          { t: 'No two departments can have courses with the same courseCode.', a: 'False', why: 'The primary key is the pair (courseCode, dno). Only the pair must be unique, so course 1300 may exist in dept 60 and in dept 61.' },
          { t: 'dno in prof cannot be null because it is a foreign key.', a: 'False', why: 'Referential integrity allows a foreign key to be NULL ("matches an existing PK value, or is NULL"), unless the column is also declared NOT NULL.' },
          { t: 'A dept can exist without any prof.', a: 'True', why: 'Nothing forces a prof row to reference each department, and dept.profId may be NULL (Math has NULL).' },
          { t: 'Course has 2 primary keys (CourseCode, dno) and 1 foreign key dno.', a: 'False', why: 'A relation has exactly one primary key. Here it is a single composite key made of two attributes. (One foreign key, dno, is right.)' }] },
        { n: 2, type: 'match', q: 'Given this instance, which constraint (if any) does each operation violate?',
          ctx: () => `<div class="rels">${rel('Course', ['courseCode', 'courseName', 'courseCredit', 'courseType', 'dno'], [[1050, 'Legacy Systems', 0.5, 'core', 60], [1300, 'Programming in C', 0.5, 'core', 60], [2500, 'Advanced concepts in C', 0.5, 'core', 60]], ['courseCode', 'dno'])}${rel('dept', ['dno', 'dname', 'profId'], [[60, 'SoCS', 'RC'], [61, 'Math', null]], ['dno'])}</div>`,
          keys: [['No violation', 'No violation'], ['Primary key violation', 'Primary key violation'], ['Foreign key violation', 'Foreign key violation']], items: [
            { t: 'insert into dept &lt;62, Math, null&gt;', a: 'No violation', why: '62 is a new key value. dname need not be unique, and the foreign key profId may be NULL.' },
            { t: 'insert into course &lt;1300, Programming, 0.5, null, null&gt;', a: 'Primary key violation', why: 'dno is part of the primary key (courseCode, dno), and no part of a primary key may be NULL (entity integrity).' },
            { t: 'delete from dept where dno = 60', a: 'Foreign key violation', why: 'All three courses reference dno 60. With the default (RESTRICT / NO ACTION) the delete is rejected. DELETE can only ever violate referential integrity.' }] },
        { n: 3, q: 'In the relational model, a "tuple" is the same as a…', o: [NONE, 'Row', 'Table', 'Field', 'Attribute'], a: 1, why: 'Formal ↔ informal: relation = table, tuple = row, attribute = column (field), domain = the set of allowed values.' },
        { n: 4, q: 'Which of the following is NOT true about a relation?', o: ['Each cell must hold a single atomic value', 'A relation is a two-dimensional table', 'A relation is allowed to have duplicate column names', NONE, 'A relation is not allowed to have duplicate rows'], a: 2, why: 'Every attribute in a relation has a distinct name. The other statements are the textbook properties: atomic values, a 2-D table, and no duplicate tuples (a relation is a set).' },
        { n: 5, q: 'R(A, B, C) has primary key A. Which of these are superkeys of R?', o: ['All of the given choices', '(A, B)', '(A, B, C)', NONE, '(A, C)'], a: 0, why: 'A superkey is any set of attributes that uniquely identifies a tuple. A is a key, so every set that contains A is a superkey: (A, B), (A, C) and (A, B, C). Only A itself is also minimal (a candidate key).' }
      ]
    },
    {
      n: 2, t: 'Relational algebra', when: 'Sep 29', max: 10, ch: ['ra'],
      data: () => `<h4>Section I</h4><div class="rels">${rel('Rel1', ['A', 'C'], [[3, 3], [6, 4], [2, 3], [7, 5]])}${rel('Rel2', ['B', 'C', 'D'], [[5, 1, 6], [1, 5, 9], [2, 3, 8]])}</div>
        <h4>Section II: Movies database</h4><div class="rels">${rel('Movies', ['mID', 'title', 'director', 'year', 'length'], [[1, 'Shining', 'Kubrick', 1980, 146], [2, 'Player', 'Altman', 1992, 146], [3, 'Chinatown', 'Polaski', 1974, 131], [4, 'Repulsion', 'Polaski', 1965, 143], [5, 'Star Wars IV', 'Lucas', 1977, 126], [6, 'American Graffiti', 'Lucas', 1973, 110], [7, 'Full Metal Jacket', 'Kubrick', 1987, 156]], ['mID'])}
        ${rel('Artists', ['aID', 'aName', 'nationality'], [[1, 'Nicholson', 'American'], [2, 'Ford', 'American'], [3, 'Stone', 'British'], [4, 'Fisher', 'American']], ['aID'])}
        ${rel('Roles', ['mID', 'aID', 'character'], [[1, 1, 'Jack Torrance'], [3, 1, "Jake 'J.J.' Gittes"], [1, 3, 'Delbert Grady'], [5, 2, 'Han Solo'], [6, 2, 'Bob Falfa'], [5, 4, 'Princess Leia Organa']], ['mID', 'aID'])}</div>`,
      lab: () => App.RAlab.html('qz-ra-2', raIdx('Quiz 2 Q1')),
      qs: [
        { n: 1, pts: '1', q: 'What is the degree and cardinality of Rel1 ⋈ Rel2?', o: ['Degree = 5 and Cardinality = 4', 'Degree = 5 and Cardinality = 3', 'Degree = 4 and Cardinality = 4', NONE, 'Degree = 4 and Cardinality = 3'], a: 4, why: 'The only common attribute is C, kept once: 2 + 3 − 1 = <b>4</b> columns (A, C, B, D). Matches on C: (3,3)–(2,3,8), (2,3)–(2,3,8), (7,5)–(1,5,9) = <b>3</b> tuples. (6,4) has no partner and disappears.' },
        { n: 2, pts: '2', q: 'Which choice gives the same result as Rel1 ⋈ Rel2?', o: [NONE, 'Rel1 ⟖ Rel2', 'σ<sub>Rel1.C = Rel2.C</sub>(Rel1 × Rel2)', 'π<sub>A, Rel1.C, B, D</sub>(σ<sub>Rel1.C = Rel2.C</sub>(Rel1 × Rel2))', 'Rel1 ⟕ Rel2'], a: 3, why: 'A natural join is a product, then a selection on equal common attributes, then a projection that keeps one copy of C. Without the π (choice c) you get an equijoin with <b>both</b> C columns (degree 5). Outer joins also keep dangling tuples: ⟕ adds (6, 4, null, null); ⟖ adds Rel2\'s (5, 1, 6) with A = null.' },
        { n: 3, pts: '1', q: 'What is the degree and cardinality of Rel1 ⟕ Rel2 (left outer join)?', o: ['Degree = 4 and Cardinality = 4', NONE, 'Degree = 5 and Cardinality = 3', 'Degree = 5 and Cardinality = 4', 'Degree = 4 and Cardinality = 3'], a: 0, why: 'Same 4 columns as the natural join. The 3 matching tuples plus Rel1\'s dangling (6, 4) padded with NULL for B and D: <b>4</b> tuples. A left outer join always has at least |Rel1| tuples.' },
        { n: 4, pts: '2', q: 'Which tuple is in the result of π<sub>A, C</sub>(Rel1) ÷ Rel2? (Tuples are written in &lt; &gt;.)',
          ctx: () => `<div class="rels">${rel('Rel1', ['A', 'B', 'C'], [['a1', 'b1', 'c1'], ['a1', 'b1', 'c2'], ['a1', 'b1', 'c3'], ['a1', 'b2', 'c2'], ['a1', 'b2', 'c3'], ['a2', 'b1', 'c1'], ['a2', 'b2', 'c2'], ['a3', 'b2', 'c2'], ['a3', 'b2', 'c3']])}${rel('Rel2', ['C'], [['c1'], ['c2'], ['c3']])}</div><p class="refs">This question uses its own Rel1 and Rel2.</p>`,
          o: [NONE, '&lt;a1, b1, c1&gt;', '&lt;a1, b2&gt;', '&lt;a1, b1&gt;', '&lt;a1&gt;'], a: 4, why: 'π<sub>A,C</sub> gives a1 → {c1, c2, c3}, a2 → {c1, c2}, a3 → {c2, c3}. Only a1 is paired with <b>every</b> C in Rel2. The quotient has only the attributes of the dividend that are not in the divisor (here just A), so no tuple containing a B or C value can be in it.' },
        { n: 5, pts: '1', q: 'Given Rel1(A, C) from Section I, what is the degree and cardinality of π<sub>C</sub>(Rel1)?', o: ['Degree = 2 and Cardinality = 3', NONE, 'Degree = 2 and Cardinality = 4', 'Degree = 1 and Cardinality = 4', 'Degree = 1 and Cardinality = 3'], a: 4, why: 'One attribute, so degree 1. The C values are 3, 4, 3, 5; projection in relational algebra removes the duplicate 3, leaving {3, 4, 5}: cardinality 3. (SQL without DISTINCT would return 4 rows.)' },
        { n: 6, pts: '1.5', q: 'Which relational algebra expression answers: <i>find the titles of movies in which the artist named Ford has acted</i>?',
          o: ['π<sub>aName</sub>(σ<sub>title=\'Ford\'</sub>(Movies) ⋈ Roles ⋈ Artists)', NONE, 'σ<sub>aName=\'Ford\'</sub>(π<sub>title</sub>(Movies) ⋈ Roles ⋈ Artists)', 'π<sub>title</sub>(σ<sub>aName=\'Ford\'</sub>(Artists) ⋈ Roles ⋈ Movies)', 'π<sub>title</sub>(σ<sub>aName=\'Ford\'</sub>(Artists) ⋈ Movies)'], a: 3,
          why: 'Choice d: pick Ford (aID 2), join with Roles to get his mIDs (5, 6), join with Movies, keep the title: Star Wars IV, American Graffiti. (a) selects a <i>movie titled</i> Ford and outputs names. (c) projects title first, which drops mID, so the join with Roles has no common attribute and becomes a cross product; it also outputs every column. (e) Artists and Movies share no attribute, so ⋈ is a cross product and all 7 titles come back.' },
        { n: 7, pts: '1.5', q: 'What is the result of π<sub>nationality</sub>(Artists ⋈ Roles)?',
          o: [mini(['nationality'], [['American'], ['British']]), mini(['aID', 'nationality'], [[1, 'American'], [2, 'American'], [3, 'British'], [4, 'American']]), NONE, mini(['nationality'], [['American'], ['American'], ['American'], ['American'], ['British'], ['American']]), mini(['nationality'], [['American'], ['American'], ['British'], ['American']])], a: 0,
          why: 'Artists ⋈ Roles joins on aID: 6 tuples (every artist has at least one role). Projecting nationality gives American ×5 and British ×1, and π removes duplicates because a relation is a set: {American, British}. Choice d is what SQL <code>SELECT nationality</code> without DISTINCT would print; b keeps aID, which π did not ask for.' }
      ]
    },
    {
      n: 3, t: 'SQL SELECT on the supplier-parts database', when: 'Oct 6', max: 10, ch: ['sql'],
      data: () => SPdata,
      lab: () => App.SQLlab.html('qz-sql-3', { ds: 'sp', title: 'Run every Quiz 3 query', rows: 6, presets: [
        { ds: 'sp', t: 'Q1: DISTINCT sno of parts heavier than 12', q: 'SELECT DISTINCT sno\nFROM sp\nWHERE pno IN (SELECT pno\n              FROM p\n              WHERE weight > 12)\nORDER BY sno;' },
        { ds: 'sp', t: 'Q2a: supplier names for P2 (comma join)', q: "SELECT sname\nFROM S, SP\nWHERE S.sno = SP.sno\nAND pno = 'P2'\nORDER BY sname;" },
        { ds: 'sp', t: 'Q2f: no join condition (wrong)', q: "SELECT sname\nFROM S, SP\nWHERE pno = 'P2'\nORDER BY sname;" },
        { ds: 'sp', t: 'Q3/Q4: the original IN query', q: 'SELECT *\nFROM S\nWHERE SNO IN (SELECT SNO\n              FROM SP\n              WHERE qty >= 300);' },
        { ds: 'sp', t: 'Q3b: SELECT * over S, SP (wrong)', q: 'SELECT *\nFROM S, SP\nWHERE S.SNO = SP.SNO\nAND qty >= 300;' },
        { ds: 'sp', t: 'Q3d: DISTINCT with a Cartesian product (right)', q: 'SELECT DISTINCT S.SNO, SNAME, CITY, STATUS\nFROM S, SP\nWHERE S.SNO = SP.SNO\nAND qty >= 300;' },
        { ds: 'sp', t: 'Q4b: NATURAL JOIN without DISTINCT (S5 twice)', q: 'SELECT S.SNO, sname, city, status\nFROM S NATURAL JOIN SP\nWHERE qty >= 300;' },
        { ds: 'sp', t: 'Q4e: NATURAL JOIN with DISTINCT (right)', q: 'SELECT DISTINCT S.SNO, sname, city, status\nFROM S NATURAL JOIN SP\nWHERE qty >= 300;' },
        { ds: 'sp', t: 'Q5: S NATURAL JOIN P joins on city', q: 'SELECT sname\nFROM S NATURAL JOIN P;' }] }),
      qs: [
        { n: 1, pts: '2', q: 'Using the given instance, what is the degree and cardinality of the result?', ctx: () => code('SELECT DISTINCT sno\nFROM sp\nWHERE pno IN\n   (SELECT pno\n    FROM p\n    WHERE weight > 12)\nORDER BY sno;'),
          o: ['Degree = 5, Cardinality = 10', 'Degree = 1, Cardinality = 4', NONE, 'Degree = 1, Cardinality = 5', 'Degree = 1, Cardinality = 10'], a: 1, why: 'Parts heavier than 12: P2, P3 (17), P4 (14), P6 (19). Suppliers of those parts: S2 (P3), S3 (P3, P4), S4 (P6), S5 (P2, P3, P4, P6). DISTINCT leaves S2, S3, S4, S5: <b>1 column, 4 rows</b>. S1 only supplies P1, which weighs exactly 12 (not &gt; 12).' },
        { n: 2, pts: '2', type: 'multi', q: 'Which are valid SQL queries to get the names of suppliers who supply part P2? Select all that apply.',
          o: [code("SELECT sname\nFROM S, SP\nWHERE S.sno = SP.sno\nAND pno = 'P2'\nORDER BY sname;"), code("SELECT DISTINCT sname\nFROM S NATURAL JOIN SP\nWHERE pno = 'P2'\nORDER BY sname;"), code("SELECT sname\nFROM S JOIN SP USING (sno)\nWHERE pno = 'P2'\nORDER BY sname;"), code("SELECT sname\nFROM S NATURAL JOIN SP\nWHERE pno = 'P2'\nORDER BY sname;"), NONE, code("SELECT sname\nFROM S, SP\nWHERE pno = 'P2'\nORDER BY sname;")], a: [0, 1, 2, 3],
          why: 'a–d all join S and SP on sno (comma join with a condition, NATURAL JOIN, JOIN … USING) and keep pno = \'P2\': ADAMS. DISTINCT is optional here because (sno, pno) is the key of SP, so a supplier appears at most once for P2. f has no join condition: every supplier is paired with the P2 row, so all six names come back.' },
        { n: 3, pts: '2', q: 'The query below can be rewritten using a Cartesian product as which of the following?', ctx: () => code('SELECT *\nFROM S\nWHERE SNO IN (SELECT SNO\n              FROM SP\n              WHERE qty >= 300);'),
          o: [code('SELECT S.SNO, SNAME, CITY, STATUS DISTINCT\nFROM S, SP\nWHERE S.SNO = SP.SNO\nAND qty >= 300;'), code('SELECT *\nFROM S, SP\nWHERE S.SNO = SP.SNO\nAND qty >= 300;'), 'None of the given queries', code('SELECT DISTINCT S.SNO, SNAME, CITY, STATUS\nFROM S, SP\nWHERE S.SNO = SP.SNO\nAND qty >= 300;'), code('SELECT DISTINCT S.SNO, SNAME, CITY, STATUS\nFROM S, SP\nWHERE qty >= 300;')], a: 3,
          why: 'IN returns each qualifying supplier once (S2, S3, S4, S5). A join returns one row per matching SP row, and S5 has two (500 and 800), so <b>DISTINCT</b> is needed, and only S\'s columns may be selected. (a) DISTINCT must come right after SELECT: syntax error. (b) adds the SP columns and repeats S5. (e) has no join condition, so every supplier qualifies.' },
        { n: 4, pts: '2', q: 'The same query can be rewritten using the natural join operator as which of the following?',
          o: [code('SELECT *\nFROM S NATURAL JOIN SP\nWHERE qty >= 300;'), code('SELECT S.SNO, sname, city, status\nFROM S NATURAL JOIN SP\nWHERE qty >= 300;'), 'None of the given queries', code('SELECT S.SNO, sname, DISTINCT city, status\nFROM S NATURAL JOIN SP\nWHERE qty >= 300;'), code('SELECT DISTINCT S.SNO, sname, city, status\nFROM S NATURAL JOIN SP\nWHERE qty >= 300;')], a: 4,
          why: 'Same reasoning as Q3: without DISTINCT, S5 appears twice (5 rows instead of 4), and SELECT * also returns pno and qty. DISTINCT applies to the whole row and can only follow SELECT, so (d) is a syntax error.' },
        { n: 5, pts: '2', q: 'What is the degree and cardinality of the result?', ctx: () => code('SELECT sname\nFROM S NATURAL JOIN P;'),
          o: ['Degree = 1, Cardinality = 4', 'Degree = 5, Cardinality = 10', 'Degree = 1, Cardinality = 0', NONE, 'Degree = 1, Cardinality = 10'], a: 4,
          why: 'S and P have <b>city</b> in common (not sno), so NATURAL JOIN pairs suppliers and parts in the same city. London: S1, S4 × P1, P4, P6 = 6. Paris: S2, S3 × P2, P5 = 4. Athens and Guelph have no parts. 6 + 4 = <b>10</b> rows of one column (SQL keeps duplicate names).' }
      ]
    },
    {
      n: 4, t: 'SQL: set operations, GROUP BY, subqueries, division', when: 'Oct 20', max: 10, ch: ['sql'],
      data: () => `<p>Section I uses tables One and Two:</p><div class="rels">${rel('One', ['x', 'y', 'z'], ONE)}${rel('Two', ['x', 'y'], TWO)}</div>`,
      lab: () => App.SQLlab.html('qz-sql-4', { ds: 'quiz4', title: 'Run every Quiz 4 query', rows: 6, presets: [
        { ds: 'quiz4', t: 'Q1: Two EXCEPT (x, z of One)', q: 'SELECT *\nFROM two\nEXCEPT\nSELECT x, z\nFROM one;' },
        { ds: 'quiz4', t: 'Q2a: aggregate in WHERE (error)', q: 'SELECT One.x, One.y\nFROM One, Two\nWHERE One.x = Two.x\nAND One.y > MAX (One.x);' },
        { ds: 'quiz4', t: 'Q2c: IN subquery (valid)', q: 'SELECT One.x\nFROM One\nWHERE x IN (SELECT x FROM Two);' },
        { ds: 'quiz4', t: 'Q2d: SELECT * with GROUP BY x (error)', q: 'SELECT *\nFROM One\nGROUP BY x\nHAVING COUNT (y) > 2;' },
        { ds: 'quiz4', t: 'Q2e: = with a multi-row subquery (error)', q: 'SELECT One.x\nFROM One\nWHERE x = (SELECT x FROM Two);' },
        { ds: 'quiz4', t: 'Q3: COUNT per x, ORDER BY x DESC', q: 'SELECT x, COUNT(x) AS y\nFROM One\nGROUP BY x\nORDER BY x DESC;' },
        { ds: 'quiz4', t: 'Q4: double NOT EXISTS (division)', q: 'SELECT DISTINCT z\nFROM one o1\nWHERE NOT EXISTS (SELECT *\n    FROM (SELECT DISTINCT x FROM two) two2\n    WHERE NOT EXISTS (SELECT *\n        FROM one o2\n        WHERE o1.z = o2.z\n        AND o2.x = two2.x));' },
        { ds: 'quiz4', t: 'Q5: GROUP BY x, y HAVING COUNT(*) >= 2', q: 'SELECT x, y, COUNT (*)\nFROM ONE\nGROUP BY x, y\nHAVING COUNT (*) >= 2;' }] }),
      qs: [
        { n: 1, pts: '2', q: 'What is the result of the following query?', ctx: () => code('SELECT *\nFROM two\nEXCEPT\nSELECT x, z\nFROM one;'),
          o: [sqlRes(['x', 'y'], [[5, 5]]), sqlRes(['x', 'z'], [[5, 2], [0, 6], [4, 5], [4, 2], [1, 5], [1, 6], [4, 8], [6, 5]]), NONE, sqlRes(['x', 'y'], [[1, 3], [4, 11]]), sqlRes(['x', 'y'], [[5, 2], [0, 6], [4, 5], [4, 2], [1, 5], [1, 6], [1, 3], [5, 5], [4, 11], [4, 8], [6, 5]])], a: 3,
          why: 'One\'s (x, z) pairs are (4,8) (4,5) (4,2) (6,5) (0,6) (1,6) (1,5) (5,2) (5,5). Of Two\'s rows only (5,5) appears there, so it is removed, and EXCEPT also removes the duplicate (4,11): <b>(1,3), (4,11)</b>. Column names come from the first query (x, y). Choice a is the INTERSECT, b is the EXCEPT the other way round, e is the UNION.' },
        { n: 2, pts: '2', type: 'multi', q: 'Which of the given queries have a syntax error? Select all that apply.',
          o: [code('SELECT One.x, One.y\nFROM One, Two\nWHERE One.x = Two.x\nAND One.y > MAX (One.x);'), NONE, code('SELECT One.x\nFROM One\nWHERE x IN (SELECT x FROM Two);'), code('SELECT *\nFROM One\nGROUP BY x\nHAVING COUNT (y) > 2;'), code('SELECT One.x\nFROM One\nWHERE x = (SELECT x FROM Two);')], a: [0, 3, 4],
          why: '(a) aggregates are not allowed in WHERE (it filters rows before groups exist; use HAVING). (d) SELECT * with GROUP BY x: y and z are neither grouped nor aggregated. (e) <code>=</code> needs a subquery that returns <b>at most one row</b>; Two has four x values, so PostgreSQL raises "more than one row returned by a subquery used as an expression". The quiz counts this run-time error as an error too. (c) is valid: IN accepts many rows.' },
        { n: 3, pts: '2', q: 'What is the result of the following query?', ctx: () => code('SELECT x, COUNT(x) AS y\nFROM One\nGROUP BY x\nORDER BY x DESC;'),
          o: [NONE, sqlRes(['x', 'y'], [[6, 1], [5, 2], [4, 3], [1, 3], [0, 1]]), sqlRes(['x', 'y'], [[0, 1], [1, 3], [4, 3], [5, 2], [6, 1]]), sqlRes(['x', 'y'], [[0, 3], [1, 3], [1, 3], [1, 3], [5, 2], [5, 5], [4, 7], [4, 11], [4, 11], [6, 11]]), sqlRes(['x', 'y'], [[4, 7], [4, 11], [4, 11], [6, 11], [0, 3], [1, 3], [1, 3], [1, 3], [5, 5], [5, 2]])], a: 1,
          why: 'Groups: x = 0 (1 row), 1 (3), 4 (3), 5 (2), 6 (1). <b>DESC means largest first</b>: 6, 5, 4, 1, 0. Choice c has the right counts in ascending order, which is what ORDER BY x (ASC, the default) would give. d and e ignore the GROUP BY entirely.' },
        { n: 4, pts: '2', q: 'What is the result of the following query?', ctx: () => code('SELECT DISTINCT z\nFROM one o1\nWHERE NOT EXISTS (SELECT *\n    FROM (SELECT DISTINCT x FROM two) two2\n    WHERE NOT EXISTS (SELECT *\n        FROM one o2\n        WHERE o1.z = o2.z\n        AND o2.x = two2.X));'),
          o: [sqlRes(['x'], []), NONE, sqlRes(['x'], [[1], [4], [5]]), sqlRes(['z'], []), sqlRes(['z'], [[5]])], a: 4,
          why: 'Double NOT EXISTS is division: "the z values for which there is no x in Two that does not occur with that z in One". Two\'s distinct x values are 1, 4, 5. z = 5 occurs with x = 4, 6, 1, 5 ⊇ {1, 4, 5} ✓. z = 6 only with 0, 1; z = 2 with 4, 5; z = 8 with 4. Result: one column named <b>z</b> with the value 5.' },
        { n: 5, pts: '2', q: 'Which shows the correct result of the following query?', ctx: () => code('SELECT x, y, COUNT (*)\nFROM ONE\nGROUP BY x, y\nHAVING COUNT (*) >= 2;'),
          o: [sqlRes(['x', 'y', 'count'], [[1, 3, 4], [4, 11, 3]]), sqlRes(['x', 'y', 'count'], [[1, 3, 3], [4, 11, 2], [5, 5, 2]]), NONE, sqlRes(['x', 'y', 'count'], [[1, 3, 3], [4, 11, 2]]), sqlRes(['x', 'count'], [[4, 3], [1, 3], [5, 2]])], a: 3,
          why: 'Groups on the pair (x, y): (1,3) × 3, (4,11) × 2, and five pairs that occur once ((4,7), (6,11), (0,3), (5,5), (5,2)). HAVING keeps counts ≥ 2. Choice b treats the two x = 5 rows as one group, but their y values differ (5 and 2). Choice e groups by x alone.' }
      ]
    },
    {
      n: 5, t: 'ER model', when: 'Oct 27', max: 10, ch: ['er'],
      data: () => `<p>Section I uses this ER model (Chen notation; keys underlined; the double line means total participation):</p><div class="qzfig">${erQ5()}</div>`,
      qs: [
        { n: 1, sec: 'Section II', pts: '1', q: 'A student has a name, a unique id and may have one or more hobbies (for example \'Swimming\', \'Reading\' and \'Video Editing\'). What type of attribute is hobbies?', o: ['weak attribute', 'multi-valued attribute', 'composite attribute', 'unique attribute', NONE], a: 1, why: 'One student, several values: a multivalued attribute (double oval). It maps to its own relation, e.g. HOBBY(<u>studentId, hobby</u>). A composite attribute has several <i>parts</i> (e.g. name = first + last), not several values.' },
        { n: 2, pts: '1', q: 'Existence dependency is also known as:', o: [NONE, 'partial participation', 'total participation', 'weak entity type', 'cardinality ratio'], a: 2, why: 'Total participation: every entity must take part in the relationship, so its existence depends on it (double line). A weak entity type always has total participation in its identifying relationship, but the constraint itself is called total participation.' },
        { n: 3, pts: '2', type: 'match', q: 'Match the cardinality ratio of each relationship.', keys: [['1 : N', '1'], ['M : N', '2']], items: [
          { t: 'User on X (Twitter) and Tweet', a: '1 : N', why: 'a user posts many tweets; each tweet has one author' },
          { t: 'Course and Prerequisite', a: 'M : N', why: 'a course has many prerequisites and is a prerequisite of many courses (recursive)' },
          { t: 'User on X (Twitter) and Follower', a: 'M : N', why: 'a user follows many users and is followed by many (recursive)' }] },
        { n: 4, sec: 'Section I', pts: '1', q: 'If B represents PROFESSORS and C represents COMMITTEES that professors belong to, the model states that a committee must have at least 1 professor (a committee cannot exist with no professors). True or false?', o: ['True', 'False'], a: 0, why: 'The line between S and C is <b>double</b>: C has total participation in S, so every committee takes part in at least one S instance, i.e. has at least one professor.' },
        { n: 5, pts: '2', q: 'Which of the following relationship instances for R and S are possible?',
          o: [inst([[1, 1], [2, 2]], [[1, 1], [1, 2]]), inst([], []), inst([[1, 1]], [[1, 1], [2, 2]]), inst([[2, 1], [2, 2]], [[1, 1], [2, 2]]), NONE], a: 2,
          why: 'Constraints: R is N:1 (each a with at most one b), S is N:1 (each b with at most one c), and C must participate in S. (a) b1 belongs to two committees (s1 → c1, s2 → c2). (b) c1 and c2 are in no S instance, breaking C\'s total participation. (d) a2 is related to both b1 and b2. (c) breaks nothing: a2 with no professor is fine (partial), and every c appears once.' },
        { n: 6, pts: '1', q: 'If A represents University of Guelph STUDENTS and B represents PROFESSORS, the model states that a student is taught by at most 1 professor or by no professor. True or false?', o: ['True', 'False'], a: 0, why: 'R is N:1 with the 1 on B\'s side: each A is related to at most one B. The A–R line is single (partial participation), so a student may have no professor.' },
        { n: 7, pts: '1', q: 'If B represents PROFESSORS and C represents COMMITTEES, the model states that a professor must belong to a committee. True or false?', o: ['True', 'False'], a: 1, why: 'The B–S line is single: partial participation. A professor may belong to no committee (and to at most one, because of the 1 on C\'s side).' },
        { n: 8, pts: '1', q: 'If A represents STUDENTS and B represents PROFESSORS, the model states that a professor teaches 1 or more students. True or false?', o: ['True', 'False'], a: 1, why: 'A professor <i>may</i> teach many students (the N), but B\'s line to R is single, so participation is partial: a professor can teach none. "1 or more" would need a double line.' }
      ]
    },
    {
      n: 6, t: 'Functional dependencies and normalization', when: 'Nov 3', max: 12, ch: ['norm'],
      data: () => `<p>Section I: an instance of R(A, B, C, D) with two missing values (?).</p><div class="rels">${rel('R', ['A', 'B', 'C', 'D'], [['a1', 'b1', 'c1', 'd1'], ['a1', 'b2', 'c2', '?'], ['?', 'b1', 'c1', 'd3'], ['a4', 'b1', 'c4', 'd4']])}
        <div class="panel" style="margin:0"><b>Domains</b><ul class="tight"><li>A: {a1, a2, a3, a4}</li><li>B: {b1, b2}</li><li>C: {c1, c2, c3, c4}</li><li>D: {d1, …, d7}</li></ul><b>FDs that hold</b><ul class="tight"><li>(A, B) → C</li><li>A → D</li></ul></div></div>`,
      qs: [
        { n: 1, pts: '1.5', q: 'Which statement is correct about the FD A → D?', o: ['It is a transitive dependency on the primary key.', 'It is not even a functional dependency.', 'It is a partial functional dependency on the primary key.', NONE, 'It is a full functional dependency on the primary key.'], a: 2, why: '(A, B) → C and A → D together determine every attribute, and neither A nor B alone does, so the primary key is (A, B). D depends on A, a <b>proper part</b> of that key: a partial (non-full) dependency, which violates 2NF.' },
        { n: 2, pts: '2', q: 'What value can be inserted for the missing D (row 2) without violating the FDs?', o: ['Any value given in the domain of D', 'd1', 'd2', NONE, 'd5'], a: 1, why: 'A → D, and row 1 already pairs a1 with d1. Row 2 also has A = a1, so its D must be <b>d1</b>.' },
        { n: 3, pts: '2', q: 'What value can be inserted for the missing A (row 3) without violating the FDs?', o: [NONE, 'a4', 'Any value given in the domain of A', 'a1', 'Either a2 or a3'], a: 4, why: 'Row 3 has D = d3. A → D already fixes a1 → d1 and a4 → d4, so A cannot be a1 or a4. a2 and a3 appear nowhere else, so neither FD can be broken: <b>a2 or a3</b>.' },
        { n: 4, sec: 'Section II', pts: '2', q: 'ENROLLMENT(StudentID, CourseID, StudentName, Grade), primary key (StudentID, CourseID), FDs StudentID → StudentName and (StudentID, CourseID) → Grade. Which decomposition brings it into 2NF?',
          o: ['No decomposition is necessary, ENROLLMENT is already in 2NF', 'R1(StudentID, CourseID, StudentName), R2(StudentID, Grade)', NONE, 'R1(StudentID, CourseID), R2(StudentName, Grade)', 'R1(StudentID, StudentName), R2(StudentID, CourseID, Grade)'], a: 4,
          why: 'StudentName depends on only part of the key (partial dependency). Move it out with its determinant, R1(<u>StudentID</u>, StudentName), and keep Grade with the full key, R2(<u>StudentID, CourseID</u>, Grade). StudentID stays in both, so the join is non-loss.' },
        { n: 5, pts: '2', q: 'EMPLOYEE(EmpID, EmpName, DeptID, DeptName), primary key EmpID, FDs EmpID → EmpName and DeptID → DeptName. Which statement best describes the relation?',
          o: ['It is in 2NF but not in 3NF because DeptName is transitively dependent on EmpID.', 'It is not in 1NF.', NONE, 'It is not in 2NF because DeptName is partially (or non-fully) dependent on EmpID.', 'It is in 3NF because EmpID determines every attribute.'], a: 0,
          why: 'A single-attribute key has no proper parts, so a partial dependency is impossible: 2NF holds. EmpID → DeptID → DeptName, with DeptID not a key, is a transitive dependency: not 3NF. Fix: DEPT(<u>DeptID</u>, DeptName).' },
        { n: 6, pts: '2.5', type: 'match', q: 'Match each description with the most appropriate normal form. A normal form may be used more than once.', keys: [['1NF', '1'], ['2NF', '2'], ['3NF', '3']], items: [
          { t: 'Given R(A, B, C) with primary key (A, B), the dependency A → C violates this normal form.', a: '2NF', why: 'C depends on part of the composite key: partial dependency.' },
          { t: 'Given R(A, B, C) with primary key A, the dependencies A → B and B → C violate this normal form.', a: '3NF', why: 'C depends on non-key B: transitive dependency.' },
          { t: 'All attribute values must be atomic; repeating groups or multiple values in a single attribute are not allowed.', a: '1NF' },
          { t: 'A non-prime attribute should not depend on another non-prime attribute.', a: '3NF', why: 'non-key → non-key is the transitive case.' },
          { t: 'A non-prime attribute should not depend on only part of a composite primary key.', a: '2NF', why: 'part of the key → non-key is the partial case.' }] }
      ]
    },
    {
      n: 8, t: 'Constraints, DDL and triggers', when: 'Nov 17', max: 10, ch: ['ddl', 'trig'],
      data: () => `<h4>Section B tables</h4>${code("CREATE TABLE CLUB (\n  clubID INTEGER PRIMARY KEY,\n  clubName VARCHAR(30),\n  presidentID INTEGER\n);\n\nCREATE TABLE MEMBERSHIP (\n  studentID INTEGER,\n  clubID INTEGER,\n  PRIMARY KEY (studentID, clubID),\n  FOREIGN KEY (clubID) REFERENCES CLUB(clubID)\n);")}
        <div class="rels">${rel('CLUB', ['clubID', 'clubName', 'presidentID'], [[10, 'Computing Club', 101], [20, 'Photography Club', 103], [30, 'Board Game Club', 105]], ['clubID'])}${rel('MEMBERSHIP', ['studentID', 'clubID'], [[101, 10], [102, 10], [103, 20], [105, 30]], ['studentID', 'clubID'])}</div>
        <h4>Section A: table S (from <code>\\d S</code>)</h4>${code('Column | Type                  | Nullable\n-------+-----------------------+---------\nsno    | character varying(3)  | not null\nsname  | character varying(10) |\nstatus | integer               |\ncity   | character varying(10) |\nIndexes:\n    "pk_s" PRIMARY KEY, btree (sno)\nReferenced by:\n    TABLE "sp" CONSTRAINT "fk_s" FOREIGN KEY (sno) REFERENCES s(sno)')}
        ${rel('S', ['sno', 'sname', 'status', 'city'], [['S1', 'SMITH', 20, 'LONDON'], ['S4', 'CLARK', 20, 'LONDON'], ['S5', 'ADAMS', 30, 'ATHENS'], ['S6', 'HENRY', 12, 'GUELPH'], ['S2', 'JONES', 10, 'PARIS'], ['S3', 'BLAKE', 10, 'PARIS']], ['sno'])}`,
      lab: () => App.SQLlab.html('qz-sql-8', { ds: 'clubs', title: 'Run every Quiz 8 statement', rows: 4, presets: [
        { ds: 'clubs', t: 'Q2b: (104, 40): club 40 does not exist', q: 'INSERT INTO MEMBERSHIP VALUES (104, 40);' },
        { ds: 'clubs', t: 'Q2a: (101, 20) is fine', q: 'INSERT INTO MEMBERSHIP VALUES (101, 20);\nSELECT * FROM MEMBERSHIP;' },
        { ds: 'clubs', t: 'Q3e: (105, 30) already exists', q: 'INSERT INTO MEMBERSHIP VALUES (105, 30);' },
        { ds: 'clubs', t: "Q4b: NULL primary key (single quotes)", q: "INSERT INTO CLUB VALUES (NULL, 'SOCIS', 222);" },
        { ds: 'clubs', t: 'Q4 as printed: "SOCIS" in double quotes is an identifier', q: 'INSERT INTO CLUB VALUES (111, "SOCIS", NULL);' },
        { ds: 'quiz8s', t: 'Q5: DROP TABLE S (RESTRICT by default)', q: 'DROP TABLE S;' },
        { ds: 'quiz8s', t: 'Q5b: DROP TABLE S CASCADE', q: 'DROP TABLE S CASCADE;\nSELECT COUNT(*) FROM SP;   -- SP and its rows survive' },
        { ds: 'quiz8s', t: 'Q6-7: CREATE TABLE AS copies rows, not keys', q: "CREATE TABLE S_for_quiz AS (SELECT sno, sname FROM S);\nSELECT * FROM S_for_quiz;\nINSERT INTO S_for_quiz VALUES ('S1', 'AGAIN');   -- accepted: no primary key" }] }),
      qs: [
        { n: 1, sec: 'Section C', pts: '2', type: 'multi', q: 'Which of the following statements about triggers are true?',
          o: ['A trigger is automatically executed by the DBMS when a specified event occurs; it does not need to be explicitly called by the user.', 'A trigger defined as FOR EACH ROW executes once for every row affected by the triggering SQL statement.', 'In PostgreSQL, a trigger can be created directly without first defining a trigger function.', 'In a row-level PostgreSQL INSERT trigger, NEW can be used to access values in the row being inserted.', 'None of the given choices are true.'], a: [0, 1, 3],
          why: '(c) is false: PostgreSQL needs a trigger function first (<code>CREATE FUNCTION f() RETURNS TRIGGER …</code>), then <code>CREATE TRIGGER … EXECUTE FUNCTION f()</code>. The rest are the definitions: event-driven, once per affected row for FOR EACH ROW, and NEW holds the new row for INSERT and UPDATE (OLD for UPDATE and DELETE).' },
        { n: 2, sec: 'Section B', pts: '1', q: 'Which of the following SQL statements will fail when executed?', o: [code('INSERT INTO MEMBERSHIP\nVALUES (101, 20);'), code('INSERT INTO MEMBERSHIP\nVALUES (104, 40);'), NONE, code('INSERT INTO MEMBERSHIP\nVALUES (103, 10);'), code('INSERT INTO MEMBERSHIP\nVALUES (102, 30);')], a: 1,
          why: 'MEMBERSHIP.clubID references CLUB, and there is no club 40: foreign key violation. studentID is not a foreign key, so student 104 is fine. The other rows are new (studentID, clubID) pairs for existing clubs.' },
        { n: 3, pts: '1', q: 'Which of the following SQL statements will fail when executed?', o: ['All of the given choices will fail', code('INSERT INTO MEMBERSHIP\nVALUES (105, 20);'), code('INSERT INTO MEMBERSHIP\nVALUES (105, 10);'), 'None of the given choices will fail', code('INSERT INTO MEMBERSHIP\nVALUES (105, 30);')], a: 4,
          why: '(105, 30) is already in MEMBERSHIP and (studentID, clubID) is the primary key: duplicate key. A student may belong to several clubs, so (105, 20) and (105, 10) are fine.' },
        { n: 4, pts: '1', q: 'Which of the following statements will fail when executed?', o: ['insert into club values (111, "SOCIS", NULL);', 'insert into club values (NULL, "SOCIS", 222);', 'insert into club values (111, NULL, 222);', NONE, 'insert into club values (111, "SOCIS", 222);'], a: 1,
          why: 'clubID is the primary key, and no part of a primary key may be NULL (entity integrity). NULL in clubName or presidentID is allowed. <b>Trap:</b> in real PostgreSQL "SOCIS" in <i>double</i> quotes is an identifier, so a, b and e would all fail with <code>column "SOCIS" does not exist</code>. The quiz meant a string; on the exam always write \'SOCIS\'. Try both in the lab below.' },
        { n: 5, sec: 'Section A', pts: '1.5', q: '<code>DROP TABLE S;</code> throws an error. Which command will allow table S to be dropped?', o: [NONE, 'DROP TABLE S CASCADE;', 'DROP TABLE S FORCE;', 'DROP TABLE S DELETE;', 'DROP TABLE S RESTRICT;'], a: 1,
          why: 'SP\'s foreign key fk_s references S. DROP TABLE defaults to RESTRICT, which refuses while something depends on the table. CASCADE drops S and the dependent <b>constraint</b> fk_s; SP and its rows stay. FORCE and DELETE are not PostgreSQL options.' },
        { n: 6, pts: '1.5', q: 'Which is true for the newly created table S_for_quiz?', ctx: () => code('CREATE TABLE S_for_quiz AS (SELECT sno, name FROM S);'),
          o: ['Primary key of S_for_quiz is sname', 'Primary key of S_for_quiz is sno', 'S_for_quiz has no primary key', NONE, 'Primary key of S_for_quiz is (sno, sname)'], a: 2,
          why: 'CREATE TABLE … AS copies column names, types and rows, but <b>no constraints</b>: no primary key, no foreign keys, no NOT NULL. (The quiz printed <code>name</code>; S has no such column, so the statement as printed would fail. With <code>sname</code> the answer stands.)' },
        { n: 7, pts: '2', q: 'What is the degree and cardinality of S_for_quiz after this statement is executed in psql?', ctx: () => code('CREATE TABLE S_for_quiz AS (SELECT sno, sname FROM S);'),
          o: ['Degree = 4, cardinality = 6', NONE, 'Degree = 6, cardinality = 4', 'Degree = 6, cardinality = 1', 'Degree = 2, cardinality = 6'], a: 4, why: 'Two columns (sno, sname) and every one of S\'s 6 rows. psql reports <code>SELECT 6</code>.' }
      ]
    },
    {
      n: 9, t: 'Transactions and ACID', when: 'Nov 24', max: 13, ch: ['txn'],
      data: () => `<div class="note">CourseLink kept only the labels "Q1", "Q2", … for this quiz: the question text was an image that the saved results page does not include. Below is the full answer key with every option, and the two questions whose wording is clear from the options, as interactive questions.</div>
        <table class="t qzkey"><tr><th>Question</th><th>Options (in order)</th><th>Correct</th></tr>
        <tr><td>Section A Q1 (1.5)</td><td>a) 6 · b) 5 · c) None · d) 4 · e) 2</td><td><b>d) 4</b></td></tr>
        <tr><td>Q2 (1.5)</td><td>a) 0 · b) 2 · c) 3 · d) None · e) 1</td><td><b>b) 2</b></td></tr>
        <tr><td>Q3 (1.5)</td><td>a) 3 · b) 1 · c) 0 · d) 2 · e) None</td><td><b>d) 2</b></td></tr>
        <tr><td>Q4 (1.5, select all)</td><td>a) Isolation · b) None · c) ROLLBACK · d) Consistency · e) COMMIT · f) Durability · g) Atomicity</td><td><b>d) Consistency and g) Atomicity</b></td></tr>
        <tr><td>Section B Q5 (1)</td><td>see below</td><td><b>c)</b> the DBMS must preserve the committed X = 4</td></tr>
        <tr><td>Q6 (1.5)</td><td>see below</td><td><b>d)</b> updated but not committed; can still be rolled back</td></tr>
        <tr><td>Q7 (1.5)</td><td>a) Deadlock · b) None · c) Dirty Read · d) Violation of Durability · e) Lost Update</td><td><b>c) Dirty Read</b></td></tr>
        <tr><td>Q8 (1.5)</td><td>a) 120 · b) 150 · c) 170 · d) 100 · e) None</td><td><b>c) 170</b></td></tr>
        <tr><td>Q9 (1.5)</td><td>a) 90 · b) 120 · c) 100 · d) 110 · e) None</td><td><b>a) 90</b></td></tr></table>
        <p class="refs">The Transactions chapter has the same ideas with full schedules: Worksheet 10 Q3 (a dirty read with rollback, X = 100: T1 writes 220 − 50 = 170 from the uncommitted value) and the ACID matching exercise.</p>`,
      lab: () => App.TXlab.html('qz-tx-9', txIdx(App.TXlab.PRESETS, 'W10 slide 41')),
      qs: [
        { n: 5, recon: 1, sec: 'Section B', pts: '1', q: 'A transaction changes X from 3 to 4 and commits. The system crashes immediately after the COMMIT. What must be true after recovery?',
          o: ['The transaction must automatically execute again.', 'The database administrator must manually update X from 3 to 4.', 'After recovery, the DBMS must be able to preserve the committed value X = 4.', 'X will return to 3 because the crash happened immediately after COMMIT.', NONE], a: 2,
          why: '<b>Durability</b>: once a transaction commits, its changes survive any later failure. If the new page had not reached disk yet, recovery REDOes the change from the log (write-ahead logging puts the log record on disk first). Nothing is re-executed and no one fixes it by hand.' },
        { n: 6, recon: 1, pts: '1.5', q: 'A transaction has executed Write(X) but has not yet committed. Which statement is true?',
          o: ['Write(X) means the new value must already be permanently stored on disk', 'The transaction has updated X, but a Write(X) has occurred, the transaction can no longer be rolled back.', 'In Postgres, you don\'t need to explicitly use COMMIT in a transaction.', 'The transaction has updated X, but the transaction\'s changes are not yet committed and can still be rolled back.', NONE], a: 3,
          why: 'write(X) copies the value into the buffer; the page reaches disk later. Until COMMIT the change is tentative and ROLLBACK undoes it (atomicity). psql\'s autocommit only applies to statements outside BEGIN … COMMIT.' }
      ]
    },
    {
      n: 10, t: 'Serializability and locking (2PL)', when: 'Dec 2', max: 10, ch: ['txn'],
      data: () => `<p>Section A schedule (initial X = 100):</p>${schedTable(['Time', 'T1', 'T2'], [['t1', 'write_lock(X)', ''], ['t2', 'Read(X)', ''], ['t3', '', 'write_lock(X)'], ['t4', 'X = X + 20', ''], ['t5', 'Write(X)', ''], ['t6', 'COMMIT', ''], ['t7', 'unlock(X)', ''], ['t8', '', 'write_lock(X)'], ['t9', '', 'Read(X)'], ['t10', '', 'X = X - 10'], ['t11', '', 'Write(X)'], ['t12', '', 'COMMIT'], ['t13', '', 'unlock(X)']])}`,
      lab: () => `${App.TXlab.html('qz-tx-10', txIdx(App.TXlab.PRESETS, 'Quiz 10 Q2'))}${App.LockLab.html('qz-lock-10', txIdx(App.LockLab.PRESETS, 'Quiz 10 Section A'))}`,
      qs: [
        { n: 1, sec: 'Section B', pts: '1', q: 'The two transactions below do not obey the two-phase locking protocol because…',
          ctx: () => schedTable(['T1', 'T2'], [['read_lock(Y);', 'read_lock(X);'], ['read_item(Y);', 'read_item(X);'], ['unlock(Y);', 'unlock(X);'], ['write_lock(X);', 'write_lock(Y);'], ['read_item(X);', 'read_item(Y);'], ['X := X + Y;', 'Y := X + Y;'], ['write_item(X);', 'write_item(Y);'], ['unlock(X);', 'unlock(Y);']]),
          o: [NONE, 'T1 and T2 request to unlock and to acquire locks for a data item at the same time', 'T1 and T2 request to acquire locks after they have unlocked a data item', 'Schedule of T1 and T2 is not serializable', 'Schedule of T1 and T2 does not have timestamps'], a: 2,
          why: '2PL requires every lock to come before the first unlock (growing phase, then shrinking phase). T1 unlocks Y and then requests write_lock(X); T2 unlocks X and then requests write_lock(Y). This is E&amp;N Figure 21.3; "not serializable" is a possible <i>consequence</i>, not the definition, and 2PL has nothing to do with timestamps.' },
        { n: 2, pts: '2', q: 'Which precedence graph is valid for this schedule?',
          ctx: () => schedTable(['Time', 'T1', 'T2'], [['t1', 'Read(X)', ''], ['t2', 'Write(X)', ''], ['t3', '', 'Read(X)'], ['t4', '', 'Write(X)'], ['t5', '', 'Read(Y)'], ['t6', '', 'Write(Y)'], ['t7', 'Read(Y)', ''], ['t8', 'Write(Y)', '']]),
          o: [pg(['12']), NONE, pg([], 1), pg([]), pg(['12', '21'])], a: 4,
          why: 'On X, T1\'s write (t2) comes before T2\'s read and write (t3, t4): edge <b>T1 → T2</b>. On Y, T2\'s read and write (t5, t6) come before T1\'s (t7, t8): edge <b>T2 → T1</b>. The cycle means the schedule is not conflict serializable. Self-loops never occur: operations of the same transaction do not conflict.' },
        { n: 3, pts: '2', type: 'multi', q: 'Assuming this schedule is serializable, which are equivalent serial schedules? Select all that apply.',
          ctx: () => schedTable(['Time', 'T1', 'T2', 'T3'], [['t1', 'Read(X)', '', ''], ['t2', 'Write(X)', '', ''], ['t3', '', 'Read(X)', ''], ['t4', '', 'Write(X)', ''], ['t5', '', '', 'Read(Y)'], ['t6', '', '', 'Write(Y)'], ['t7', '', 'Read(Y)', ''], ['t8', '', 'Write(Y)', '']]),
          o: ['T1 T3 T2', 'T2 T1 T3', 'T2 T3 T1', 'T1 T2 T3', 'T3 T2 T1', 'T3 T1 T2', NONE], a: [0, 5],
          why: 'Edges: T1 → T2 (on X) and T3 → T2 (on Y). T1 and T3 never touch the same item, so they can go in either order, but both must precede T2. The topological orders are <b>T1 T3 T2</b> and <b>T3 T1 T2</b>.' },
        { n: 4, sec: 'Section A', pts: '1', q: 'At time t3, T2 must ________ because T1 currently holds a write lock on X.', o: ['unlock', 'lock', 'request', 'wait', NONE], a: 3, why: 'A write (exclusive) lock is incompatible with every other lock, so T2\'s request cannot be granted: T2 waits until T1 unlocks X.' },
        { n: 5, pts: '1', q: 'The value of X written by T1 at t5 is ________.', o: ['90', '100', '120', '0', NONE], a: 2, why: 'T1 read 100 at t2 and computed 100 + 20 = 120.' },
        { n: 6, pts: '1', q: 'After T1 releases its lock, T2\'s requested write lock is ________.', o: ['closed', 'granted', 'locked', 'unlocked', NONE], a: 1, why: 'At t7 nobody holds a lock on X any more, so the waiting request is granted (t8).' },
        { n: 7, pts: '1', q: 'The value of X read by T2 at t9 is ________.', o: ['120', '90', NONE, '100', '0'], a: 0, why: 'T2 reads after T1 committed, so it sees T1\'s committed 120, not the original 100. This is exactly how locking prevents a lost update.' },
        { n: 8, pts: '1', q: 'The final committed value of X after both transactions complete is ________.', o: [NONE, '120', '110', '100', '0'], a: 2, why: '120 − 10 = <b>110</b>, the same as running T1 then T2 serially. Without the locks, T2 could have read 100 and written 90, losing T1\'s update.' }
      ]
    }
  ];
  QZ.forEach(Z => Z.qs.forEach(q => { q.id = `q${Z.n}-${q.n}`; q.type = q.type || (Array.isArray(q.a) ? 'multi' : 'mcq'); }));
  const QBY = {}; QZ.forEach(Z => Z.qs.forEach(q => { QBY[q.id] = { Z, q }; }));
  App.QUIZZES = QZ;

  /* ---------- search index ---------- */
  QZ.forEach(Z => {
    App.addIndex({ t: `Quiz ${Z.n}: ${Z.t}`, sub: 'Class quizzes', txt: `quiz ${Z.n} ${Z.t}`.toLowerCase(), r: 'quizzes', el: 'qz-q' + Z.n });
    Z.qs.forEach(q => {
      const body = strip(q.q), extra = q.type === 'match' ? q.items.map(x => x.t + ' ' + x.a).join(' ') : q.o.map(strip).join(' ');
      App.addIndex({ t: `Quiz ${Z.n} Q${q.n}: ${body.length > 80 ? body.slice(0, 78) + '…' : body}`, sub: 'Class quizzes', txt: `quiz ${Z.n} q${q.n} ${body} ${extra} ${strip(q.why || '')}`.toLowerCase(), r: 'quizzes', el: 'qz-' + q.id });
    });
  });

  /* ---------- state ---------- */
  const st = id => S.map('qz')[id];
  function quizScore(Z) { const m = S.map('qz'); const tried = Z.qs.filter(q => m[q.id]); return { n: Z.qs.length, tried: tried.length, right: tried.filter(q => m[q.id].ok).length }; }
  const qf = { n: S.get('qzcur', 1), key: false };

  /* ---------- rendering ---------- */
  function statusTag(id) { const r = st(id); return !r ? '' : r.ok ? '<span class="tag g">✓ right last time</span>' : '<span class="tag hot">✗ missed last time</span>'; }
  function qHTML(Z, q) {
    const meta = `<div class="qmeta"><b>Question ${q.n}</b>${q.pts ? `<span class="tag g">${q.pts} point${q.pts === '1' ? '' : 's'}</span>` : ''}${q.type === 'multi' ? '<span class="tag">select all that apply</span>' : ''}${q.type === 'match' ? '<span class="tag">matching</span>' : ''}${q.recon ? '<span class="tag">wording rebuilt from the options</span>' : ''}<span data-qzst>${statusTag(q.id)}</span><span style="flex:1"></span>${App.bmBtn('qz-' + q.id, `Quiz ${Z.n} Q${q.n}`)}</div>`;
    const ctx = q.ctx ? `<div class="qzctx">${q.ctx()}</div>` : '';
    let body;
    if (q.type === 'match') {
      body = `<div class="qzmatch">${q.items.map((it, i) => `<div class="match" data-mi="${i}"><div><b>${i + 1}.</b> ${it.t}</div><div><select aria-label="Answer for item ${i + 1}"><option value="">choose…</option>${q.keys.map(([k, lab]) => `<option value="${esc(k)}">${esc(lab === k ? k : lab + '. ' + k)}</option>`).join('')}</select><div class="expl" hidden></div></div></div>`).join('')}</div>
        <div class="row" style="margin-top:8px"><button class="btn sm pri" data-qzcheck>Check</button></div>`;
    } else {
      body = `${q.type === 'multi' ? '<div class="refs">Select all that apply, then press Check.</div>' : ''}<div class="opts">${q.o.map((x, i) => `<button class="opt" data-i="${i}"><span class="k">${L(i)})</span><span class="qzo">${x}</span></button>`).join('')}</div>${q.type === 'multi' ? '<button class="btn sm pri" data-qzcheck style="margin-top:8px">Check</button>' : ''}`;
    }
    return `<div class="q qz" id="qz-${q.id}" data-qz="${q.id}">${q.sec ? `<div class="qzsec">${q.sec}</div>` : ''}${meta}${ctx}<div class="qt">${q.q}</div>${body}<div class="expl" data-qzex hidden></div></div>`;
  }
  // picked: array of indices (mcq/multi) or array of keys per item (match); null = show the key without grading
  function reveal(box, q, picked, rec) {
    const ex = $('[data-qzex]', box); let ok;
    if (q.type === 'match') {
      const sels = $$('.match select', box); ok = true;
      q.items.forEach((it, i) => {
        const v = picked ? picked[i] : it.a, good = v === it.a; if (!good) ok = false;
        const s = sels[i]; s.value = v || ''; s.disabled = true; s.classList.toggle('right', good); s.classList.toggle('wrong', !good);
        const e = $('.expl', s.parentNode); e.hidden = false;
        e.innerHTML = `${picked ? (good ? '<b class="okt">✓</b> ' : '<b class="badt">✗</b> ') : ''}Answer: <b>${esc(it.a)}</b>${it.why ? ' — ' + it.why : ''}`;
      });
      ex.hidden = false;
      ex.innerHTML = `${picked ? `<b class="${ok ? 'okt' : 'badt'}">${ok ? 'All correct.' : `${q.items.filter((it, i) => picked[i] === it.a).length} of ${q.items.length} correct.`}</b>` : '<b>Answer key shown.</b>'}<div class="row" style="margin-top:8px"><button class="btn sm" data-qzretry>Try again</button></div>`;
      const c = $('[data-qzcheck]', box); if (c) c.disabled = true;
    } else {
      const ans = [].concat(q.a), opts = $$('.opt', box), p = picked || [];
      opts.forEach((b, i) => { b.classList.remove('sel'); b.classList.toggle('right', ans.includes(i)); b.classList.toggle('wrong', p.includes(i) && !ans.includes(i)); b.disabled = true; });
      ok = p.length === ans.length && p.every(i => ans.includes(i));
      ex.hidden = false;
      ex.innerHTML = `${picked ? `<b class="${ok ? 'okt' : 'badt'}">${ok ? 'Correct.' : 'Not quite.'}</b> ` : `<b>Answer: ${ans.map(L).join(', ')}.</b> `}${q.why}<div class="row" style="margin-top:8px"><button class="btn sm" data-qzretry>Try again</button></div>`;
      const c = $('[data-qzcheck]', box); if (c) c.disabled = true;
    }
    if (rec && picked) { S.put('qz', q.id, { p: picked, ok: ok ? 1 : 0 }); $('[data-qzst]', box).innerHTML = statusTag(q.id); }
  }

  function overview() {
    const tot = QZ.reduce((a, Z) => { a.q += Z.qs.length; a.m += Z.max; return a; }, { q: 0, m: 0 });
    return `<table class="t qzover"><tr><th>Quiz</th><th>Date</th><th>Topic</th><th>Marks</th><th>Your practice</th></tr>${QZ.map(Z => { const s = quizScore(Z); return `<tr><td><a href="#quizzes" data-qzgo="${Z.n}"><b>Quiz ${Z.n}</b></a></td><td>${esc(Z.when)}</td><td>${esc(Z.t)}</td><td>${Z.max}</td><td>${s.tried ? `${s.right} of ${s.tried} right` : `${s.n} questions`}</td></tr>`; }).join('')}
      <tr><td colspan="3"><b>All quizzes</b> (Quiz 7 was not given)</td><td><b>${tot.m}</b></td><td>${tot.q} questions</td></tr></table>`;
  }
  function quizHTML(Z) {
    const s = quizScore(Z), chs = Z.ch.map(c => App.chapters.find(x => x.id === c)).filter(Boolean);
    return `<div class="qzhead" id="qz-q${Z.n}"><div><div class="crumb">Quiz ${Z.n} · ${esc(Z.when)}</div><h2 style="margin:4px 0 6px">${esc(Z.t)}</h2>
        <div class="row" style="gap:6px"><span class="tag g">${Z.max} marks</span><span class="tag" data-qzscore>${s.tried ? `practice: ${s.right} of ${s.tried} right · ${s.n} questions` : `${s.n} questions`}</span>${chs.map(c => `<a class="tag" href="#${c.id}">${esc(c.short)} chapter ▸</a>`).join('')}</div></div>
        <div class="row"><button class="btn sm ${qf.key ? 'on' : ''}" data-qzkey aria-pressed="${qf.key}">${qf.key ? 'Hide answer key' : 'Show answer key'}</button><button class="btn sm" data-qzreset>Reset my answers</button></div></div>
      ${Z.data ? `<div class="qzdata">${Z.data()}</div>` : ''}
      ${Z.qs.map(q => qHTML(Z, q)).join('')}
      ${Z.lab ? `<h3>Run it yourself</h3><p class="refs">The quiz's own data is loaded; pick each question from the Example list.</p>${Z.lab()}` : ''}
      <div class="row" style="justify-content:space-between;margin-top:20px">${(() => { const i = QZ.indexOf(Z), p = QZ[i - 1], nx = QZ[i + 1]; return `${p ? `<button class="btn" data-qzgo="${p.n}">◀ Quiz ${p.n}</button>` : '<span></span>'}${nx ? `<button class="btn pri" data-qzgo="${nx.n}">Quiz ${nx.n} ▶</button>` : '<a class="btn pri" href="#exam">Mock exam ▶</a>'}`; })()}</div>`;
  }
  function restore(root) {
    $$('[data-qz]', root).forEach(box => {
      const { q } = QBY[box.dataset.qz], r = st(q.id);
      if (qf.key) reveal(box, q, r ? r.p : null, false); else if (r) reveal(box, q, r.p, false);
    });
  }
  function mountLabs(root) { App.SQLlab.mount(root); App.RAlab.mount(root); App.TXlab.mount(root); App.LockLab.mount(root); }

  App.tool({
    id: 'quizzes', title: 'Class quizzes', render: () => {
      const m = App._scrollTo && App._scrollTo.match(/^qz-q(\d+)/); if (m && QZ.some(Z => Z.n === +m[1])) qf.n = +m[1];
      if (!QZ.some(Z => Z.n === qf.n)) qf.n = 1;
      const Z = QZ.find(x => x.n === qf.n);
      return `<div data-qzwrap><div class="crumb">Study tool · ${QZ.length} quizzes · ${QZ.reduce((a, Z) => a + Z.qs.length, 0)} questions</div><h1>Class quizzes</h1>
        <p class="lede">Every CourseLink quiz with its tables, the original options in the original order (a, b, c…), the answer key and why each answer is right. Answer first, from scratch: your practice result is saved on this device, and "Reset my answers" starts a quiz over.</p>
        ${overview()}
        <div class="chips" data-qzchips role="tablist" aria-label="Choose a quiz">${QZ.map(x => `<button data-qzgo="${x.n}" role="tab" aria-selected="${x.n === qf.n}" class="${x.n === qf.n ? 'on' : ''}">Quiz ${x.n}</button>`).join('')}</div>
        <div data-qzbody>${quizHTML(Z)}</div></div>`;
    },
    mount: pageEl => {
      const wrap = $('[data-qzwrap]', pageEl);
      const body = () => $('[data-qzbody]', wrap);
      function show(n, scroll) {
        qf.n = n; S.set('qzcur', n);
        body().innerHTML = quizHTML(QZ.find(x => x.n === n));
        $$('[data-qzchips] button', wrap).forEach(b => { const on = +b.dataset.qzgo === n; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
        restore(body()); mountLabs(body());
        if (scroll) $('[data-qzchips]', wrap).scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
      function refreshScore() {
        const Z = QZ.find(x => x.n === qf.n), s = quizScore(Z), el = $('[data-qzscore]', wrap);
        if (el) el.textContent = s.tried ? `practice: ${s.right} of ${s.tried} right · ${s.n} questions` : `${s.n} questions`;
      }
      wrap.addEventListener('click', e => {
        const g = e.target.closest('[data-qzgo]'); if (g) { e.preventDefault(); show(+g.dataset.qzgo, true); return; }
        if (e.target.closest('[data-qzkey]')) { qf.key = !qf.key; show(qf.n, false); return; }
        const rs = e.target.closest('[data-qzreset]');
        if (rs) { if (!rs.dataset.arm) { rs.dataset.arm = 1; rs.textContent = 'Click again to clear this quiz'; return; } QZ.find(x => x.n === qf.n).qs.forEach(q => S.put('qz', q.id, null)); qf.key = false; show(qf.n, false); App.toast('Answers cleared'); return; }
        const box = e.target.closest('[data-qz]'); if (!box) return;
        const { Z, q } = QBY[box.dataset.qz];
        if (e.target.closest('[data-qzretry]')) { S.put('qz', q.id, null); const t = document.createElement('div'); t.innerHTML = qHTML(Z, q); box.replaceWith(t.firstElementChild); refreshScore(); return; }
        if (q.type === 'match') {
          if (e.target.closest('[data-qzcheck]')) { const v = $$('.match select', box).map(s => s.value); if (v.some(x => !x)) { App.toast('Choose an answer for every item'); return; } reveal(box, q, v, true); refreshScore(); }
          return;
        }
        const o = e.target.closest('.opt');
        if (o && !o.disabled) { if (q.type === 'multi') o.classList.toggle('sel'); else { reveal(box, q, [+o.dataset.i], true); refreshScore(); } return; }
        if (e.target.closest('[data-qzcheck]')) { const p = $$('.opt', box).map((b, i) => b.classList.contains('sel') ? i : -1).filter(i => i >= 0); if (!p.length) { App.toast('Select at least one option'); return; } reveal(box, q, p, true); refreshScore(); }
      });
      restore(body()); mountLabs(body());
    }
  });
  // list it right after Practice questions in the sidebar
  const T = App.tools, me = T.splice(T.findIndex(t => t.id === 'quizzes'), 1)[0];
  T.splice(T.findIndex(t => t.id === 'practice') + 1, 0, me);
})();
