/* Study tools: home dashboard, cheat sheet, flashcards, practice, mock exam, revision mode, bookmarks */
(function () {
  const { esc, $, $$, S } = App;
  const chName = id => (App.chapters.find(c => c.id === id) || {}).short || id;
  const strip = h => { const d = document.createElement('div'); d.innerHTML = h; return d.textContent.replace(/\s+/g, ' ').trim(); };
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
  const EXAM = new Date('2026-12-13T08:30:00-05:00');
  const pad = n => String(n).padStart(2, '0');
  const BYID = {}; App.BANK.forEach(q => { BYID[q.id] = q; });
  const HOTCH = ['txn', 'er', 'norm', 'sql'];

  /* ---------- shared: links, ticker ---------- */
  document.addEventListener('click', e => {
    const a = e.target.closest('[data-goto]'); if (!a) return;
    e.preventDefault(); const p = a.dataset.goto.split('|'); App.go(p[0], p[1] || null);
  });
  const TICK = {};
  setInterval(() => $$('[data-tick]').forEach(el => { const f = TICK[el.dataset.tick]; if (f) f(el); }), 1000);
  function countdown() {
    const ms = EXAM - Date.now(); if (ms <= 0) return 'Exam day';
    const d = Math.floor(ms / 864e5), h = Math.floor(ms % 864e5 / 36e5), m = Math.floor(ms % 36e5 / 6e4), s = Math.floor(ms % 6e4 / 1e3);
    return `${d}d ${pad(h)}:${pad(m)}:${pad(s)}`;
  }
  TICK.cd = el => { $('b', el).textContent = countdown(); };
  const cdHTML = () => `<div class="cd" data-tick="cd"><b>${countdown()}</b><span>until the final · Sun Dec 13, 8:30am · ROZH 101</span></div>`;

  function record(id, ok) { const p = S.map('qs')[id] || {}; S.put('qs', id, { last: ok ? 1 : 0, n: (p.n || 0) + 1, c: (p.c || 0) + (ok ? 1 : 0) }); }
  function stats() {
    let k = 0, n = 0; App.chapters.forEach(c => { const p = App.chapProgress(c); k += p.k; n += p.n; });
    const exd = S.map('ex'); const ex = [...App.meta.steppers].filter(id => exd[id]).length;
    const box = S.map('fc'); const known = App.CARDS.filter(c => (box[c.id] || 0) >= 4).length;
    const qs = S.map('qs'); const tried = App.BANK.filter(q => qs[q.id]); const right = tried.filter(q => qs[q.id].last).length;
    return { k, n, ex, exT: App.meta.steppers.size, known, cards: App.CARDS.length, tried: tried.length, right, bank: App.BANK.length };
  }

  /* ================= HOME ================= */
  function mapSVG(vertical) {
    const cs = App.chapters, n = cs.length + 1, next = cs.findIndex(c => App.chapProgress(c).p < 1);
    const pts = []; for (let i = 0; i < n; i++) pts.push(vertical ? [26, 26 + i * 50] : [50 + i * (900 / (n - 1)), 100]);
    const W = vertical ? 330 : 1000, H = vertical ? 26 + (n - 1) * 50 + 26 : 200;
    let s = `<svg class="${vertical ? 'v' : 'h'}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Course route map: one station per chapter, filled as sections are marked understood">`;
    s += `<polyline points="${pts.map(p => p.join(',')).join(' ')}" fill="none" stroke="var(--lime)" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`;
    cs.forEach((c, i) => {
      const [x, y] = pts[i], p = App.chapProgress(c).p, up = !vertical && i % 2 === 0;
      const anc = vertical || i === 0 ? 'start' : 'middle', tx = vertical ? x + 28 : i === 0 ? x - 16 : x, ty = vertical ? y - 1 : (up ? y - 42 : y + 40), wy = vertical ? y + 15 : (up ? y - 24 : y + 58);
      s += `<a href="#${c.id}" aria-label="${esc(c.short)}, ${Math.round(p * 100)}% understood">${i === next ? `<circle class="pulse" cx="${x}" cy="${y}" r="13"/>` : ''}<circle class="st${p >= 1 ? ' full' : ''}" cx="${x}" cy="${y}" r="12"/>${p > 0 && p < 1 ? `<path class="half" d="M${x},${y - 7} A7,7 0 0,0 ${x},${y + 7} Z"/>` : ''}<text x="${tx}" y="${ty}" text-anchor="${anc}">${esc(c.short)}</text><text class="wk" x="${tx}" y="${wy}" text-anchor="${anc}">${esc(c.week)}${i === next ? ' · next stop' : ''}</text></a>`;
    });
    const [x, y] = pts[n - 1];
    s += `<a href="#revise" aria-label="Final exam: revision mode"><circle class="ex" cx="${x}" cy="${y}" r="17"/><text x="${vertical ? x + 28 : x}" y="${vertical ? y - 1 : y + 44}" text-anchor="${vertical ? 'start' : 'middle'}">Final exam</text><text class="wk" x="${vertical ? x + 28 : x}" y="${vertical ? y + 15 : y + 62}" text-anchor="${vertical ? 'start' : 'middle'}">Sun Dec 13</text></a></svg>`;
    return s;
  }
  const STRESS = [
    ['txn', 'txn', '<b>Transactions</b> were called "very important": ACID, concurrency problems, serializability, 2PL. Expect questions on everything from the worksheets and quizzes.'],
    ['er', 'er', '<b>ER modelling</b>, all question types: draw from requirements, convert ER → relational, and relational → ER (reverse).'],
    ['norm', 'norm', '<b>Normalization</b> up to BCNF and 4NF: FDs (full, partial, transitive), keys, MVDs, non-loss decomposition using the common attribute.'],
    ['sql', 'sql', '<b>SQL SELECT</b> (three labs) plus INSERT / UPDATE / DELETE; <b>relational algebra</b>; the <b>relational model</b> ("for sure, very important").'],
    ['trig', 'trig', '<b>Constraints with and without triggers</b>, and the Assignment 2 concepts (functions, triggers).'],
    ['ddl', 'ddl', '<b>DDL is conceptual only</b>: no memorising command syntax.'],
    ['secrec', 'secrec', '<b>Security and recovery basics</b> from Week 12: GRANT/REVOKE, least privilege, SQL injection, WAL, UNDO/REDO, checkpoints.']
  ];
  const PLAN = [
    [8, 'Transactions and 2PL, then security & recovery', 'txn'],
    [9, 'Normalization: FDs → BCNF, 4NF, non-loss', 'norm'],
    [10, 'ER: draw, map to relations, reverse', 'er'],
    [11, 'SQL DML, relational algebra, relational model', 'sql'],
    [12, 'Constraints, triggers, functions; then a full mock exam', 'exam'],
    [13, 'Exam morning: revision mode only', 'revise']
  ];
  App.tool({
    id: 'home', title: 'Home: route map', render: () => {
      const st = stats(), last = S.get('last', 'home'), lastCh = App.chapters.find(c => c.id === last);
      const next = App.chapters.find(c => App.chapProgress(c).p < 1);
      const today = new Date(); const ex = S.get('exams', []);
      const best = ex.length ? Math.max(...ex.map(x => Math.round(100 * x.mc / x.mn))) : null;
      return `<div class="hero"><div class="heroTop"><div><div class="crumb" style="color:var(--lime)">CIS*3530 Database Systems & Concepts · Fall 2026 · Ritu Chaturvedi</div><h1>Your route to the final</h1>
        <p>Nine stations, one per syllabus topic. Work through each chapter, mark sections understood, and the line fills in. Every simulator runs real queries in your browser.</p></div>${cdHTML()}</div>
        <div class="tmap">${mapSVG(false)}${mapSVG(true)}</div></div>
        <div class="row" style="margin:-4px 0 18px">${next ? `<a class="btn pri" href="#${next.id}">Next stop: ${esc(next.short)} ▶</a>` : '<a class="btn pri" href="#revise">Everything marked: revise ▶</a>'}${lastCh && lastCh !== next ? `<a class="btn" href="#${lastCh.id}">Resume ${esc(lastCh.short)}</a>` : ''}<a class="btn" href="#watch">▶ Video lessons</a><a class="btn" href="#podcast">☾ Bedtime podcast</a><a class="btn" href="#drills">Unlimited drills</a><a class="btn" href="#quizzes">Class quizzes</a><a class="btn" href="#exam">Mock exam</a><a class="btn" href="#revise">Last-minute revision</a><a class="btn" href="#grades">Grade calculator</a></div>
        <div class="grid3 feat"><a class="panel" href="#watch"><h3>▶ Watch</h3><p>${(App.LESSONS || []).length} narrated, animated video lessons, one per chapter (${(App.LESSONS || []).reduce((n, l) => n + App.Lessons.mins(l), 0)} min in all). Pictures build up as the narrator explains, with a check question in each.</p><span class="tag g">${Object.keys(S.map('lw')).length}/${(App.LESSONS || []).length} watched</span></a>
        <a class="panel" href="#drills"><h3>∞ Drill</h3><p>${(App.DRILLS || []).length} kinds of exam question generated fresh every time: closures, keys, normal forms, schedules, logs, NULL traps, ER mapping. Each with a worked answer.</p><span class="tag g">${Object.values(S.map('drill')).reduce((n, d) => n + (d.n || 0), 0)} answered</span></a>
        <a class="panel" href="#playbook"><h3>✎ Answer</h3><p>The exam playbook: a time plan, a method and a model answer for every short-answer type, and the query patterns behind most SQL and algebra questions.</p><span class="tag g">8 answer types</span></a></div>
        <div class="stat"><div><b>${st.k}/${st.n}</b><span>sections understood</span></div><div><b>${st.ex}/${st.exT}</b><span>worked examples finished</span></div><div><b>${st.known}/${st.cards}</b><span>flashcards known (box 4+)</span></div><div><b>${st.tried ? Math.round(100 * st.right / st.tried) + '%' : '–'}</b><span>practice correct (${st.tried}/${st.bank} tried)</span></div><div><b>${best === null ? '–' : best + '%'}</b><span>best mock exam (${ex.length} taken)</span></div></div>
        <div class="grid2"><div class="panel"><h3>What the review lecture stressed</h3><ul class="tight">${STRESS.map(([r, ch, t]) => `<li>${t} <a href="#${r}">Open ▸</a></li>`).join('')}</ul></div>
        <div><div class="panel" style="margin-bottom:12px"><h3>Class quizzes from scratch</h3><p>All nine CourseLink quizzes (1–6, 8–10) with their tables and original options. Answer each one fresh, then read why the key is right.</p><a class="btn pri" href="#quizzes">Start the class quizzes ▸</a></div>
        <div class="panel"><h3>Five-day plan</h3><ul class="tight">${PLAN.map(([d, t, r]) => { const past = today.getMonth() === 11 && today.getFullYear() === 2026 && today.getDate() > d; return `<li style="${past ? 'opacity:.55' : ''}"><b>Dec ${d}</b>: <a href="#${r}">${t}</a>${today.getFullYear() === 2026 && today.getMonth() === 11 && today.getDate() === d ? ' <span class="tag hot">today</span>' : ''}${(ep => ep ? `<br><a class="refs" href="#podcast" data-goto="podcast|pod-${ep.id}">☾ Bedtime: ${esc(ep.title)}</a>` : '')((App.PODCAST || []).find(e => e.date === '2026-12-' + String(d).padStart(2, '0')))}</li>`; }).join('')}</ul></div></div></div>
        <h2>Exam format</h2><div class="grid3"><div class="panel"><h4>Section 1</h4><p>15–20 multiple choice, possibly matching (about 20–22 marks).</p></div><div class="panel"><h4>Section 2</h4><p>4–5 short answers: the more important part. Covers almost everything taught.</p></div><div class="panel"><h4>Logistics</h4><p>Sun Dec 13, 8:30–10:30am, ROZH 101 (Rozanski). Possible bonus: your instructor's name and the name of the Head of the School of Computer Science: check the SoCS website.</p></div></div>
        <h2>Chapters</h2><div class="chapcards">${App.chapters.map(c => { const p = App.chapProgress(c); return `<a class="chap" href="#${c.id}"><span class="tag g">${esc(c.week)}</span> ${HOTCH.includes(c.id) ? '<span class="tag hot">stressed in review</span>' : ''}<h3>${esc(c.title)}</h3><p>${esc(strip(c.intro).slice(0, 140))}…</p><div class="bar"><i style="width:${Math.round(p.p * 100)}%"></i></div><div class="mini"><span>${p.k}/${p.n} sections</span><span>${Math.round(p.p * 100)}%</span></div></a>`; }).join('')}</div>`;
    }
  });

  /* ================= CHEAT SHEET ================= */
  const CHEAT = [
    ['model', 'Relational vocabulary', '<table class="t"><tr><th>Formal</th><th>Informal</th></tr><tr><td>relation</td><td>table</td></tr><tr><td>tuple</td><td>row</td></tr><tr><td>attribute</td><td>column</td></tr><tr><td>domain</td><td>set of allowed atomic values</td></tr><tr><td>degree</td><td>number of attributes</td></tr><tr><td>cardinality</td><td>number of tuples</td></tr></table><p>Schema R(A1, …, An) = structure; instance = the tuples at a given moment.</p>', 1],
    ['model', 'Properties of a relation', '<ul class="tight"><li>distinct relation name and attribute names</li><li>each cell holds one atomic value from the attribute\'s domain</li><li>no duplicate tuples (a relation is a set)</li><li>the order of tuples and of attributes has no significance</li></ul>'],
    ['model', 'Keys at a glance', '<p><b>Superkey</b> (unique) ⊇ <b>candidate key</b> (unique and minimal) → one is chosen as the <b>primary key</b>; the others are <b>alternate keys</b>. <b>Foreign key</b>: refers to the PK of another (or the same) relation. <b>Composite key</b>: several attributes. <b>Surrogate key</b>: system-generated, no business meaning.</p>', 1],
    ['model', 'Integrity constraints: which operation can violate them', '<table class="t"><tr><th>Constraint</th><th>Rule</th><th>Violated by</th></tr><tr><td>domain</td><td>atomic value from the domain</td><td>INSERT, UPDATE</td></tr><tr><td>key</td><td>no two tuples share a key value</td><td>INSERT, UPDATE</td></tr><tr><td>entity integrity</td><td>PK never NULL</td><td>INSERT, UPDATE</td></tr><tr><td>referential integrity</td><td>FK = an existing PK value, or NULL</td><td>INSERT, UPDATE; DELETE of a referenced row</td></tr></table>', 1],
    ['ra', 'Operators: degree and cardinality', '<table class="t"><tr><th>Operation</th><th>Degree</th><th>Cardinality</th></tr><tr><td>σ<sub>c</sub>(R)</td><td>deg R</td><td>0 … |R|</td></tr><tr><td>π<sub>L</sub>(R)</td><td>|L|</td><td>≤ |R| (duplicates removed)</td></tr><tr><td>R ∪ S</td><td>deg R</td><td>max(|R|,|S|) … |R|+|S|</td></tr><tr><td>R ∩ S</td><td>deg R</td><td>0 … min(|R|,|S|)</td></tr><tr><td>R − S</td><td>deg R</td><td>0 … |R|</td></tr><tr><td>R × S</td><td>deg R + deg S</td><td>|R| · |S|</td></tr><tr><td>R ⋈ S</td><td>deg R + deg S − #common</td><td>0 … |R| · |S|</td></tr><tr><td>R ⟕ S</td><td>as ⋈</td><td>≥ |R|</td></tr><tr><td>R ÷ S</td><td>deg R − deg S</td><td>≤ |π<sub>R−S</sub>(R)|</td></tr></table>', 1],
    ['ra', 'Division recipe', '<p>R(A, B) ÷ S(B) = π<sub>A</sub>(R) − π<sub>A</sub>( (π<sub>A</sub>(R) × S) − R )</p><p>All candidates A, minus those missing at least one B. Use it for <b>all / every</b>.</p>', 1],
    ['ra', 'English → algebra cues', '<ul class="tight"><li><b>and</b> about different tuples: ∩, or a self-join with ρ</li><li><b>or</b>: ∪, or σ with ∨</li><li><b>not / never</b>: − (all minus those that do)</li><li><b>all / every</b>: ÷</li><li><b>at least two</b>: self-join with ≠ on the key</li><li>project (π) last; σ as early as possible</li></ul>'],
    ['ra', 'Join family', '<ul class="tight"><li>θ-join: σ<sub>θ</sub>(R × S); equijoin: θ uses only =, keeps both columns</li><li>natural join ⋈: = on <b>all</b> same-named attributes, one copy kept; none in common ⇒ ×</li><li>outer joins ⟕ ⟖ ⟗: keep dangling tuples of left / right / both, padded with NULL</li></ul>'],
    ['sql', 'SELECT skeleton and evaluation order', '<pre>SELECT [DISTINCT] cols, aggregates  -- 5\nFROM tables / joins                 -- 1\nWHERE row condition                 -- 2\nGROUP BY cols                       -- 3\nHAVING group condition              -- 4\nORDER BY cols [ASC | DESC]          -- 6</pre>', 1],
    ['sql', 'Predicates', '<ul class="tight"><li><code>BETWEEN a AND b</code> inclusive</li><li><code>IN (list | subquery)</code></li><li><code>LIKE \'S%_\'</code>: % any string, _ one character; case-sensitive (ILIKE ignores case)</li><li><code>IS [NOT] NULL</code></li><li><code>EXISTS (subquery)</code></li><li><code>x &gt; ALL (…)</code>, <code>x = ANY (…)</code></li></ul>'],
    ['sql', 'NULL rules', '<ul class="tight"><li>any comparison with NULL is UNKNOWN; WHERE keeps only TRUE</li><li>aggregates ignore NULL; COUNT(*) counts rows</li><li><code>x NOT IN (… NULL …)</code> is never TRUE ⇒ 0 rows</li><li>PostgreSQL ORDER BY ASC puts NULLs last (DESC: first)</li></ul>', 1],
    ['sql', 'GROUP BY and HAVING', '<ul class="tight"><li>every SELECT column is grouped or inside an aggregate</li><li>no aggregates in WHERE; filter groups with HAVING</li><li>aggregate without GROUP BY ⇒ one row (even for 0 input rows)</li><li>COUNT(DISTINCT col) counts distinct non-null values</li></ul>', 1],
    ['sql', 'Subquery forms', '<ul class="tight"><li>scalar: <code>= (SELECT …)</code> must return ≤ 1 row</li><li><code>IN / NOT IN (SELECT col …)</code></li><li><code>EXISTS / NOT EXISTS</code>, usually correlated (refers to the outer row)</li><li><code>&gt; ALL / ANY (SELECT …)</code></li><li>derived table in FROM needs an alias</li></ul>', 1],
    ['sql', 'Joins in SQL', '<pre>FROM S JOIN SP ON S.sno = SP.sno       -- inner\nFROM S NATURAL JOIN SP                -- every common column\nFROM S LEFT JOIN SP ON S.sno = SP.sno  -- keep every S row\nFROM S, SP WHERE S.sno = SP.sno       -- comma style</pre><p>Filter the right table in <b>ON</b> to keep unmatched left rows; COUNT a right-table column so they count 0.</p>'],
    ['sql', 'Division: double NOT EXISTS', '<pre>SELECT sname FROM S\nWHERE NOT EXISTS (SELECT * FROM P WHERE color = \'RED\'\n  AND NOT EXISTS (SELECT * FROM SP\n      WHERE SP.sno = S.sno AND SP.pno = P.pno));</pre><p>"There is no red part this supplier does not supply."</p>', 1],
    ['sql', 'Set operations', '<p><code>UNION</code>, <code>INTERSECT</code>, <code>EXCEPT</code> remove duplicates; add <code>ALL</code> to keep them. Operands need the same number of columns with compatible types; column names come from the first query.</p>'],
    ['sql', 'INSERT, UPDATE, DELETE', '<pre>INSERT INTO S VALUES (\'S7\', \'PATEL\', 20, \'GUELPH\');\nINSERT INTO S (sno, sname) VALUES (\'S8\', \'LEE\');   -- others NULL\nINSERT INTO T SELECT …;\nUPDATE SP SET qty = qty + 10 WHERE pno = \'P1\';\nDELETE FROM SP WHERE sno = \'S2\';</pre><p>No WHERE ⇒ every row.</p>'],
    ['sql', 'PostgreSQL gotchas', '<ul class="tight"><li>\'single quotes\' = string; "double quotes" = identifier</li><li>SELECT aliases work in ORDER BY, not in WHERE/HAVING</li><li>7 / 2 = 3 (integer division)</li><li>ORDER BY x DESC, y: DESC applies only to x</li></ul>', 1],
    ['er', 'Chen notation', '<table class="t"><tr><td>rectangle / double rectangle</td><td>entity type / weak entity type</td></tr><tr><td>diamond / double diamond</td><td>relationship / identifying relationship</td></tr><tr><td>oval, underlined</td><td>attribute, key attribute</td></tr><tr><td>dashed underline</td><td>partial key</td></tr><tr><td>double oval / dashed oval</td><td>multivalued / derived attribute</td></tr><tr><td>oval with sub-ovals</td><td>composite attribute</td></tr><tr><td>single / double line</td><td>partial / total participation</td></tr><tr><td>1, N, M on lines</td><td>cardinality ratio</td></tr></table>', 1],
    ['er', 'From requirements to ER', '<ul class="tight"><li>nouns with their own data ⇒ entity types; descriptive nouns ⇒ attributes</li><li>verbs ⇒ relationships</li><li>"each X has many Y" + "each Y belongs to one X" ⇒ 1:N</li><li>"must / at least one / every" ⇒ total participation (double line)</li><li>"may / can" ⇒ partial participation</li><li>identified only through an owner ⇒ weak entity + partial key</li></ul>', 1],
    ['er', 'ER → relational: 7 steps', '<ol class="tight"><li>strong entity ⇒ relation (simple components of composite attributes)</li><li>weak entity ⇒ relation + owner PK as FK; PK = owner PK + partial key</li><li>1:1 ⇒ FK on the total-participation side</li><li>1:N ⇒ FK on the N side (+ relationship attributes)</li><li>M:N ⇒ new relation, PK = both FKs (+ attributes)</li><li>multivalued attribute ⇒ new relation (owner PK, value), both in PK</li><li>n-ary ⇒ new relation with every participant\'s PK</li></ol>', 1],
    ['er', 'Relational → ER clues', '<ul class="tight"><li>PK made of two FKs ⇒ M:N relationship (non-key columns are its attributes)</li><li>PK = FK + own attribute ⇒ weak entity (own attribute = partial key)</li><li>non-key FK ⇒ 1:N, the FK table is the N side; NOT NULL ⇒ total participation</li><li>non-key FK with UNIQUE ⇒ 1:1</li><li>FK to its own table ⇒ recursive relationship</li><li>(owner PK, value) table ⇒ multivalued attribute</li></ul>', 1],
    ['norm', 'FD vocabulary', '<ul class="tight"><li>X → Y: tuples equal on X are equal on Y; X is the determinant</li><li>trivial: Y ⊆ X</li><li>full: Y depends on X but on no proper subset of X</li><li>partial: a non-key attribute depends on part of a composite key</li><li>transitive: X → Y → Z with Y not a key</li><li>Armstrong: reflexivity, augmentation, transitivity</li></ul>', 1],
    ['norm', 'Normal forms ladder', '<table class="t"><tr><th>NF</th><th>Condition</th></tr><tr><td>1NF</td><td>atomic values only</td></tr><tr><td>2NF</td><td>1NF + no partial dependency on the PK</td></tr><tr><td>3NF</td><td>2NF + no transitive dependency (non-key → non-key)</td></tr><tr><td>BCNF</td><td>every determinant is a candidate key</td></tr><tr><td>4NF</td><td>BCNF + no MVDs (or all MVDs are FDs)</td></tr></table><p>A single-attribute PK ⇒ automatically 2NF. An all-key relation ⇒ BCNF.</p>', 1],
    ['norm', 'Finding the highest normal form', '<ol class="tight"><li>find the candidate keys (attribute closure)</li><li>list every non-trivial FD</li><li>LHS a proper part of a key, RHS non-key ⇒ not 2NF</li><li>LHS non-key, RHS non-key ⇒ not 3NF</li><li>any LHS not a candidate key ⇒ not BCNF</li><li>a non-trivial MVD ⇒ not 4NF</li><li>name the FD that breaks each form in your answer</li></ol>', 1],
    ['norm', 'Decompose and prove non-loss', '<p>For a violating FD X → Y: R1(X, Y) and R2(R − Y). X stays in both (as FK in R2).</p><p><b>Rissanen</b>: (1) the common attributes form a candidate key of at least one relation; (2) every FD is still derivable from R1 and R2.</p><p>Lossy sign: the join creates spurious tuples.</p>', 1],
    ['norm', 'Attribute closure X⁺', '<p>X⁺ := X; repeat: for each A → B with A ⊆ X⁺, add B; stop when nothing changes. X is a superkey iff X⁺ is every attribute.</p><p>R(A,B,C,D), A → B, B → C: A⁺ = ABC, (AD)⁺ = ABCD ⇒ AD is a key.</p>'],
    ['norm', 'MVDs and 4NF', '<p>A →→ B | C: for each A, the set of B values is independent of the set of C values (every combination appears). Fix: R1(A, B) and R2(A, C).</p>'],
    ['ddl', 'Constraints in CREATE TABLE', '<ul class="tight"><li>PRIMARY KEY = unique + not null</li><li>FOREIGN KEY … REFERENCES = referential integrity</li><li>NOT NULL, UNIQUE (NULLs allowed), CHECK (condition)</li><li>column-level or table-level (composite keys need table-level)</li></ul>'],
    ['ddl', 'DELETE vs TRUNCATE vs DROP', '<table class="t"><tr><th></th><th>DELETE</th><th>TRUNCATE</th><th>DROP</th></tr><tr><td>removes</td><td>chosen rows</td><td>all rows</td><td>table + rows</td></tr><tr><td>table stays</td><td>yes</td><td>yes</td><td>no</td></tr><tr><td>WHERE</td><td>yes</td><td>no</td><td>no</td></tr></table><p>DROP default is RESTRICT (fails if referenced); CASCADE also drops dependent FK constraints.</p>', 1],
    ['ddl', 'Copying and altering tables', '<ul class="tight"><li>CREATE TABLE T2 AS (SELECT …): structure + rows, <b>no keys</b></li><li>… WHERE 1 = 2: structure only</li><li>ALTER TABLE ADD col: NULL in existing rows, so not NOT NULL</li><li>ALTER TABLE ADD CONSTRAINT: needed for circular FKs</li></ul>', 1],
    ['trig', 'Trigger anatomy (PostgreSQL)', '<pre>CREATE FUNCTION f() RETURNS TRIGGER\nLANGUAGE plpgsql AS $$\nBEGIN … RETURN NEW; END; $$;\n\nCREATE TRIGGER t\n{BEFORE | AFTER | INSTEAD OF} {INSERT | UPDATE | DELETE} ON S\nFOR EACH {ROW | STATEMENT}\nEXECUTE FUNCTION f();</pre>', 1],
    ['trig', 'NEW and OLD', '<table class="t"><tr><th>Event</th><th>NEW</th><th>OLD</th></tr><tr><td>INSERT</td><td>yes</td><td>no</td></tr><tr><td>UPDATE</td><td>yes</td><td>yes</td></tr><tr><td>DELETE</td><td>no</td><td>yes</td></tr></table><p>BEFORE ROW may change NEW or return NULL to skip the row; AFTER ignores the return value.</p>', 1],
    ['trig', 'PL/pgSQL function skeleton', '<pre>CREATE OR REPLACE FUNCTION name(p1 TYPE)\nRETURNS TYPE LANGUAGE plpgsql AS $$\nDECLARE v TYPE;\nBEGIN\n  SELECT … INTO v FROM … WHERE x = p1;  -- or $1\n  IF … THEN … END IF;\n  RAISE NOTICE \'value %\', v;\n  RETURN v;\nEND; $$;</pre><p>Procedure: CREATE PROCEDURE, run with CALL, no return value.</p>'],
    ['trig', 'Cursor loop', '<pre>DECLARE c CURSOR FOR SELECT …;\nOPEN c;\nLOOP\n  FETCH c INTO v1, v2;\n  EXIT WHEN NOT FOUND;\n  …\nEND LOOP;\nCLOSE c;</pre>'],
    ['txn', 'ACID and who provides it', '<table class="t"><tr><td><b>A</b>tomicity</td><td>all or nothing</td><td>recovery (UNDO)</td></tr><tr><td><b>C</b>onsistency</td><td>valid state → valid state</td><td>programmer + constraints</td></tr><tr><td><b>I</b>solation</td><td>no interference</td><td>concurrency control (2PL)</td></tr><tr><td><b>D</b>urability</td><td>committed survives failure</td><td>recovery (REDO, log)</td></tr></table>', 1],
    ['txn', 'Concurrency problems', '<ul class="tight"><li><b>lost update</b> (w-w): a write overwrites another based on a stale read</li><li><b>dirty read</b> (w-r): read an uncommitted value that is later rolled back</li><li><b>unrepeatable read</b> (r-w): the same item read twice gives different values</li><li><b>phantom</b>: a re-run query sees new or missing rows</li></ul>', 1],
    ['txn', 'Conflict serializability', '<ul class="tight"><li>conflict = different transactions, same item, at least one write</li><li>precedence graph: Ti → Tj when Ti\'s conflicting operation comes first</li><li>cycle ⇒ not conflict serializable</li><li>no cycle ⇒ serializable; each topological order is an equivalent serial schedule</li></ul>', 1],
    ['txn', 'Locks and 2PL', '<table class="t"><tr><th></th><th>S</th><th>X</th></tr><tr><th>S held</th><td>grant</td><td>wait</td></tr><tr><th>X held</th><td>wait</td><td>wait</td></tr></table><p><b>2PL</b>: every lock before the first unlock (growing, then shrinking) ⇒ conflict serializable. <b>Strict 2PL</b>: keep X locks to commit ⇒ no dirty reads. Deadlock is still possible.</p>', 1],
    ['txn', 'Transaction states', '<p>active → partially committed → committed; active or partially committed → failed → aborted (rolled back); both end in terminated. (E&amp;N 20.2)</p>'],
    ['secrec', 'Security vocabulary', '<ul class="tight"><li>CIA: confidentiality, integrity, availability</li><li>authentication = who are you; authorization = what may you do</li><li>least privilege: only what the job needs</li><li>DCL = GRANT, REVOKE (vs DDL, DML, TCL)</li></ul>', 1],
    ['secrec', 'GRANT, REVOKE, roles', '<pre>GRANT SELECT, UPDATE ON Grade TO ta1;\nREVOKE UPDATE ON Grade FROM ta1;\nCREATE ROLE instructor;\nGRANT SELECT ON Grade TO instructor;\nGRANT instructor TO alice;</pre>'],
    ['secrec', 'SQL injection', '<p>Input such as <code>S2\' OR 1=1 --</code> concatenated into SQL changes the query. Use parameterized queries: <code>WHERE sno = $1</code> with the value bound separately.</p>', 1],
    ['secrec', 'Recovery essentials', '<ul class="tight"><li>log: &lt;START T&gt;, &lt;T, X, old, new&gt;, &lt;COMMIT T&gt;</li><li>WAL: log record on disk before the data page</li><li>after a crash: REDO committed, UNDO uncommitted</li><li>checkpoint: start recovery from the last one</li><li>media failure: backup + archived logs</li></ul>', 1]
  ].map((x, i) => ({ id: 'c' + i, ch: x[0], h: x[1], b: x[2], hot: !!x[3] }));
  App.CHEAT = CHEAT;
  function highlight(root, words) {
    if (!words.length) return;
    const re = new RegExp('(' + words.map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')', 'gi');
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); const nodes = []; while (w.nextNode()) nodes.push(w.currentNode);
    nodes.forEach(n => {
      const parts = n.nodeValue.split(re); if (parts.length < 2) return;
      const f = document.createDocumentFragment();
      parts.forEach((p, i) => { if (!p) return; if (i % 2) { const m = document.createElement('mark'); m.textContent = p; f.appendChild(m); } else f.appendChild(document.createTextNode(p)); });
      n.replaceWith(f);
    });
  }
  const chipsHTML = (attr, cur) => `<div class="chips" ${attr}><button data-c="all" class="${cur === 'all' ? 'on' : ''}">All chapters</button>${App.chapters.map(c => `<button data-c="${c.id}" class="${cur === c.id ? 'on' : ''}">${esc(c.short)}</button>`).join('')}</div>`;
  const cf = { ch: 'all', q: '', hot: false };
  App.tool({
    id: 'cheat', title: 'Cheat sheet & glossary', render: () => {
      if (App._scrollTo) { cf.ch = 'all'; cf.q = ''; cf.hot = false; }
      return `<div class="crumb">Study tool</div><h1>Cheat sheet & glossary</h1><p class="lede">Formulas, recipes and definitions on one searchable page. Coral tags mark exam-critical entries. The glossary below holds every flashcard.</p>
        <div class="row"><input type="search" data-cq value="${esc(cf.q)}" placeholder="Filter, e.g. BCNF, NULL, 2PL…" style="flex:1;min-width:200px" aria-label="Filter the cheat sheet"><label><input type="checkbox" data-chot ${cf.hot ? 'checked' : ''}> exam-critical only</label></div>
        ${chipsHTML('data-cch', cf.ch)}<div data-cout></div>`;
    },
    mount: page => {
      const out = $('[data-cout]', page);
      function draw() {
        const words = cf.q.toLowerCase().split(/\s+/).filter(Boolean);
        const ok = (ch, hot, txt) => (cf.ch === 'all' || ch === cf.ch) && (!cf.hot || hot) && words.every(w => txt.includes(w));
        const es = CHEAT.filter(e => ok(e.ch, e.hot, (e.h + ' ' + strip(e.b)).toLowerCase()));
        const gs = App.CARDS.filter(c => ok(c.ch, c.hot, (c.f + ' ' + c.b).toLowerCase())).sort((a, b) => a.f.localeCompare(b.f));
        out.innerHTML = `<h2>Formulas & methods <span class="tag">${es.length}</span></h2>${es.length ? `<div class="cheat">${es.map(e => `<div class="ce" id="ce-${e.id}">${e.hot ? '<span class="tag hot">exam</span>' : ''}<span class="tag">${esc(chName(e.ch))}</span><h4>${esc(e.h)}</h4>${e.b}</div>`).join('')}</div>` : '<p class="refs">No entries match.</p>'}
          <h2>Glossary <span class="tag">${gs.length}</span></h2>${gs.length ? `<div class="cheat">${gs.map(c => `<div class="ce" id="g-${c.id}">${c.hot ? '<span class="tag hot">exam</span>' : ''}<h4>${esc(c.f)}</h4><p>${esc(c.b)}</p><div class="refs">${esc(chName(c.ch))}</div></div>`).join('')}</div>` : '<p class="refs">No terms match.</p>'}`;
        highlight(out, words);
      }
      $('[data-cq]', page).addEventListener('input', e => { cf.q = e.target.value; draw(); });
      $('[data-chot]', page).addEventListener('change', e => { cf.hot = e.target.checked; draw(); });
      $('[data-cch]', page).addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (!b) return; cf.ch = b.dataset.c; $$('[data-cch] button', page).forEach(x => x.classList.toggle('on', x === b)); draw(); });
      draw();
    }
  });

  /* ================= FLASHCARDS (Leitner) ================= */
  const BOXN = ['New', 'Box 1', 'Box 2', 'Box 3', 'Box 4', 'Box 5'];
  const ff = { ch: 'all', hot: false, skip: true }; let deck = [], pos = 0, flipped = false;
  function buildDeck() {
    const box = S.map('fc'); const key = b => b === 1 ? 0 : b === 0 ? 1 : b;
    deck = shuffle(App.CARDS.filter(c => (ff.ch === 'all' || c.ch === ff.ch) && (!ff.hot || c.hot) && (!ff.skip || (box[c.id] || 0) < 5)))
      .sort((a, b) => key(box[a.id] || 0) - key(box[b.id] || 0));
    pos = 0; flipped = false;
  }
  App.tool({
    id: 'cards', title: 'Flashcards', render: () => {
      if (App._fcPreset === 'hot') { ff.ch = 'all'; ff.hot = true; ff.skip = true; App._fcPreset = null; deck = []; }
      return `<div data-fcapp><div class="crumb">Study tool · ${App.CARDS.length} cards</div><h1>Flashcards</h1><p class="lede">Leitner boxes: "Got it" moves a card up a box, "Again" sends it back to box 1, "Hard" keeps it in place and repeats it later. Cards you struggle with come first. Box 4+ counts as known.</p>
        ${chipsHTML('data-fch', ff.ch)}
        <div class="row"><label><input type="checkbox" data-fhot ${ff.hot ? 'checked' : ''}> exam-critical only</label><label><input type="checkbox" data-fskip ${ff.skip ? 'checked' : ''}> skip box 5 (mastered)</label><button class="btn sm" data-frestart>Restart deck</button></div>
        <div class="boxes" data-fbox></div>
        <div class="flash"><div class="fc" data-fc tabindex="0" role="button" aria-label="Flashcard: press to flip"><div class="front"></div><div class="back"></div></div></div>
        <div class="row" style="justify-content:center"><button class="btn" data-r="again">Again <span class="kbd">1</span></button><button class="btn" data-r="hard">Hard <span class="kbd">2</span></button><button class="btn pri" data-r="good">Got it <span class="kbd">3</span></button></div>
        <p class="refs" style="text-align:center">Click the card or press Space to flip.</p></div>`;
    },
    mount: page => {
      const fc = $('[data-fc]', page);
      function draw() {
        const box = S.map('fc'); const pool = App.CARDS.filter(c => (ff.ch === 'all' || c.ch === ff.ch) && (!ff.hot || c.hot));
        const cnt = [0, 0, 0, 0, 0, 0]; pool.forEach(c => cnt[box[c.id] || 0]++);
        $('[data-fbox]', page).innerHTML = cnt.map((n, i) => `<span>${BOXN[i]}: <b>${n}</b></span>`).join('');
        fc.classList.toggle('flip', flipped);
        const c = deck[pos];
        if (!c) {
          $('.front', fc).innerHTML = deck.length ? `Deck complete<small>${deck.length} reviews this round. Restart to go again.</small>` : 'No cards here<small>Change the filters, or untick "skip box 5".</small>';
          $('.back', fc).innerHTML = ''; fc.classList.remove('flip');
        } else {
          $('.front', fc).innerHTML = `${esc(c.f)}<small>${esc(chName(c.ch))} · ${BOXN[box[c.id] || 0]} · card ${pos + 1} of ${deck.length}${c.hot ? ' · exam-critical' : ''}</small>`;
          $('.back', fc).innerHTML = `<div><b>${esc(c.f)}</b><p style="margin-top:8px">${esc(c.b)}</p></div>`;
        }
        $$('[data-r]', page).forEach(b => b.disabled = !c || !flipped);
      }
      function flip() { if (!deck[pos]) return; flipped = !flipped; draw(); }
      function rate(r) {
        const c = deck[pos]; if (!c || !flipped) return; const b = S.map('fc')[c.id] || 0;
        S.put('fc', c.id, r === 'good' ? Math.min(5, Math.max(b, 1) + 1) : r === 'again' ? 1 : Math.max(b, 1));
        if (r === 'again') deck.splice(Math.min(deck.length, pos + 4), 0, c); else if (r === 'hard') deck.push(c);
        pos++; flipped = false; draw();
      }
      App._fcKeys = e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); flip(); } else if ('123'.includes(e.key) && e.key.length === 1) rate(['again', 'hard', 'good'][+e.key - 1]); };
      fc.addEventListener('click', flip);
      $$('[data-r]', page).forEach(b => b.addEventListener('click', () => rate(b.dataset.r)));
      const rebuild = () => { buildDeck(); draw(); };
      $('[data-fch]', page).addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (!b) return; ff.ch = b.dataset.c; $$('[data-fch] button', page).forEach(x => x.classList.toggle('on', x === b)); rebuild(); });
      $('[data-fhot]', page).addEventListener('change', e => { ff.hot = e.target.checked; rebuild(); });
      $('[data-fskip]', page).addEventListener('change', e => { ff.skip = e.target.checked; rebuild(); });
      $('[data-frestart]', page).addEventListener('click', rebuild);
      if (!deck.length || pos >= deck.length) buildDeck();
      draw();
    }
  });
  document.addEventListener('keydown', e => {
    if (!$('[data-fcapp]') || !App._fcKeys || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.target.closest && e.target.closest('input,textarea,select,a,button:not([data-fc])')) return;
    App._fcKeys(e);
  });

  /* ================= PRACTICE ================= */
  const optsHTML = q => `<div class="opts">${q.o.map((x, i) => `<button class="opt" data-i="${i}"><span class="k">${String.fromCharCode(97 + i)}</span><span>${x}</span></button>`).join('')}</div>`;
  function statusTag(id) { const r = S.map('qs')[id]; return !r ? '' : r.last ? '<span class="tag g">✓ right last time</span>' : '<span class="tag hot">✗ missed last time</span>'; }
  function pqHTML(q) {
    const meta = `<div class="qmeta"><span class="tag g">${esc(chName(q.ch))}</span>${q.hot ? '<span class="tag hot">exam-critical</span>' : ''}<span class="tag">${esc(q.src || '')}</span>${q.type === 'short' ? '<span class="tag">short answer</span>' : ''}${statusTag(q.id)}</div>`;
    if (q.type === 'short') return `<div class="q" id="pq-${q.id}" data-pq="${q.id}">${meta}<div class="qt">${q.q}</div><textarea rows="4" placeholder="Write your answer here first (not saved), then compare." aria-label="Your answer"></textarea><div class="row" style="margin-top:8px"><button class="btn sm pri" data-show>Show model answer</button></div><div class="expl" hidden><b>Model answer</b>${q.model}<div class="row" style="margin-top:10px"><button class="btn sm" data-self="1">✓ I had the key points</button><button class="btn sm" data-self="0">✗ I missed something</button></div></div></div>`;
    return `<div class="q" id="pq-${q.id}" data-pq="${q.id}">${meta}<div class="qt">${q.q}</div>${q.type === 'multi' ? '<div class="refs">Select all that apply, then press Check.</div>' : ''}${optsHTML(q)}${q.type === 'multi' ? '<button class="btn sm pri" data-pcheck style="margin-top:8px">Check</button>' : ''}<div class="expl" hidden></div></div>`;
  }
  document.addEventListener('click', e => {
    const box = e.target.closest('[data-pq]'); if (!box) return; const q = BYID[box.dataset.pq];
    if (e.target.closest('[data-retry]')) { const t = document.createElement('div'); t.innerHTML = pqHTML(q); box.replaceWith(t.firstElementChild); return; }
    if (q.type === 'short') {
      const sh = e.target.closest('[data-show]'); if (sh) { $('.expl', box).hidden = false; sh.hidden = true; }
      const sb = e.target.closest('[data-self]'); if (sb) { record(q.id, sb.dataset.self === '1'); $$('[data-self]', box).forEach(b => { b.disabled = true; b.classList.toggle('on', b === sb); }); }
      return;
    }
    const opts = $$('.opt', box), ans = [].concat(q.a);
    const reveal = picked => {
      opts.forEach((b, i) => { b.classList.toggle('right', ans.includes(i)); b.classList.toggle('wrong', picked.includes(i) && !ans.includes(i)); b.disabled = true; });
      const ok = picked.length === ans.length && picked.every(i => ans.includes(i)); record(q.id, ok);
      const ex = $('.expl', box); ex.hidden = false;
      ex.innerHTML = `<b class="${ok ? 'okt' : 'badt'}">${ok ? 'Correct.' : 'Not quite.'}</b> ${q.why || ''} <div class="row" style="margin-top:8px"><button class="btn sm" data-retry>Try again</button></div>`;
      const c = $('[data-pcheck]', box); if (c) c.disabled = true;
    };
    const b = e.target.closest('.opt');
    if (b && !b.disabled) { if (q.type === 'multi') b.classList.toggle('sel'); else reveal([+b.dataset.i]); return; }
    if (e.target.closest('[data-pcheck]')) reveal(opts.map((x, i) => x.classList.contains('sel') ? i : -1).filter(i => i >= 0));
  });
  const pf = { ch: 'all', k: 'all' };
  const PK = [['all', 'All'], ['mcq', 'Multiple choice'], ['short', 'Short answer'], ['hot', 'Exam-critical'], ['missed', 'Missed last time'], ['new', 'Not tried yet']];
  App.tool({
    id: 'practice', title: 'Practice questions', render: () => {
      if (App._scrollTo && /^pq-/.test(App._scrollTo)) { pf.ch = 'all'; pf.k = 'all'; }
      return `<div class="crumb">Study tool · ${App.BANK.length} questions from the quizzes, worksheets, labs and Exam Jams</div><h1>Practice questions</h1><p class="lede">Answer, read why, and the result is saved. Short answers: write first, then compare with the model answer and mark yourself honestly.</p>
        ${chipsHTML('data-pch', pf.ch)}<div class="chips" data-pk>${PK.map(([k, t]) => `<button data-k="${k}" class="${pf.k === k ? 'on' : ''}">${t}</button>`).join('')}</div><p class="refs" data-pcount></p><div data-plist></div>`;
    },
    mount: page => {
      function draw() {
        const qs = S.map('qs');
        const list = App.BANK.filter(q => (pf.ch === 'all' || q.ch === pf.ch) && (pf.k === 'all' || (pf.k === 'mcq' && q.type !== 'short') || (pf.k === 'short' && q.type === 'short') || (pf.k === 'hot' && q.hot) || (pf.k === 'missed' && qs[q.id] && !qs[q.id].last) || (pf.k === 'new' && !qs[q.id])));
        const tried = list.filter(q => qs[q.id]), right = tried.filter(q => qs[q.id].last).length;
        $('[data-pcount]', page).textContent = `${list.length} questions · ${tried.length} tried · ${right} right on the last attempt`;
        $('[data-plist]', page).innerHTML = list.length ? list.map(pqHTML).join('') : '<p>No questions match. Try another filter.</p>';
      }
      $('[data-pch]', page).addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (!b) return; pf.ch = b.dataset.c; $$('[data-pch] button', page).forEach(x => x.classList.toggle('on', x === b)); draw(); });
      $('[data-pk]', page).addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (!b) return; pf.k = b.dataset.k; $$('[data-pk] button', page).forEach(x => x.classList.toggle('on', x === b)); draw(); });
      draw();
    }
  });

  /* ================= MOCK EXAM ================= */
  let X = null; // {mode, mcq:[q], sa:[q], ans:{id:[i]}, txt:{id:s}, end, done, self:{id:1|0}}
  function roundRobin(pool, n) {
    const by = {}; shuffle(pool.slice()).sort((a, b) => (b.hot ? 1 : 0) - (a.hot ? 1 : 0)).forEach(q => (by[q.ch] = by[q.ch] || []).push(q));
    const chs = shuffle(Object.keys(by)), out = [];
    while (out.length < n && chs.some(c => by[c].length)) chs.forEach(c => { if (out.length < n && by[c].length) out.push(by[c].shift()); });
    return out;
  }
  function startExam(mode) {
    const mcqs = App.BANK.filter(q => q.type !== 'short'), shorts = App.BANK.filter(q => q.type === 'short'), qs = S.map('qs');
    let mcq, sa = [], mins;
    if (mode === 'full') {
      mcq = roundRobin(mcqs, 18); mins = 120;
      const pick = ch => { const c = shuffle(shorts.filter(q => q.ch === ch && !sa.includes(q))); if (c[0]) sa.push(c[0]); };
      ['er', 'norm', 'txn'].forEach(pick); pick(shuffle(['sql', 'trig', 'secrec'])[0]);
    } else if (mode === 'weak') {
      const weak = mcqs.filter(q => !qs[q.id] || !qs[q.id].last);
      mcq = shuffle(weak).slice(0, 10); if (mcq.length < 10) mcq = mcq.concat(shuffle(mcqs.filter(q => !mcq.includes(q))).slice(0, 10 - mcq.length)); mins = 15;
    } else { mcq = roundRobin(mcqs, 10); mins = 15; }
    X = { mode, mcq, sa, ans: {}, txt: {}, self: {}, end: Date.now() + mins * 6e4, mins, done: false };
  }
  function fmtMs(ms) { ms = Math.max(0, ms); const h = Math.floor(ms / 36e5), m = Math.floor(ms % 36e5 / 6e4), s = Math.floor(ms % 6e4 / 1e3); return (h ? h + ':' + pad(m) : m) + ':' + pad(s); }
  TICK.exam = el => { if (!X || X.done) return; const ms = X.end - Date.now(); el.textContent = fmtMs(ms); el.classList.toggle('badt', ms < 5 * 6e4); if (ms <= 0) finishExam(true); };
  function grade(q) { const a = (X.ans[q.id] || []).slice().sort(), r = [].concat(q.a).slice().sort(); return a.length === r.length && a.every((v, i) => v === r[i]); }
  function finishExam(timeout) {
    if (!X || X.done) return; X.done = true;
    X.mcq.forEach(q => record(q.id, grade(q)));
    const right = X.mcq.filter(grade).length; X.right = right;
    const h = S.get('exams', []); h.push({ at: Date.now(), mode: X.mode, mc: right, mn: X.mcq.length }); S.set('exams', h.slice(-30));
    if (timeout) App.toast('Time is up: exam submitted');
    if ($('[data-exam]')) App.route();
  }
  function xqHTML(q, n) {
    const picked = X.ans[q.id] || [], ans = [].concat(q.a);
    const cls = i => !X.done ? (picked.includes(i) ? 'sel' : '') : (ans.includes(i) ? 'right' : picked.includes(i) ? 'wrong' : '');
    const ok = X.done && grade(q);
    return `<div class="q" data-xq="${q.id}"><div class="qmeta"><b>${n}.</b><span class="tag g">${esc(chName(q.ch))}</span>${q.type === 'multi' ? '<span class="tag">select all that apply</span>' : ''}${X.done ? `<span class="tag ${ok ? 'g' : 'hot'}">${ok ? '✓ correct' : picked.length ? '✗ wrong' : '✗ unanswered'}</span>` : ''}</div><div class="qt">${q.q}</div><div class="opts">${q.o.map((x, i) => `<button class="opt ${cls(i)}" data-i="${i}" ${X.done ? 'disabled' : ''}><span class="k">${String.fromCharCode(97 + i)}</span><span>${x}</span></button>`).join('')}</div>${X.done ? `<div class="expl">${q.why || ''} <span class="refs">${esc(q.src || '')}</span></div>` : ''}</div>`;
  }
  function xsHTML(q, n) {
    return `<div class="q" data-xs="${q.id}"><div class="qmeta"><b>${n}.</b><span class="tag g">${esc(chName(q.ch))}</span><span class="tag">short answer</span></div><div class="qt">${q.q}</div>${X.done ? `<pre style="white-space:pre-wrap">${esc(X.txt[q.id] || '(no answer written)')}</pre><div class="expl"><b>Model answer</b>${q.model}<div class="row" style="margin-top:10px"><button class="btn sm ${X.self[q.id] === 1 ? 'on' : ''}" data-xself="1">✓ I had the key points</button><button class="btn sm ${X.self[q.id] === 0 ? 'on' : ''}" data-xself="0">✗ I missed something</button></div></div>` : `<textarea rows="7" data-xt placeholder="Your answer" aria-label="Your answer">${esc(X.txt[q.id] || '')}</textarea>`}</div>`;
  }
  const MODES = { full: 'Full mock: 18 multiple choice + 4 short answers, 2 hours', sprint: 'Sprint: 10 multiple choice, 15 minutes', weak: 'Weak-spot sprint: 10 questions you missed or have not tried, 15 minutes' };
  function examPage() {
      const hist = S.get('exams', []).slice().reverse();
      const histHTML = hist.length ? `<h2>History</h2><table class="t"><tr><th>When</th><th>Mode</th><th>Multiple choice</th></tr>${hist.slice(0, 10).map(x => `<tr><td>${new Date(x.at).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</td><td>${esc(x.mode)}</td><td>${x.mc}/${x.mn} (${Math.round(100 * x.mc / x.mn)}%)</td></tr>`).join('')}</table>` : '';
      if (!X) return `<div class="crumb">Study tool</div><h1>Mock exam</h1><p class="lede">Questions are drawn across every chapter, exam-critical ones first. Answers stay hidden until you submit; the timer submits for you when it runs out.</p>
        <div class="cols">${Object.keys(MODES).map(k => `<div class="panel"><h3>${MODES[k].split(':')[0]}</h3><p>${MODES[k].split(': ')[1]}</p><button class="btn pri" data-xstart="${k}">Start</button></div>`).join('')}</div>${histHTML}`;
      const total = X.mcq.length + X.sa.length;
      let h = `<div data-exam><div class="panel" style="position:sticky;top:68px;z-index:5;display:flex;gap:14px;align-items:center;flex-wrap:wrap">`;
      if (!X.done) h += `<span class="timer" data-tick="exam">${fmtMs(X.end - Date.now())}</span><span data-xprog></span><span style="flex:1"></span><button class="btn sm" data-xquit>Abandon</button><button class="btn pri" data-xsubmit>Submit</button>`;
      else { const sd = Object.values(X.self).filter(v => v === 1).length; h += `<b class="timer">${X.right}/${X.mcq.length}</b><span>multiple choice (${Math.round(100 * X.right / X.mcq.length)}%)${X.sa.length ? ` · short answers self-marked complete: <b data-xsd>${sd}/${X.sa.length}</b>` : ''}</span><span style="flex:1"></span><button class="btn pri" data-xnew>New exam</button>`; }
      h += `</div><h1>${esc(MODES[X.mode].split(':')[0])}${X.done ? ': results' : ''}</h1><p class="refs">${total} questions · ${X.mins} minutes${X.done ? ' · wrong answers are already saved to "Missed last time" in Practice' : ''}</p>`;
      h += `<h2>Section 1: multiple choice</h2>${X.mcq.map((q, i) => xqHTML(q, i + 1)).join('')}`;
      if (X.sa.length) h += `<h2>Section 2: short answer</h2>${X.sa.map((q, i) => xsHTML(q, X.mcq.length + i + 1)).join('')}`;
      if (!X.done) h += `<div class="row"><button class="btn pri" data-xsubmit>Submit exam</button></div>`;
      return h + '</div>' + (X.done ? histHTML : '');
  }
  App.tool({
    id: 'exam', title: 'Mock exam', render: () => '<div data-xwrap>' + examPage() + '</div>',
    mount: pageEl => {
      const page = $('[data-xwrap]', pageEl);
      const prog =() => { const el = $('[data-xprog]', page); if (el && X) el.textContent = `${X.mcq.filter(q => (X.ans[q.id] || []).length).length}/${X.mcq.length} answered`; };
      prog();
      page.addEventListener('click', e => {
        const st = e.target.closest('[data-xstart]'); if (st) { startExam(st.dataset.xstart); App.route(); return; }
        if (e.target.closest('[data-xnew]')) { X = null; App.route(); return; }
        const qu = e.target.closest('[data-xquit]'); if (qu) { if (qu.dataset.arm) { X = null; App.route(); } else { qu.dataset.arm = 1; qu.textContent = 'Click again to abandon'; } return; }
        const sb = e.target.closest('[data-xsubmit]');
        if (sb) { const un = X.mcq.filter(q => !(X.ans[q.id] || []).length).length; if (un && !sb.dataset.arm) { $$('[data-xsubmit]', page).forEach(b => { b.dataset.arm = 1; b.textContent = `${un} unanswered: submit anyway?`; }); return; } finishExam(false); return; }
        const sf = e.target.closest('[data-xself]'); if (sf && X && X.done) { const id = sf.closest('[data-xs]').dataset.xs; X.self[id] = +sf.dataset.xself; record(id, X.self[id] === 1); $$('[data-xself]', sf.closest('[data-xs]')).forEach(b => b.classList.toggle('on', b === sf)); const d = $('[data-xsd]', page); if (d) d.textContent = `${Object.values(X.self).filter(v => v === 1).length}/${X.sa.length}`; return; }
        const o = e.target.closest('[data-xq] .opt'); if (!o || !X || X.done) return;
        const box = o.closest('[data-xq]'), q = BYID[box.dataset.xq], i = +o.dataset.i; let a = X.ans[q.id] || [];
        if (q.type === 'multi') a = a.includes(i) ? a.filter(x => x !== i) : a.concat(i); else a = [i];
        X.ans[q.id] = a; $$('.opt', box).forEach((b, k) => b.classList.toggle('sel', a.includes(k))); prog();
      });
      page.addEventListener('input', e => { const t = e.target.closest('[data-xt]'); if (t && X) X.txt[t.closest('[data-xs]').dataset.xs] = t.value; });
    }
  });

  /* ================= REVISION MODE ================= */
  const REV = {
    model: ['Degree = number of attributes; cardinality = number of tuples. A relation is a set: no duplicate tuples, no order, atomic values.', 'Superkey ⊇ candidate key (minimal) → primary key; the rest are alternate keys. A foreign key refers to a primary key.', 'Entity integrity: no NULL in the PK. Referential integrity: an FK value exists as a PK value, or is NULL.', 'INSERT can violate all four constraints; DELETE only referential integrity; UPDATE any of them.'],
    ra: ['σ picks rows, π picks columns and removes duplicates, × pairs everything (degrees add, cardinalities multiply).', '⋈ matches every same-named attribute; with none in common it equals ×. Outer joins keep dangling tuples with NULL.', '∪, ∩, − need union-compatible operands.', '"all / every" ⇒ ÷; "not" ⇒ −; "at least two" ⇒ self-join with ρ.'],
    sql: ['FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY.', 'Non-aggregated SELECT columns must be in GROUP BY; aggregates go in HAVING, never WHERE.', '= (subquery) must return one row; use IN for several.', 'ORDER BY x DESC, y: DESC applies only to x (Quiz 4 Q3).', 'IS NULL, not = NULL. COUNT(col) skips NULLs. NOT IN with a NULL returns nothing.', 'Division: double NOT EXISTS. Keep zero counts: LEFT JOIN + condition in ON + COUNT(right column).', '\'string\' vs "identifier"; LIKE is case-sensitive.'],
    er: ['Know every Chen symbol: double rectangle, double diamond, double oval, dashed oval, double line.', 'Cardinality from "one / many"; participation from "must / at least one" (total) vs "may" (partial).', '7 steps: entity; weak (owner PK + partial key); 1:1 FK on total side; 1:N FK on N side; M:N new relation; multivalued new relation; n-ary new relation.', 'Reverse: PK of two FKs ⇒ M:N; PK = FK + attribute ⇒ weak entity; non-key FK ⇒ 1:N (NOT NULL ⇒ total).', 'Composite attributes become their components; derived attributes are not stored.'],
    norm: ['Full, partial (part of a composite key → non-key) and transitive (non-key → non-key) dependencies.', '2NF: no partial dependency. 3NF: no transitive dependency. BCNF: every determinant is a candidate key. 4NF: BCNF and no MVDs (unless they are FDs).', 'Quiz 6 Q6: partial ⇒ violates 2NF; transitive ⇒ violates 3NF. Do not swap them.', 'Single-attribute PK ⇒ already 2NF.', 'Decompose on the violating FD: R1(X, Y), R2(R − Y). Non-loss: the common attribute is a key of one side (Rissanen), FDs preserved.', 'MVD A →→ B | C ⇒ split into (A, B) and (A, C) for 4NF.'],
    ddl: ['PK = unique + not null; FK = referential integrity; CHECK, UNIQUE, NOT NULL.', 'CREATE TABLE AS copies rows and types but not keys; WHERE 1 = 2 copies structure only.', 'DROP default RESTRICT; CASCADE drops dependent FK constraints. TRUNCATE = all rows, table stays.', 'Quiz 8: FK violation, duplicate PK, NULL PK, "double quotes" are identifiers.'],
    trig: ['Trigger = event + condition + action. BEFORE / AFTER / INSTEAD OF; FOR EACH ROW / STATEMENT.', 'NEW for INSERT and UPDATE; OLD for UPDATE and DELETE.', 'PostgreSQL: trigger function (RETURNS TRIGGER) first, then CREATE TRIGGER … EXECUTE FUNCTION. DROP TRIGGER keeps the function.', 'Function skeleton: CREATE FUNCTION … RETURNS … LANGUAGE plpgsql AS $$ DECLARE … BEGIN … RETURN …; END; $$.', 'Parameters by name or $1. Cursor: OPEN, FETCH, EXIT WHEN NOT FOUND, CLOSE.'],
    txn: ['ACID: recovery gives A and D (UNDO / REDO), concurrency control gives I, programmer + constraints give C.', 'Lost update (w-w), dirty read (w-r then abort), unrepeatable read, phantom.', 'Conflict = different transactions, same item, at least one write. Edge from the earlier operation. Cycle ⇒ not serializable.', 'No cycle ⇒ list the equivalent serial schedules (topological orders).', '2PL: no lock after the first unlock ⇒ serializable. Deadlock still possible. Strict 2PL keeps X locks to commit.', 'Lock traces: a waiting transaction reads the value written by the lock holder after it commits.'],
    secrec: ['CIA; authentication (who) vs authorization (what); least privilege.', 'GRANT … ON … TO; REVOKE … FROM; roles; DCL.', 'SQL injection ⇒ parameterized queries.', 'WAL: log first. After a crash: REDO committed, UNDO uncommitted. Checkpoints shorten recovery; backups + archived logs handle media failure.']
  };
  App.tool({
    id: 'revise', title: 'Last-minute revision', render: () => {
      const qs = S.map('qs'), box = S.map('fc');
      const weakCh = App.chapters.filter(c => App.chapProgress(c).p < 0.5);
      const missed = App.BANK.filter(q => qs[q.id] && !qs[q.id].last);
      const shaky = App.CARDS.filter(c => box[c.id] === 1);
      const seen = new Set(); const traps = App.meta.traps.filter(t => { const k = strip(t.h); if (seen.has(k)) return false; seen.add(k); return true; });
      return `<div class="hero"><div class="heroTop"><div><div class="crumb" style="color:var(--lime)">Revision mode</div><h1>Last-minute revision</h1><p>One page: what is most likely on the exam, your weak spots, every chapter's must-knows and every exam trap from the site.</p></div>${cdHTML()}</div></div>
        <div class="grid2"><div class="panel"><h3>Most likely on the exam</h3><ol class="tight"><li>Transactions: ACID, problems, precedence graph, 2PL traces</li><li>ER: draw from requirements, map to relations, reverse</li><li>Normalization: FDs, highest NF, BCNF / 4NF decomposition, non-loss proof</li><li>SQL SELECT incl. GROUP BY, subqueries, division; INSERT / UPDATE / DELETE</li><li>Relational algebra expressions and results</li><li>Keys and integrity constraints; triggers and functions (conceptual)</li><li>Security and recovery vocabulary</li></ol></div>
        <div class="panel"><h3>Your weak spots right now</h3><ul class="tight">
          <li>${weakCh.length ? `Chapters under half understood: ${weakCh.map(c => `<a href="#${c.id}">${esc(c.short)}</a>`).join(', ')}` : 'Every chapter is at least half marked understood.'}</li>
          <li>${missed.length ? `<a href="#practice" data-goto="practice" data-pmissed>${missed.length} practice questions</a> missed on the last attempt` : 'No missed practice questions on record.'}</li>
          <li>${shaky.length ? `${shaky.length} flashcards in box 1` : 'No flashcards stuck in box 1.'} · <a href="#cards" data-fchot>Drill exam-critical cards</a></li>
          <li>Redo the <a href="#quizzes">class quizzes</a> from scratch.</li></ul>
          <div class="row" style="margin-top:10px"><a class="btn pri" href="#exam">Take a sprint exam</a></div></div></div>
        <div class="row" style="margin:18px 0 6px"><h2 style="margin:0;flex:1">Chapter by chapter</h2><button class="btn sm" data-rall="1">Expand all</button><button class="btn sm" data-rall="0">Collapse all</button></div>
        ${App.chapters.map(c => { const tr = traps.filter(t => t.ch === c.id); return `<details class="ex" ${HOTCH.includes(c.id) ? 'open' : ''}><summary>${esc(c.title)} <span class="tag" style="margin-left:8px">${esc(c.week)}</span>${HOTCH.includes(c.id) ? '<span class="tag hot" style="margin-left:6px">stressed</span>' : ''}</summary><ul class="tight">${(REV[c.id] || []).map(x => `<li>${esc(x)}</li>`).join('')}</ul>${tr.length ? `<h4>Exam traps</h4>${tr.map(t => `<div class="trap">${t.h} <a href="#${c.id}" data-goto="${c.id}|${t.el}" style="font-size:13px">(see section)</a></div>`).join('')}` : ''}<p><a class="btn sm" href="#${c.id}">Open chapter ▸</a></p></details>`; }).join('')}
        <h2>Rapid fire: exam-critical definitions</h2><p class="refs">Say the answer out loud, then open the card.</p>
        <div class="cols">${App.CARDS.filter(c => c.hot).map(c => `<details class="ex"><summary>${esc(c.f)}</summary><p>${esc(c.b)}</p></details>`).join('')}</div>
        <h2>Exam-day checklist</h2><ul class="tight"><li>Sun Dec 13, 8:30am, ROZH 101 (Rozanski Hall). Bring your student card and pencils (bubble sheets are possible).</li><li>Section 1 (multiple choice / matching) first; leave time for the short answers, which carry more weight.</li><li>Short answers: state the FD or the rule you use, underline PKs, name FKs, show the precedence-graph edges with the operations that cause them.</li><li>Bonus: know your instructor's name and the name of the Head of the School of Computer Science.</li></ul>`;
    },
    mount: page => {
      $$('[data-rall]', page).forEach(b => b.addEventListener('click', () => $$('details.ex', page).forEach(d => { if (d.querySelector('ul.tight')) d.open = b.dataset.rall === '1'; })));
      const p = $('[data-pmissed]', page); if (p) p.addEventListener('click', () => { pf.ch = 'all'; pf.k = 'missed'; });
      const f = $('[data-fchot]', page); if (f) f.addEventListener('click', () => { App._fcPreset = 'hot'; });
    }
  });

  /* ================= BOOKMARKS ================= */
  App.tool({
    id: 'bookmarks', title: 'Bookmarks & progress', render: () => {
      const bm = S.map('bm'); const ids = Object.keys(bm).sort((a, b) => bm[b].at - bm[a].at);
      return `<div data-bmwrap><div class="crumb">Study tool</div><h1>Bookmarks & progress</h1><p class="lede">Bookmark any section or worked example with the ribbon icon next to its title.</p>
        ${ids.length ? ids.map(id => `<div class="ce" style="display:flex;gap:10px;align-items:center"><div style="flex:1"><a href="#${esc(bm[id].r)}" data-goto="${esc(bm[id].r)}|${esc(id)}"><b>${esc(bm[id].t)}</b></a><div class="refs">${esc(chName(bm[id].r))} · saved ${new Date(bm[id].at).toLocaleDateString()}</div></div><button class="btn sm" data-unbm="${esc(id)}">Remove</button></div>`).join('') : '<div class="panel"><p>No bookmarks yet.</p></div>'}
        <h2>Your progress</h2><div class="chapcards">${App.chapters.map(c => { const p = App.chapProgress(c); return `<a class="chap" href="#${c.id}"><h3>${esc(c.short)}</h3><div class="bar"><i style="width:${Math.round(p.p * 100)}%"></i></div><div class="mini"><span>${p.k}/${p.n} sections</span><span>${Math.round(p.p * 100)}%</span></div></a>`; }).join('')}</div>
        <h2>Reset</h2><p>Clears sections understood, worked examples, flashcard boxes, practice results, exam history and bookmarks on this device. Your theme stays.</p><button class="btn" data-reset>Reset all progress</button></div>`;
    },
    mount: pageEl => {
      $('[data-bmwrap]', pageEl).addEventListener('click', e => {
        const u = e.target.closest('[data-unbm]'); if (u) { S.put('bm', u.dataset.unbm, null); App.toast('Bookmark removed'); App.route(); return; }
        const r = e.target.closest('[data-reset]'); if (r) { if (r.dataset.arm) { S.reset(); X = null; deck = []; App.toast('Progress reset'); App.route(); } else { r.dataset.arm = 1; r.textContent = 'Click again to erase everything'; r.classList.add('pri'); } }
      });
    }
  });
})();
