/* Chapters: Relational model (W1) and Relational algebra (W2-W3) + shared inline quiz widget */
(function () {
  const { esc, $, $$, relHTML } = App;

  /* ---------- shared: inline check-yourself question ---------- */
  // App.quick(q, options[], answer index | [indices], why, opts{multi})
  let qn = 0;
  App.quick = function (q, options, ans, why, o) {
    o = o || {}; const id = 'qk' + (++qn); const multi = Array.isArray(ans);
    return `<div class="q" data-quick="${id}" data-ans="${[].concat(ans).join(',')}" ${multi ? 'data-multi="1"' : ''}><div class="qt">${q}</div>
      ${multi ? '<div class="qmeta">Select all that apply, then press Check.</div>' : ''}
      <div class="opts">${options.map((x, i) => `<button class="opt" data-i="${i}"><span class="k">${String.fromCharCode(97 + i)}</span><span>${x}</span></button>`).join('')}</div>
      ${multi ? '<button class="btn sm pri" data-qcheck>Check</button>' : ''}<div class="expl" hidden>${why}</div></div>`;
  };
  document.addEventListener('click', e => {
    const q = e.target.closest('[data-quick]'); if (!q) return;
    const ans = q.dataset.ans.split(',').map(Number), multi = !!q.dataset.multi, opts = $$('.opt', q);
    const reveal = picked => {
      opts.forEach((b, i) => { b.classList.toggle('right', ans.includes(i)); b.classList.toggle('wrong', picked.includes(i) && !ans.includes(i)); b.disabled = true; });
      const ok = picked.length === ans.length && picked.every(i => ans.includes(i));
      const ex = $('.expl', q); ex.hidden = false; ex.innerHTML = `<b class="${ok ? 'okt' : 'badt'}">${ok ? 'Correct.' : 'Not quite.'}</b> ` + ex.innerHTML.replace(/^<b class="(okt|badt)">.*?<\/b> /, '');
      const ch = $('[data-qcheck]', q); if (ch) ch.disabled = true;
    };
    const b = e.target.closest('.opt');
    if (b && !b.disabled) { if (multi) b.classList.toggle('sel'); else reveal([+b.dataset.i]); return; }
    if (e.target.closest('[data-qcheck]')) reveal(opts.map((x, i) => x.classList.contains('sel') ? i : -1).filter(i => i >= 0));
  });
  App.trap = t => `<div class="trap">${t}</div>`;
  App.why = t => `<div class="why">${t}</div>`;
  App.def = (term, t, src) => `<div class="def"><b>${term}</b> ${t}${src ? `<div class="refs">${src}</div>` : ''}</div>`;
  const ra = (src, ds, name) => { const r = App.RA.evalProgram(src, ds); const x = r[r.length - 1]; return App.RA.toPublic(x.rel, name || ''); };
  App.raTable = (src, ds, name, opts) => relHTML(ra(src, ds, name), Object.assign({ cap: name ? `<b>${esc(name)}</b>` : `<code>${esc(src)}</code>` }, opts || {}));

  /* ================= Relational model ================= */
  // key checker instances
  const KI = {
    S: App.DATA.sp.rels.S,
    SP: App.DATA.sp.rels.SP,
    Course: { cols: ['deptCode', 'courseNo', 'courseName'], rows: [['CIS', '3530', 'Introduction to Databases'], ['CIS', '2520', 'Data Structures'], ['MATH', '2520', 'Linear Algebra'], ['CIS', '3750', 'System Analysis'], ['STAT', '2040', 'Statistics I']] },
    Movies: App.DATA.movies.rels.Movies
  };
  function keyHTML() {
    return `<div class="lab" data-keylab><div class="lh"><span class="tag">Interactive</span><b>Superkey / candidate key checker</b></div>
      <div class="row"><label for="kl-r">Relation</label><select id="kl-r">${Object.keys(KI).map(k => `<option>${k}</option>`).join('')}</select></div>
      <p class="refs">Click attributes to build a set X. The checker tests uniqueness on this instance and minimality (whether any smaller subset is already unique).</p>
      <div class="chips" data-attrs></div><div data-out></div></div>`;
  }
  function keyMount(root) {
    const el = $('[data-keylab]', root); if (!el) return;
    const sel = $('select', el), chips = $('[data-attrs]', el), out = $('[data-out]', el); let X = [];
    const uniq = (rel, set) => { const idx = set.map(a => rel.cols.indexOf(a)); const seen = new Map(); const dup = new Set(); rel.rows.forEach((r, i) => { const k = JSON.stringify(idx.map(j => r[j])); if (seen.has(k)) { dup.add(i); dup.add(seen.get(k)); } else seen.set(k, i); }); return dup; };
    function draw() {
      const rel = KI[sel.value];
      chips.innerHTML = rel.cols.map(c => `<button class="${X.includes(c) ? 'on' : ''}" data-c="${esc(c)}">${esc(c)}</button>`).join('');
      if (!X.length) { out.innerHTML = relHTML({ name: sel.value, cols: rel.cols, rows: rel.rows }) + '<p class="refs">Pick one or more attributes.</p>'; return; }
      const dup = uniq(rel, X);
      let verdict, cls;
      if (dup.size) { verdict = `<b>{${X.join(', ')}}</b> is <b>not a superkey</b>: the highlighted rows share the same values on X, so X cannot tell them apart.`; cls = 'badbox'; }
      else {
        const smaller = X.filter(a => uniq(rel, X.filter(b => b !== a)).size === 0 && X.length > 1);
        if (smaller.length) { verdict = `<b>{${X.join(', ')}}</b> is unique on this instance, so it behaves as a <b>superkey</b>, but it is <b>not minimal</b>: drop <b>${smaller.map(esc).join(' or ')}</b> and the rest is still unique. A candidate key must be irreducible.`; cls = 'note'; }
        else { verdict = `<b>{${X.join(', ')}}</b> is unique and irreducible on this instance, so it is a <b>candidate key</b> here. If it is the one the designer picks, it becomes the <b>primary key</b>; other candidate keys become <b>alternate keys</b>.`; cls = 'okbox'; }
      }
      out.innerHTML = relHTML({ name: sel.value, cols: rel.cols, rows: rel.rows }, { rowCls: i => dup.has(i) ? 'bad' : '', cellCls: (i, j) => X.includes(rel.cols[j]) ? 'cellhi' : '' }) + `<div class="${cls}">${verdict}</div><p class="refs">Caution: one instance can <i>disprove</i> a key (a duplicate) but never <i>prove</i> one. Keys come from the meaning of the data (business rules), which must hold for every possible instance.</p>`;
    }
    chips.addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (!b) return; const c = b.dataset.c; X = X.includes(c) ? X.filter(x => x !== c) : X.concat(c); draw(); });
    sel.addEventListener('change', () => { X = []; draw(); }); draw();
  }
  function cartHTML() {
    return `<div class="lab" data-cartlab><div class="lh"><span class="tag">Interactive</span><b>Build a Cartesian product, then pick a relation</b></div>
      <div class="row"><label>A1 = {<input data-a1 value="2, 4" style="width:120px">}</label><label>A2 = {<input data-a2 value="1, 3, 5" style="width:120px">}</label></div>
      <div data-out></div></div>`;
  }
  function cartMount(root) {
    const el = $('[data-cartlab]', root); if (!el) return; const out = $('[data-out]', el); let pick = new Set();
    function draw() {
      const A = $('[data-a1]', el).value.split(',').map(s => s.trim()).filter(Boolean), B = $('[data-a2]', el).value.split(',').map(s => s.trim()).filter(Boolean);
      const P = []; A.forEach(a => B.forEach(b => P.push([a, b])));
      out.innerHTML = `<p>A1 × A2 has |A1| × |A2| = ${A.length} × ${B.length} = <b>${P.length}</b> ordered pairs. Click pairs to choose a subset r: any subset is a relation on (A1, A2).</p>
        <div class="chips">${P.map((p, i) => `<button class="${pick.has(i) ? 'on' : ''}" data-p="${i}">(${esc(p[0])}, ${esc(p[1])})</button>`).join('')}</div>
        <p>r = { ${[...pick].sort((a, b) => a - b).map(i => P[i] ? `(${esc(P[i][0])}, ${esc(P[i][1])})` : '').filter(Boolean).join(', ') || '∅'} }  ⇒ degree 2, cardinality ${[...pick].filter(i => P[i]).length}.</p>`;
    }
    el.addEventListener('input', () => { pick = new Set(); draw(); });
    el.addEventListener('click', e => { const b = e.target.closest('[data-p]'); if (!b) return; const i = +b.dataset.p; pick.has(i) ? pick.delete(i) : pick.add(i); draw(); });
    draw();
  }

  App.chapter({
    id: 'model', title: 'The relational model', short: 'Relational model', week: 'Week 1',
    refs: 'W1.pdf p.12-46 · Worksheet 1 · Quiz 1 · Elmasri & Navathe 7e Ch. 1.1, 2.1, 5.1-5.2',
    intro: 'Everything else in the course (algebra, SQL, ER mapping, normalization) is built on the vocabulary below. Expect several MCQs on degree, cardinality, keys and the three integrity constraints.',
    sections: [
      { id: 'basics', t: 'Database, DBMS, data model', h: () => `
        ${App.def('Database', 'A shared collection of logically related data (and its description), designed to meet the information needs of a mini-world / organization.', 'W1 p.12-13')}
        ${App.def('Data', 'Known facts that can be recorded and have an implicit meaning.')}
        ${App.def('Mini-world', 'The part of the real world about which data is stored (e.g., student grades and transcripts at a university).')}
        ${App.def('DBMS', 'A software system that enables users to define, create and maintain the database and provides controlled access to it (in this course: PostgreSQL).')}
        ${App.def('Database system', 'The DBMS software together with the data itself (sometimes the applications too).')}
        ${App.def('Data model', 'A notation for describing data: its <b>structure</b>, <b>constraints</b> on content, and <b>operations</b> on it. Examples: relational (this course), semistructured, and the historic network / hierarchical models.', 'W1 p.14')}
        ${App.why('The data model is why SQL, relational algebra and normalization all talk about the same thing: the relational model fixes the structure (relations), the constraints (keys, integrity) and the operations (algebra) that a relational DBMS must support.')}
        ${App.quick('Which statement best describes a DBMS?', ['The data stored on disk', 'Software that lets users define, create, maintain and control access to a database', 'A set of relation schemas', 'The part of the real world the data describes'], 1, 'The DBMS is the <i>software</i>. The data is the database; the set of relation schemas is the database schema; the part of the real world is the mini-world.')}` },
      { id: 'math', t: 'A relation is a set', h: () => `
        <p>Formally a relation is a mathematical concept based on sets. Given domains D<sub>1</sub>, …, D<sub>n</sub>, a relation r(R) on R(A<sub>1</sub>, …, A<sub>n</sub>) is a <b>subset of the Cartesian product</b> dom(A<sub>1</sub>) × … × dom(A<sub>n</sub>).</p>
        ${cartHTML()}
        ${App.quick('Let A1 = {p, q, r, s}, A2 = {1, 2, 3}, A3 = {100, 200}. Is r1 = {&lt;p, q, 1, 100&gt;, &lt;s, t, 3, 200&gt;, &lt;p, 1, 2, 3&gt;} a relation on A1, A2, A3?', ['True', 'False'], 1, 'False. A relation on A1, A2, A3 contains 3-tuples whose 1st value is from A1, 2nd from A2 and 3rd from A3. These tuples have 4 values and t is not in any domain. By contrast r = {&lt;q,2,100&gt;, &lt;s,3,200&gt;, &lt;p,1,200&gt;} <i>is</i> a relation (W1 p.19).')}
        <h3>Properties of relations</h3>
        <ul class="tight"><li>Each relation name is distinct in the schema; each attribute name is distinct within a relation.</li><li>Each cell holds exactly <b>one atomic value</b> (this is 1NF).</li><li>All values of an attribute come from the same <b>domain</b>.</li><li><b>No duplicate tuples</b>; the order of tuples and of attributes has no significance.</li></ul>
        ${App.trap('Relations are <b>sets</b> in the theory and in relational algebra (duplicates disappear). SQL tables are <b>bags</b>: duplicates stay unless you write DISTINCT, and set operators UNION / INTERSECT / EXCEPT remove them (W1 p.26).')}` },
      { id: 'terms', t: 'Terminology: degree, cardinality, schema, instance', h: () => `
        <div class="grid2"><div>${relHTML(Object.assign({ name: 'S' }, App.DATA.sp.rels.S))}</div><div>
        <table class="t"><tr><th>Formal term</th><th>Informal</th></tr><tr><td>relation</td><td>table</td></tr><tr><td>attribute</td><td>column (header)</td></tr><tr><td>tuple</td><td>row</td></tr><tr><td>domain</td><td>set of allowed values (like a type)</td></tr><tr><td><b>degree</b> (arity)</td><td>number of attributes</td></tr><tr><td><b>cardinality</b></td><td>number of tuples</td></tr></table></div></div>
        ${App.def('Relation schema', 'The structure, written R(A1, …, An), e.g. <code>S(sno, sname, status, city)</code>. Schemas rarely change.', 'W1 p.21')}
        ${App.def('Relation instance', 'The particular tuples in the relation at a moment. Instances change constantly.')}
        ${App.def('Database schema / instance', 'A set of relation schemas (S, P, SP) / a set of relation instances.')}
        ${App.quick('What are the degree and cardinality of S shown above?', ['degree 6, cardinality 4', 'degree 4, cardinality 6', 'degree 4, cardinality 4', 'degree 6, cardinality 6'], 1, 'Degree counts columns (sno, sname, status, city = 4). Cardinality counts rows (S1…S6 = 6). Mixing these up is the classic Quiz 1/2 mistake.')}
        ${App.trap('Degree = <b>columns</b>, cardinality = <b>rows</b>. Memory hook: "degree" goes across like a thermometer scale of attributes; "cardinality" counts the cards (tuples) in the deck.')}` },
      { id: 'keys', t: 'Keys: super, candidate, primary, alternate, foreign, surrogate', h: () => `
        ${App.def('Superkey', 'A set of one or more attributes whose combined values are unique: no two tuples can agree on all of them. Every relation has at least one (the set of all attributes, since there are no duplicate tuples). A superkey need not be minimal.', 'W1 p.30-31')}
        ${App.def('Candidate key (K)', 'A <b>minimal</b> superkey: unique, and <b>irreducible</b> (removing any attribute leaves a set that is not a superkey).', 'W1 p.33-34')}
        ${App.def('Primary key', 'The candidate key selected to identify tuples. <b>Alternate keys</b> are the candidate keys not selected.', 'W1 p.35-36')}
        ${App.def('Surrogate key', 'A system-generated, business-meaningless primary key (e.g., an auto-number) used to guarantee uniqueness.', 'W1 p.38')}
        ${App.def('Foreign key', 'A set of attributes FK in R1 that references R2 if (1) FK has the same domain as R2\'s primary key and (2) every FK value either occurs as a PK value in some tuple of R2 or is null.', 'W1 p.39')}
        ${keyHTML()}
        ${App.quick('In SP(sno, pno, qty), which statements are true? (SP.sno references S, SP.pno references P.)', ['{sno, pno} is the primary key', '{sno} alone is a candidate key', '{sno, pno, qty} is a superkey', 'sno in SP is a foreign key'], [0, 2, 3], 'A supplier supplies many parts, so sno alone repeats: not a key. {sno, pno} is unique and minimal. Adding qty keeps it unique, so {sno, pno, qty} is a superkey (not minimal). sno references S.sno, so it is a foreign key.')}` },
      { id: 'integrity', t: 'Integrity constraints', h: () => `
        <div class="grid3">
          <div class="panel"><h4>Domain constraint</h4><p>Each value of attribute A must be an <b>atomic</b> value from dom(A).</p><p class="refs">W1 p.42</p></div>
          <div class="panel"><h4>Entity integrity</h4><p><b>No primary key value can be null</b> (t[PK] ≠ null), because the PK identifies the tuple. The key constraint adds: no two tuples share a PK value.</p><p class="refs">W1 p.43 · W9 p.9</p></div>
          <div class="panel"><h4>Referential integrity</h4><p>A foreign key value must be an <b>existing PK value</b> in the referenced relation, <b>or null</b>. Involves <b>two</b> relations: referencing R1 → referenced R2.</p><p class="refs">W1 p.44-45</p></div></div>
        ${App.why('Entity integrity protects identification (a null key would be a row you cannot point at). Referential integrity protects connections (no shipment SP can mention a supplier that does not exist). In case (2), a null FK is allowed only if that FK is not part of its own relation\'s primary key, otherwise entity integrity would be broken (W1 p.44).')}
        <h3>Which constraint does each operation violate?</h3><p class="refs">Schema: S(<u>sno</u>, sname, status, city), P(<u>pno</u>, …), SP(<u>sno, pno</u>, qty), SP.sno → S, SP.pno → P. Current data as in Lab 2.</p>
        ${App.quick('INSERT INTO SP VALUES (\'S9\', \'P1\', 100); — there is no supplier S9.', ['Domain', 'Entity integrity', 'Referential integrity', 'Key (uniqueness)', 'None'], 2, 'S9 does not exist in S, so the foreign key SP.sno points nowhere: referential integrity.')}
        ${App.quick('INSERT INTO S VALUES (NULL, \'LEE\', 10, \'TORONTO\');', ['Domain', 'Entity integrity', 'Referential integrity', 'Key (uniqueness)', 'None'], 1, 'A null primary key value violates entity integrity. (Quiz 8 Q4b is the same idea with CLUB.)')}
        ${App.quick('INSERT INTO S VALUES (\'S1\', \'LEE\', 10, \'TORONTO\'); — S1 already exists.', ['Domain', 'Entity integrity', 'Referential integrity', 'Key (uniqueness)', 'None'], 3, 'Duplicate primary key value: the key constraint (in PostgreSQL: duplicate key value violates unique constraint).')}
        ${App.quick('UPDATE S SET status = \'high\' WHERE sno = \'S2\'; — status is INTEGER.', ['Domain', 'Entity integrity', 'Referential integrity', 'Key (uniqueness)', 'None'], 0, '\'high\' is not in dom(status), a set of integers: domain constraint.')}
        ${App.quick('DELETE FROM S WHERE sno = \'S1\'; — SP still has rows for S1.', ['Domain', 'Entity integrity', 'Referential integrity', 'Key (uniqueness)', 'None'], 2, 'Deleting a referenced parent leaves SP rows pointing at nothing. PostgreSQL refuses it (default NO ACTION / RESTRICT) unless the FK says ON DELETE CASCADE or SET NULL.')}
        ${App.quick('INSERT INTO SP VALUES (\'S6\', \'P1\', NULL);', ['Domain', 'Entity integrity', 'Referential integrity', 'Key (uniqueness)', 'None (if (S6, P1) is new)'], 4, 'qty is not part of the key and may be null; S6 and P1 exist. Nothing is violated as long as (S6, P1) is not already in SP.')}` },
      { id: 'sum', t: 'Summary & exam traps', h: () => `
        <ul class="tight"><li>Relation = set of tuples ⊆ Cartesian product of domains. Degree = #attributes, cardinality = #tuples.</li><li>Superkey ⊇ candidate key (minimal) → one is chosen as PK; the rest are alternate keys.</li><li>Three integrity constraints: domain, entity integrity (PK not null), referential integrity (FK matches a PK or is null).</li><li>Advantages of the relational model: simple, tables are understandable, queries in terms of rows and columns, <b>data independence</b> (W1 p.46).</li></ul>
        ${App.trap('"A foreign key can never be NULL" is <b>false</b>: RI allows null unless the FK is declared NOT NULL or is part of the PK.')}
        ${App.trap('"A relation can have only one candidate key" is <b>false</b>: it can have several (e.g., dnumber and dname in DEPARTMENT), but only one primary key.')}` }
    ]
  });
  App._mountKey = keyMount; App._mountCart = cartMount;
  // mount hooks attached after definition (sections reference DOM)
  const mc = App.chapters[App.chapters.length - 1];
  mc.sections.find(s => s.id === 'math').mount = cartMount;
  mc.sections.find(s => s.id === 'keys').mount = keyMount;

  /* ================= Relational algebra ================= */
  const JD = {
    quiz: { label: 'Quiz 2: Rel1 and Rel2', L: { name: 'Rel1', cols: ['A', 'C'], rows: [[3, 3], [6, 4], [2, 3], [7, 5]] }, R: { name: 'Rel2', cols: ['B', 'C', 'D'], rows: [[5, 1, 6], [1, 5, 9], [2, 3, 8]] } },
    slide: { label: 'W2 p.17: R1(col1) and R2(col1, col2)', L: { name: 'R1', cols: ['col1'], rows: [['a'], ['b']] }, R: { name: 'R2', cols: ['col1', 'col2'], rows: [['c', 1], ['a', 2], ['d', 3]] } },
    movies: { label: 'Movies (subset) and Roles', L: { name: 'Movies', cols: ['mID', 'title', 'year'], rows: [[1, 'Shining', 1980], [3, 'Chinatown', 1974], [4, 'Repulsion', 1965], [5, 'Star Wars IV', 1977]] }, R: { name: 'Roles', cols: ['mID', 'aID', 'character'], rows: [[1, 1, 'Jack Torrance'], [3, 1, 'Jake Gittes'], [1, 3, 'Delbert Grady'], [5, 2, 'Han Solo'], [6, 2, 'Bob Falfa']] } },
    over: { label: 'S and P: natural join over-matches on city', L: { name: 'S', cols: ['sno', 'sname', 'city'], rows: [['S1', 'SMITH', 'LONDON'], ['S2', 'JONES', 'PARIS'], ['S5', 'ADAMS', 'ATHENS']] }, R: { name: 'P', cols: ['pno', 'pname', 'city'], rows: [['P1', 'NUT', 'LONDON'], ['P2', 'BOLT', 'PARIS'], ['P3', 'SCREW', 'ROME']] } }
  };
  function joinHTML() {
    return `<div class="lab" data-joinlab><div class="lh"><span class="tag">Animated</span><b>From × to ⋈: watch which product rows survive</b></div>
      <div class="row"><label for="jl-d">Tables</label><select id="jl-d">${Object.keys(JD).map(k => `<option value="${k}">${esc(JD[k].label)}</option>`).join('')}</select>
      <label for="jl-o">Operation</label><select id="jl-o"><option value="x">R × S (Cartesian product)</option><option value="nj" selected>R ⋈ S (natural join)</option><option value="lo">R ⟕ S (left outer join)</option><option value="ro">R ⟖ S (right outer join)</option><option value="fo">R ⟗ S (full outer join)</option></select></div>
      <div data-out></div></div>`;
  }
  function joinMount(root) {
    const el = $('[data-joinlab]', root); if (!el) return; const out = $('[data-out]', el);
    function draw() {
      const { L, R } = JD[$('#jl-d', el).value], op = $('#jl-o', el).value;
      const common = L.cols.filter(c => R.cols.includes(c));
      const pc = L.cols.map(c => common.includes(c) ? L.name + '.' + c : c).concat(R.cols.map(c => common.includes(c) ? R.name + '.' + c : c));
      const prod = []; L.rows.forEach((a, i) => R.rows.forEach((b, j) => prod.push({ row: a.concat(b), i, j, ok: common.every(c => a[L.cols.indexOf(c)] === b[R.cols.indexOf(c)]) })));
      const keepL = new Set(prod.filter(p => p.ok).map(p => p.i)), keepR = new Set(prod.filter(p => p.ok).map(p => p.j));
      let h = `<div class="grid2"><div>${relHTML(L)}</div><div>${relHTML(R)}</div></div>`;
      h += `<p><b>Step 1: R × S</b> pairs every row of ${esc(L.name)} with every row of ${esc(R.name)}: degree ${L.cols.length} + ${R.cols.length} = <b>${pc.length}</b>, cardinality ${L.rows.length} × ${R.rows.length} = <b>${prod.length}</b>.${common.length ? ` Common attribute${common.length > 1 ? 's' : ''}: <b>${common.join(', ')}</b> (appear twice, prefixed by relation name).` : ' There is <b>no common attribute</b>.'}</p>`;
      if (op === 'x') { out.innerHTML = h + relHTML({ name: `${L.name} × ${R.name}`, cols: pc, rows: prod.map(p => p.row) }) + '<p class="refs">The product alone contains "nonsense" combinations; a σ on the common attribute (or a join) removes them (W2 p.20).</p>'; return; }
      h += `<p><b>Step 2: σ</b> keep rows where ${common.length ? common.map(c => `${L.name}.${c} = ${R.name}.${c}`).join(' AND ') : '(no condition: nothing to compare, so every row is kept)'}. Kept rows are green, discarded rows are struck through.</p>`;
      h += relHTML({ name: 'after σ', cols: pc, rows: prod.map(p => p.row) }, { rowCls: i => prod[i].ok ? 'new' : 'lo', cap: '<b>product rows, filtered</b>' });
      const outCols = L.cols.concat(R.cols.filter(c => !common.includes(c)));
      const res = prod.filter(p => p.ok).map(p => L.cols.map((c, k) => p.row[k]).concat(R.cols.filter(c => !common.includes(c)).map(c => p.row[L.cols.length + R.cols.indexOf(c)])));
      const nulls = []; const pad = n => Array(n).fill(null);
      if (op === 'lo' || op === 'fo') L.rows.forEach((a, i) => { if (!keepL.has(i)) nulls.push(a.concat(pad(outCols.length - L.cols.length))); });
      if (op === 'ro' || op === 'fo') R.rows.forEach((b, j) => { if (!keepR.has(j)) nulls.push(outCols.map(c => R.cols.includes(c) ? b[R.cols.indexOf(c)] : null)); });
      h += `<p><b>Step 3: π</b> keep one copy of each common attribute.${op !== 'nj' ? ` <b>Step 4:</b> add the <b>dangling tuples</b> (rows with no match) from the ${op === 'lo' ? 'left' : op === 'ro' ? 'right' : 'left and right'} side, padded with null.` : ''}</p>`;
      h += relHTML({ name: 'Result', cols: outCols, rows: res.concat(nulls) }, { rowCls: i => i >= res.length ? 'hi' : '', cap: `<b>${esc(L.name)} ${{ nj: '⋈', lo: '⟕', ro: '⟖', fo: '⟗' }[op]} ${esc(R.name)}</b>` });
      if (!common.length) h += '<div class="note">With no common attributes, the natural join is exactly the Cartesian product (W2 p.24).</div>';
      if ($('#jl-d', el).value === 'over') h += '<div class="trap">S and P share <b>city</b>, so S ⋈ P pairs suppliers with parts stored in the same city — probably not what the query meant. Natural join matches on <b>every</b> same-named attribute; use a theta join or rename to control it (W2 p.30-31).</div>';
      out.innerHTML = h;
    }
    el.addEventListener('change', draw); draw();
  }
  function divSteps() {
    const R = App.DATA.quiz.rels.R; const pairs = R.rows.map(r => [r[0], r[2]]); const Cs = ['c1', 'c2', 'c3'];
    const xs = [...new Set(pairs.map(p => p[0]))];
    const steps = [{ t: 'Project R onto (A, C)', h: `<p>The dividend must contain the divisor's attribute C plus the attributes we want back (A). π<sub>A,C</sub>(R) removes B (and any duplicates):</p>${App.raTable('π[A, C](R)', 'quiz', 'π A,C (R)')}` },
    { t: 'Identify the divisor', h: `<p>Cs = {c1, c2, c3}. The result schema is (A, C) − (C) = <b>(A)</b>.</p>${App.raTable('Cs', 'quiz', 'Cs')}` }];
    xs.forEach(x => { const have = [...new Set(pairs.filter(p => p[0] === x).map(p => p[1]))].sort(); const ok = Cs.every(c => have.includes(c)); steps.push({ t: `Test A = ${x}`, h: `<p>${x} is paired with {${have.join(', ')}}. Does that contain <b>every</b> value of Cs = {c1, c2, c3}? ${ok ? '<b class="okt">Yes</b>, so ⟨' + x + '⟩ is in the answer.' : `<b class="badt">No</b>: missing ${Cs.filter(c => !have.includes(c)).join(', ')}, so ${x} is out.`}</p>` }); });
    steps.push({ t: 'Result', h: `${App.raTable('π[A, C](R) ÷ Cs', 'quiz', 'π A,C (R) ÷ Cs')}<p>Only ⟨a1⟩ is related to <b>all</b> c-values. This is the pattern behind every "for all / every" query (Quiz 2 Q4).</p>` });
    return steps;
  }

  App.chapter({
    id: 'ra', title: 'Relational algebra', short: 'Relational algebra', week: 'Weeks 2-3',
    refs: 'Week2.pdf p.5-58 · Week3_PartI_leftOverRA.pdf · cartesianProduct.pdf · solutions_slides.pdf · Lab 1 · Worksheet 2 · Quiz 2 · Elmasri & Navathe 7e Ch. 8.1-8.4',
    intro: 'Relational algebra (RA) is the formal query language of the relational model: <b>operands are relations, operators produce relations</b>, so expressions nest like arithmetic. On the exam you will compute results, degrees and cardinalities, and match RA to SQL.',
    sections: [
      { id: 'sp', t: 'σ select and π project', h: () => `
        <div class="grid2"><div>${App.def('σ<sub>c</sub>(R) select', 'Chooses <b>rows</b> satisfying boolean condition c (comparisons with AND, OR, NOT over constants and attributes of R). Result has the <b>same schema</b>: degree(σ) = degree(R), cardinality(σ) ≤ cardinality(R).', 'W2 p.10')}</div>
        <div>${App.def('π<sub>L</sub>(R) project', 'Chooses <b>columns</b> L (in that order). Result degree = |L|. Because a relation is a set, <b>duplicate tuples are removed</b>, so cardinality(π) ≤ cardinality(R).', 'W2 p.12, p.15')}</div></div>
        ${App.raTable("π[aName](σ[nationality = 'British'](Artists))", 'movies', 'π aName (σ nationality=\'British\' (Artists))')}
        ${App.quick('Quiz 2 style: Rel1(A, C) has rows (3,3), (6,4), (2,3), (7,5). What are the degree and cardinality of π<sub>C</sub>(Rel1)?', ['Degree 2, cardinality 3', 'Degree 1, cardinality 4', 'Degree 1, cardinality 3', 'Degree 2, cardinality 4'], 2, 'One attribute, so degree 1. Values of C are 3, 4, 3, 5; projection removes the duplicate 3, leaving {3, 4, 5}: cardinality 3.')}
        ${App.trap('π removes duplicates in RA, but SQL SELECT does <b>not</b> unless you write DISTINCT. A Quiz 2 question hinges on exactly this.')}` },
      { id: 'joins', t: 'Cartesian product, natural join, outer joins', h: () => `
        ${App.def('R × S Cartesian product', 'Every tuple of R concatenated with every tuple of S. degree = deg(R) + deg(S); cardinality = |R| × |S|. Attributes in both appear twice, prefixed by relation name.', 'W2 p.17-18')}
        ${App.def('R ⋈ S natural join', 'Take R × S, select tuples that agree on <b>all attributes with the same name</b>, then keep one copy of each. No common attribute ⇒ same as ×; identical attribute sets ⇒ same as ∩.', 'W2 p.21-28')}
        ${App.def('R ⋈<sub>θ</sub> S theta join / equijoin', 'σ<sub>θ</sub>(R × S). When θ uses only "=", it is an equijoin; both join columns are kept.', 'W2 p.33')}
        ${App.def('Outer joins ⟕ ⟖ ⟗', 'A natural join drops <b>dangling tuples</b> (no match). Left / right / full outer join keep them from the left / right / both sides, padding missing attributes with null.', 'W2 p.34-40')}
        ${joinHTML()}
        ${App.quick('Quiz 2 Q1: with Rel1(A, C) and Rel2(B, C, D) as in the first example above, what are the degree and cardinality of Rel1 ⋈ Rel2?', ['Degree 5, cardinality 4', 'Degree 4, cardinality 3', 'Degree 5, cardinality 3', 'Degree 4, cardinality 4'], 1, 'Common attribute C is kept once: A, C, B, D = degree 4. Matches: C=3 twice (with (2,3,8)) and C=5 once (with (1,5,9)): cardinality 3. Try it in the animation.')}
        ${App.quick('Quiz 2 Q3: degree and cardinality of Rel1 ⟕ Rel2?', ['Degree 4, cardinality 4', 'Degree 5, cardinality 4', 'Degree 4, cardinality 3', 'Degree 5, cardinality 3'], 0, 'Same 3 matches plus the dangling Rel1 tuple (6, 4) padded with null B and D: 4 tuples, still degree 4.')}` },
      { id: 'worked', t: 'Worked example: characters in 1970s movies', h: () => App.stepperHTML({
        id: 'ra-1970s', title: 'Names of all characters in movies from the 1970s',
        problem: '<p>Movies(mID, title, director, year, length), Roles(mID, aID, character). Characters are in Roles but years are in Movies, so the two tables must be combined.</p>',
        refs: 'W2 p.13-20, cartesianProduct.pdf',
        steps: [
          { t: 'Combine the tables with ×', h: `<p><code>Roles × Movies</code> has degree 3 + 5 = <b>8</b> and cardinality 6 × 7 = <b>42</b>. Most rows pair a role with the wrong movie.</p>${App.why('Neither table alone has both character and year, and × is the most basic way to put attributes from two relations into one tuple.')}` },
          { t: 'Keep only matching movie IDs', h: `<p>σ<sub>Roles.mID = Movies.mID</sub> removes the nonsense pairs, leaving one row per role:</p>${App.raTable('σ[Roles.mID = Movies.mID](Roles × Movies)', 'movies', 'R1')}` },
          { t: 'Keep the 1970s', h: `${App.raTable("σ[year >= 1970 AND year < 1980](σ[Roles.mID = Movies.mID](Roles × Movies))", 'movies', 'R2')}<p>Shining (1980) is excluded: 1980 is not &lt; 1980.</p>` },
          { t: 'Project the answer', h: `${App.raTable("π[character](σ[year >= 1970 AND year < 1980](Roles ⋈ Movies))", 'movies', 'Answer')}${App.why('Steps 1-2 together are exactly the natural join Roles ⋈ Movies (they share only mID), which is why natural join was defined: the pattern "× then σ on equal names" is so common.')}` }
        ],
        solution: `<pre>π character ( σ year ≥ 1970 ∧ year &lt; 1980 ( Roles ⋈ Movies ) )</pre>${App.raTable("π[character](σ[year >= 1970 AND year < 1980](Roles ⋈ Movies))", 'movies', 'Answer')}`
      }) },
      { id: 'rename', t: 'Rename ρ, assignment, precedence, self-join', h: () => `
        ${App.def('ρ<sub>S</sub>(R) or ρ<sub>S(B1,…,Bn)</sub>(R)', 'Renames the relation (and optionally its attributes). Needed to combine a relation with <b>itself</b>, since otherwise every attribute name would clash.', 'W2 p.45-48')}
        ${App.def('Assignment R1 := expression', 'Stores an intermediate result under a temporary name so a long query can be written in readable steps.', 'W2 p.43')}
        <p><b>Precedence</b> (highest first): unary σ π ρ, then × ⋈, then ∩, then ∪ −. Use brackets whenever you are unsure (W2 p.42).</p>
        <p><b>Self-join</b>: pairs of artists with the same nationality.</p>
        ${App.raTable('π[a1.aName, a2.aName](σ[a1.nationality = a2.nationality AND a1.aID < a2.aID](ρ[a1](Artists) × ρ[a2](Artists)))', 'movies', 'pairs')}
        ${App.why('The condition a1.aID &lt; a2.aID removes pairing an artist with itself and keeps only one of (x, y) / (y, x). The same trick answers Lab 2 Q2 in SQL with <code>X.sno &lt; Y.sno</code>.')}` },
      { id: 'division', t: 'Division ÷ ("for all" queries)', h: () => `
        ${App.def('R(Z) ÷ S(X), X ⊆ Z', 'Result has attributes Y = Z − X and contains a tuple t iff t paired with <b>every</b> tuple of S appears in R. Use it for "suppliers who supply <b>all</b> blue parts", "actors in <b>every</b> movie".', 'Week3_PartI p.3-5 · W2 p.50-53')}
        ${App.stepperHTML({ id: 'ra-div', title: 'Quiz 2 Q4: compute π A,C (R) ÷ Cs', problem: App.raTable('R', 'quiz', 'R'), steps: divSteps(), refs: 'Quiz 2 Q4' })}
        <p>Division can be expressed with basic operators: T1 = π<sub>Y</sub>(R); T2 = π<sub>Y</sub>((T1 × S) − R) (the "missing" combinations); answer = T1 − T2. The SQL version is the double NOT EXISTS (see SQL chapter).</p>
        ${App.trap('Before dividing, project the dividend down to just (answer attributes + divisor attributes). Dividing SP(sno, pno, qty) by π<sub>pno</sub> without dropping qty gives wrong answers, because each (sno, qty) combination is tested separately.')}` },
      { id: 'sets', t: 'Set operators ∪ ∩ −', h: () => `
        <p>R ∪ S, R ∩ S, R − S require <b>union-compatible</b> operands: same degree and the same domains attribute-by-attribute (W2 p.54-56). The result takes R's attribute names and, being a set, has no duplicates.</p>
        <table class="t"><tr><th>Operator</th><th>degree</th><th>cardinality bounds</th></tr><tr><td>σ</td><td>= deg R</td><td>0 … |R|</td></tr><tr><td>π<sub>L</sub></td><td>|L|</td><td>1 … |R| (if R non-empty)</td></tr><tr><td>R × S</td><td>deg R + deg S</td><td>|R| · |S|</td></tr><tr><td>R ⋈ S</td><td>deg R + deg S − #common</td><td>0 … |R| · |S|</td></tr><tr><td>R ∪ S</td><td>= deg R</td><td>max(|R|,|S|) … |R| + |S|</td></tr><tr><td>R ∩ S</td><td>= deg R</td><td>0 … min(|R|,|S|)</td></tr><tr><td>R − S</td><td>= deg R</td><td>0 … |R|</td></tr><tr><td>R ÷ S</td><td>deg R − deg S</td><td>0 … |π<sub>Y</sub>(R)|</td></tr></table>
        ${App.raTable("π[sno](σ[pno = 'P2'](SP)) ∪ π[sno](σ[city = 'PARIS'](S))", 'sp', 'suppliers of P2 OR in Paris')}
        ${App.raTable("π[sname](S) − π[sname](σ[pno = 'P2'](SP) ⋈ S)", 'sp', 'Lab 1 Q2: suppliers NOT supplying P2')}
        ${App.trap('"NOT supplying P2" needs a set difference (all suppliers − suppliers of P2). σ<sub>pno ≠ \'P2\'</sub>(SP) is wrong: it returns every supplier with <i>some other</i> part, including those who also supply P2.')}` },
      { id: 'lab', t: 'RA lab: run any expression', h: () => `<p>Type relational algebra and see every intermediate relation, with degree and cardinality. Examples cover Week 2 slides, Lab 1, Quiz 2 and the division solutions.</p>${App.RAlab.html('ra-lab', 0)}` },
      { id: 'sum', t: 'Summary & exam traps', h: () => `
        <ul class="tight"><li>σ rows, π columns (removes duplicates), ρ rename, × all pairs, ⋈ match on same-named attributes, ⟕⟖⟗ keep dangling tuples, ÷ "for all", ∪ ∩ − need union compatibility.</li><li>Natural join over-matches when tables share extra attribute names (S ⋈ P on city).</li><li>RA → SQL: σ = WHERE, π = SELECT DISTINCT, × = FROM A, B, ⋈ = NATURAL JOIN / JOIN … ON, ∪ ∩ − = UNION / INTERSECT / EXCEPT, ÷ = double NOT EXISTS.</li></ul>
        ${App.trap('Cardinality of a natural join is <b>not</b> |R| × |S| unless there are no common attributes.')}
        ${App.trap('A left outer join never has fewer rows than its left operand.')}` }
    ]
  });
  const rc = App.chapters[App.chapters.length - 1];
  rc.sections.find(s => s.id === 'joins').mount = joinMount;
  rc.sections.find(s => s.id === 'lab').mount = sec => App.RAlab.mount(sec);
})();
