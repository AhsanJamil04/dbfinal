/* Chapters: ER model (Weeks 5-6) and Normalization (Weeks 7-8) */
(function () {
  const { esc, $, $$, relHTML } = App;
  const Q = App.quick, T = App.trap, W = App.why, D = App.def;

  /* ---------- shared: matching exercise ---------- */
  // left: [{t, req:[keys], ok:[extra accepted keys]}], right: [{k, t}]
  let mn = 0;
  App.matchHTML = function (title, left, right, note) {
    const id = 'mt' + (++mn);
    App._match = App._match || {}; App._match[id] = left;
    return `<div class="lab" data-match="${id}"><div class="lh"><span class="tag">Matching</span><b>${title}</b></div>${note ? `<p class="refs">${note}</p>` : ''}
      <div class="grid2"><div>${left.map((l, i) => `<div class="match" data-row="${i}"><div><b>${i + 1}.</b> ${l.t}</div><div class="chips">${right.map(r => `<button data-k="${r.k}">${r.k}</button>`).join('')}</div><div class="expl" hidden></div></div>`).join('')}</div>
      <div><table class="t">${right.map(r => `<tr><th>${r.k}</th><td>${r.t}</td></tr>`).join('')}</table></div></div>
      <div class="row"><button class="btn pri" data-mcheck>Check answers</button><button class="btn" data-mreset>Reset</button><span data-mscore class="refs"></span></div></div>`;
  };
  document.addEventListener('click', e => {
    const box = e.target.closest('[data-match]'); if (!box) return; const left = App._match[box.dataset.match];
    const chip = e.target.closest('.match .chips button');
    if (chip && !box.dataset.checked) { chip.classList.toggle('on'); return; }
    if (e.target.closest('[data-mreset]')) { box.dataset.checked = ''; $$('.match .chips button', box).forEach(b => b.classList.remove('on', 'right', 'wrong')); $$('.match .expl', box).forEach(x => x.hidden = true); $('[data-mscore]', box).textContent = ''; return; }
    if (e.target.closest('[data-mcheck]')) {
      box.dataset.checked = 1; let ok = 0;
      $$('.match', box).forEach((row, i) => {
        const L = left[i], pick = $$('.chips button.on', row).map(b => b.dataset.k), acc = L.req.concat(L.ok || []);
        const good = L.req.every(k => pick.includes(k)) && pick.every(k => acc.includes(k)); if (good) ok++;
        $$('.chips button', row).forEach(b => { const k = b.dataset.k; b.classList.toggle('right', L.req.includes(k) || (pick.includes(k) && acc.includes(k))); b.classList.toggle('wrong', pick.includes(k) && !acc.includes(k)); });
        const ex = $('.expl', row); ex.hidden = false; ex.innerHTML = `${good ? '<b class="okt">✓</b>' : '<b class="badt">✗</b>'} Answer: <b>${L.req.join(', ')}</b>${L.ok && L.ok.length ? ` (also acceptable: ${L.ok.join(', ')})` : ''}${L.why ? ' — ' + L.why : ''}`;
      });
      $('[data-mscore]', box).textContent = `${ok} / ${left.length} correct`;
    }
  });

  /* ================= ER ================= */
  App.chapter({
    id: 'er', title: 'Entity-Relationship modelling', short: 'ER model', week: 'Weeks 5-6',
    refs: 'Week6_ERModel.pdf · ERModel_continued_from_week6.pdf · Worksheets 6-7 · Assignment 1 Q1 · Quiz 5 · Exam Jam I · Elmasri & Navathe 7e Ch. 3 (ER), Ch. 9.1 (ER-to-relational mapping)',
    intro: 'The exam asks you to <b>draw</b> an ER model from requirements, <b>convert</b> it to a relational schema, and go <b>backwards</b> from tables to ER (the review lecture flagged that last one as not covered in a worksheet, so practise it here). The course uses <b>Chen\'s notation</b>. To go over it at bedtime, there is a <a href="#podcast" data-goto="podcast|pod-er">slow bonus podcast episode on the ER model</a>.',
    sections: [
      { id: 'notation', t: 'Chen notation and attribute types', h: () => `
        <div class="svgbox">${App.ER.legendSVG()}</div>
        ${D('Entity / entity type / entity set', 'An entity is a thing in the mini-world with independent existence (an employee, a department). An entity type groups entities with the same attributes (rectangle); the entity set is the collection of entities of that type at a moment.', 'Week6 p.10-14 · E&N 3.3')}
        <table class="t"><tr><th>Attribute kind</th><th>Meaning</th><th>Chen symbol</th></tr>
          <tr><td>simple vs <b>composite</b></td><td>composite = made of components: name(fname, lname)</td><td>oval with child ovals</td></tr>
          <tr><td>single-valued vs <b>multivalued</b></td><td>a set of values per entity: a department\'s {locations}, a student\'s hobbies</td><td>double oval</td></tr>
          <tr><td>stored vs <b>derived</b></td><td>derivable from other data: age from dob, number_of_employees by counting</td><td>dashed oval</td></tr>
          <tr><td><b>key</b></td><td>values unique for each entity of the type</td><td>underlined name</td></tr></table>
        ${Q('Quiz 5 Q1: a student has a name, a unique id and may have one or more hobbies (\'Swimming\', \'Reading\', …). What type of attribute is hobbies?', ['weak attribute', 'multi-valued attribute', 'composite attribute', 'unique attribute'], 1, 'Several values for one entity = multivalued (double oval). Composite means one value made of parts. "Weak" describes entity types, not attributes.')}
        ${T('Composite ≠ multivalued. An address split into street/city/zip is composite (one address, several parts). Several phone numbers is multivalued.')}` },
      { id: 'rels', t: 'Relationships: degree, cardinality ratio, participation', h: () => `
        ${D('Relationship type', 'An association among entity types (diamond). Its <b>degree</b> is the number of participating entity types: unary/<b>recursive</b> (EMPLOYEE supervises EMPLOYEE, with <b>role names</b> supervisor/supervisee), binary, ternary.', 'Week6 p.20-30')}
        ${D('Cardinality ratio', 'The maximum number of relationship instances an entity can take part in: <b>1:1</b>, <b>1:N</b>, <b>M:N</b>. Read "1 … N" as: one department has N employees; each employee works for one department.')}
        ${D('Participation constraint', '<b>Total</b> (double line): every entity must take part. Also called <b>existence dependency</b>. <b>Partial</b> (single line): some entities may not take part. Cardinality ratio + participation = the <b>structural constraints</b>.')}
        ${D('Relationship attribute', 'An attribute describing the association itself, like hours on WORKS_ON or start date on MANAGES. In 1:1 or 1:N it can be moved to a participant; in M:N it must stay on the relationship.')}
        ${App.matchHTML('Quiz 5 Q3: cardinality ratios', [{ t: 'User on X (Twitter) and Tweet', req: ['1:N'], why: 'a user posts many tweets; a tweet has one author' }, { t: 'Course and Prerequisite (course)', req: ['M:N'], why: 'a course has many prerequisites and is a prerequisite of many courses (recursive)' }, { t: 'User and Follower (user)', req: ['M:N'], why: 'follows many, followed by many (recursive)' }, { t: 'Department and Manager (employee)', req: ['1:1'], why: 'one manager per department, an employee manages at most one department' }], [{ k: '1:1', t: 'one-to-one' }, { k: '1:N', t: 'one-to-many' }, { k: 'M:N', t: 'many-to-many' }])}
        ${Q('Quiz 5 Q2: existence dependency is also known as…', ['partial participation', 'total participation', 'weak entity type', 'cardinality ratio'], 1, 'Total participation means an entity cannot exist without being related, i.e., existence-dependent. A weak entity is always existence-dependent, but existence dependency alone does not make an entity weak (see COURSE/SECTION).')}` },
      { id: 'weak', t: 'Weak entity types', h: () => `
        ${D('Weak entity type', 'Meets two conditions: (1) it is <b>existence dependent</b> on its owner and (2) its key is partially or totally <b>derived from the owner</b>. It has no key of its own, only a <b>partial key</b> (discriminator, dashed underline), and an <b>identifying relationship</b> (double diamond) in which it <b>always participates totally</b>.', 'Week6 p.37-39')}
        <div class="grid2"><div class="okbox"><b>Weak</b>: DEPENDENT of EMPLOYEE. Key = (employee SIN, dependent fname). Two employees can both have a dependent called "Alex".</div><div class="note"><b>Existence-dependent but not weak</b>: SECTION(<u>CLASS_CODE</u>, CRS_CODE NOT NULL → COURSE, …). A section needs a course, but its key CLASS_CODE (a surrogate) does not contain COURSE\'s key (ER continued p.91).</div></div>
        ${T('"Every entity with total participation is weak" is false. Weakness is about the <b>key</b>: the weak entity cannot be identified without its owner\'s key.')}` },
      { id: 'read', t: 'Reading an ER diagram (True / False / Maybe)', h: () => {
        const S = App.ER.PRESETS[3].S();
        return `<p>Worksheet 6 Q2: answer <b>Maybe</b> when a statement is not shown to be true but cannot be proven false from the diagram.</p><div class="svgbox">${App.ER.svg(S)}</div>
        ${Q('i. A staff member may or may not sell a property.', ['True', 'False', 'Maybe'], 0, 'STAFFMEMBER connects to Sells with a single line: partial participation.')}
        ${Q('ii. Address in PROPERTY is a composite attribute.', ['True', 'False', 'Maybe'], 1, 'ADDRESS is drawn as a double oval with no components: <b>multivalued</b>, not composite. A composite attribute would show its component ovals.')}
        ${Q('iii. Name in STAFFMEMBER is a composite attribute.', ['True', 'False', 'Maybe'], 1, 'A single oval with no components: simple.')}
        ${Q('iv. A property must be sold by at least 1 staff member.', ['True', 'False', 'Maybe'], 0, 'PROPERTY has a double line to Sells: total participation.')}
        ${Q('v. A property may be sold by multiple staff members.', ['True', 'False', 'Maybe'], 0, 'M:N: each property can be related to many staff members.')}
        ${Q('vi. A staff member must sell 1 or more properties.', ['True', 'False', 'Maybe'], 1, 'Partial participation on the STAFFMEMBER side, so a staff member may sell none.')}
        <h3>Same skill, University Staff model</h3><div class="svgbox">${App.ER.svg(App.ER.PRESETS[0].S())}</div>
        ${Q('Every department must have a manager.', ['True', 'False', 'Maybe'], 0, 'DEPARTMENT has a double line to MANAGES (total).')}
        ${Q('An activity can be run by two different departments.', ['True', 'False', 'Maybe'], 1, 'RUNS is 1:N with ACTIVITY on the N side: each activity is run by exactly one department.')}
        ${Q('An employee may volunteer for no activity at all.', ['True', 'False', 'Maybe'], 0, 'Single line from EMPLOYEE to VOLUNTEERS: partial participation.')}
        ${Q('Every employee is supervised by someone.', ['True', 'False', 'Maybe'], 1, 'The supervisee role has a single line (partial), so an employee may have no supervisor (the top of the hierarchy). The requirement "Each employee has a supervisor" could justify total participation; state your assumption on the exam.')}`; } },
      { id: 'design', t: 'Designing from requirements', h: () => App.stepperHTML({
        id: 'er-design', title: 'University database: from requirements to an ER model',
        problem: `<ol class="tight"><li>Each department has a unique name, a unique number, and a manager (an employee). For each manager, the start date as manager is stored. A department may have several locations.</li><li>A department runs a number of activities, each with a name, a unique activity number, and a single location.</li><li>Each employee's name, SIN, address, salary, gender and birth date is stored. An employee is assigned to one department but may volunteer for several activities; we track hours per week per activity. Each employee has a supervisor.</li><li>An employee may have 0 or more dependents: first name, gender, birth date, relationship.</li></ol><p class="refs">Week6_ERModel p.36 · approach from p.63: entities and relationships first, then multiplicities, attributes, keys.</p>`,
        refs: 'Week6 p.36-62',
        steps: [
          { t: 'Find entity types (nouns with their own data)', h: '<p>DEPARTMENT, ACTIVITY, EMPLOYEE, DEPENDENT. "Manager" and "supervisor" are not new entity types: they are <b>roles</b> an employee plays in a relationship.</p>' },
          { t: 'Find relationship types (verbs between them)', h: '<p>MANAGES (employee–department), WORKS_FOR (employee–department), RUNS (department–activity), VOLUNTEERS (employee–activity), SUPERVISION (employee–employee, recursive), DEPENDENTS_OF (employee–dependent).</p>' },
          { t: 'Cardinality ratios', h: '<ul class="tight"><li>MANAGES <b>1:1</b> (one manager per department).</li><li>WORKS_FOR <b>N:1</b> ("assigned to one department").</li><li>RUNS <b>1:N</b> (a department runs a number of activities).</li><li>VOLUNTEERS <b>M:N</b> (several activities per employee, many volunteers per activity).</li><li>SUPERVISION <b>1:N</b> (one supervisor, many supervisees).</li><li>DEPENDENTS_OF <b>1:N</b>.</li></ul>' },
          { t: 'Participation', h: '<p>Total: DEPARTMENT in MANAGES ("has a manager"), EMPLOYEE in WORKS_FOR ("is assigned"), ACTIVITY in RUNS, DEPENDENT in DEPENDENTS_OF (weak). Partial elsewhere ("may volunteer", "0 or more dependents").</p>' + W('Words like "each/must/is assigned" signal total participation; "may/0 or more/can" signal partial.') },
          { t: 'Attributes and their kinds', h: '<p>name is <b>composite</b> (fname, lname); department location is <b>multivalued</b> ("several locations"); <b>hours</b> belongs to VOLUNTEERS (it depends on the pair employee + activity); <b>start date</b> belongs to MANAGES.</p>' },
          { t: 'Keys and weak entities', h: '<p>Keys: dnumber and dname (both unique), anumber, SIN. DEPENDENT has only fname, unique only within one employee ⇒ <b>weak entity</b> with partial key fname and identifying relationship DEPENDENTS_OF.</p>' },
          { t: 'The diagram', h: `<div class="svgbox">${App.ER.svg(App.ER.PRESETS[0].S())}</div><p class="refs">Next section maps this diagram to tables, step by step.</p>` }
        ]
      }) },
      { id: 'map', t: 'ER → relational: the 7-step algorithm', h: () => `
        <table class="t"><tr><th>Step</th><th>ER construct</th><th>Relational result</th></tr>
          <tr><td>1</td><td>Strong entity</td><td>New relation; simple attributes (components of composites); key → PK</td></tr>
          <tr><td>2</td><td>Weak entity</td><td>New relation + owner\'s PK as FK; PK = owner key + partial key</td></tr>
          <tr><td>3</td><td>Binary 1:1</td><td>FK in one side, preferably the side with <b>total</b> participation (+ relationship attributes)</td></tr>
          <tr><td>4</td><td>Binary 1:N</td><td>FK on the <b>N side</b> (+ relationship attributes)</td></tr>
          <tr><td>5</td><td>Binary M:N</td><td>New relation: both PKs as FKs, together the PK, + relationship attributes</td></tr>
          <tr><td>6</td><td>Multivalued attribute</td><td>New relation: owner PK (FK) + attribute; both form the PK</td></tr>
          <tr><td>7</td><td>n-ary (n &gt; 2)</td><td>New relation with all participants\' PKs as FKs</td></tr></table>
        ${App.ERlab.html('er-lab', 0)}
        ${W('1:N puts the FK on the N side because each N-side row refers to exactly one 1-side row: a single column suffices. On the 1 side you would need a list (not atomic, so not 1NF). M:N has lists on both sides, hence a separate relation.')}
        ${T('Expected answer for the University example (slide p.62): DEPARTMENT(dnumber, dname, SIN, startDate), EMPLOYEE(SIN, …, dnumber, s_sin), ACTIVITY(anumber, aname, location, dnumber), DEPENDENT(SIN, fname, …), DEP_LOCATION(dnumber, location), VOLUNTEER(SIN, anumber, hours). Forgetting DEP_LOCATION (multivalued) or putting hours in EMPLOYEE are the usual mark losses.')}` },
      { id: 'reverse', t: 'Relational → ER (reverse engineering)', h: () => `
        <ul class="tight"><li>Key with no foreign key ⇒ <b>strong entity</b>.</li><li>Key = owner\'s key + extra attribute(s) ⇒ <b>weak entity</b> (extra = partial key).</li><li>Key made of two (or more) foreign keys ⇒ <b>M:N</b> (or n-ary) relationship; other columns are relationship attributes.</li><li>Table with only owner key + one value ⇒ <b>multivalued attribute</b>.</li><li>Non-key foreign key ⇒ <b>1:N</b> relationship with the FK table on the N side; NOT NULL ⇒ total participation; UNIQUE ⇒ 1:1; FK to its own table ⇒ recursive.</li></ul>
        ${App.RevLab.html('er-rev', 0)}
        ${W('Tables cannot express everything an ER diagram can, so state assumptions: e.g., whether every course must have a section (participation on the COURSE side) is not visible in the tables.')}` },
      { id: 'sum', t: 'Summary & exam traps', h: () => `
        <ul class="tight"><li>Rectangle = entity, double rectangle = weak; diamond = relationship, double diamond = identifying; oval attributes: underlined key, dashed-underlined partial key, double = multivalued, dashed = derived, children = composite.</li><li>Single line = partial, double line = total (existence dependency); 1, N, M labels give the cardinality ratio.</li><li>Mapping: 7 steps. FK on N side; M:N and multivalued become tables.</li></ul>
        ${T('Do not put a multivalued attribute as a column (violates 1NF), and do not add a separate table for a 1:N relationship.')}
        ${T('Put relationship attributes on the relationship (hours on VOLUNTEERS), not on an entity, unless the ratio lets you move it (1:N → N side).')}
        ${T('Always write down assumptions when the requirements are ambiguous (Assignment 1 asks for this explicitly).')}` }
    ]
  });
  const ec = App.chapters[App.chapters.length - 1];
  ec.sections.find(s => s.id === 'map').mount = sec => App.ERlab.mount(sec);
  ec.sections.find(s => s.id === 'reverse').mount = sec => App.RevLab.mount(sec);

  /* ================= Normalization ================= */
  const FIRST = { name: 'FIRST', cols: ['S#', 'STATUS', 'CITY', 'P#', 'QTY'], pk: ['S#', 'P#'], rows: [['S1', 20, 'London', 'P1', 300], ['S1', 20, 'London', 'P2', 200], ['S1', 20, 'London', 'P3', 400], ['S1', 20, 'London', 'P4', 200], ['S1', 20, 'London', 'P5', 100], ['S1', 20, 'London', 'P6', 100], ['S2', 10, 'Paris', 'P1', 300], ['S2', 10, 'Paris', 'P2', 400], ['S3', 50, 'Guelph', 'P2', 200], ['S4', 20, 'London', 'P2', 200], ['S4', 20, 'London', 'P4', 300], ['S4', 20, 'London', 'P5', 400]] };
  function anomHTML() {
    return `<div class="lab" data-anom><div class="lh"><span class="tag">Interactive</span><b>Update anomalies in FIRST(S#, STATUS, CITY, P#, QTY)</b></div>
      <div class="row"><button class="btn" data-a="ins">Insert S6 in Guelph (no parts yet)</button><button class="btn" data-a="upd">Move S1 to Guelph</button><button class="btn" data-a="del">Delete supplier S3</button><button class="btn" data-a="reset">Reset</button></div><div data-out></div></div>`;
  }
  function anomMount(root) {
    const el = $('[data-anom]', root); if (!el) return; const out = $('[data-out]', el);
    const show = (opts, msg) => { out.innerHTML = relHTML(FIRST, opts) + (msg || ''); };
    el.addEventListener('click', e => {
      const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a;
      if (a === 'reset') show({}, '<p class="refs">FDs: (S#, P#) → QTY, S# → CITY, S# → STATUS, CITY → STATUS. Key (S#, P#).</p>');
      if (a === 'ins') show({}, `<div class="badbox"><b>Insertion anomaly.</b> <code>INSERT INTO FIRST VALUES ('S6', NULL, 'Guelph', NULL, NULL)</code> is rejected: P# is part of the primary key and cannot be NULL. We cannot record that S6 lives in Guelph until S6 supplies a part (Week7 p.8).</div>`);
      if (a === 'upd') show({ rowCls: i => FIRST.rows[i][0] === 'S1' ? 'hi' : '' }, '<div class="badbox"><b>Modification anomaly.</b> S1\'s city is stored in <b>6 rows</b> (highlighted). All must change, and STATUS too (CITY → STATUS: Guelph has status 50). Miss one and the database contradicts itself.</div>');
      if (a === 'del') show({ rowCls: i => FIRST.rows[i][0] === 'S3' ? 'lo' : '' }, '<div class="badbox"><b>Deletion anomaly.</b> S3 has one shipment. Deleting it also deletes the only record that <b>Guelph has status 50</b>: unrelated information is lost.</div>');
    });
    $('[data-a=reset]', el).click();
  }
  function lossHTML() {
    return `<div class="lab" data-loss><div class="lh"><span class="tag">Interactive</span><b>Is the decomposition non-loss? Join it back and compare</b></div>
      <div class="row"><label>U(A, B, C) into <select data-d><option value="AB|AC">R1(A, B), R2(A, C)</option><option value="AB|BC">R1(A, B), R2(B, C)</option><option value="AC|BC">R1(A, C), R2(B, C)</option></select></label></div><div data-out></div></div>`;
  }
  function lossMount(root) {
    const el = $('[data-loss]', root); if (!el) return;
    const U = { name: 'U', cols: ['A', 'B', 'C'], rows: [[5, 10, 6], [7, 10, 4]] };
    function draw() {
      const [a, b] = $('[data-d]', el).value.split('|').map(s => s.split(''));
      const proj = cols => { const idx = cols.map(c => U.cols.indexOf(c)); const seen = new Set(); return U.rows.map(r => idx.map(i => r[i])).filter(r => { const k = JSON.stringify(r); if (seen.has(k)) return false; seen.add(k); return true; }); };
      const r1 = proj(a), r2 = proj(b), com = a.filter(c => b.includes(c));
      const join = []; r1.forEach(x => r2.forEach(y => { if (com.every(c => x[a.indexOf(c)] === y[b.indexOf(c)])) join.push(U.cols.map(c => a.includes(c) ? x[a.indexOf(c)] : y[b.indexOf(c)])); }));
      const inU = r => U.rows.some(u => JSON.stringify(u) === JSON.stringify(r)); const lossy = join.some(r => !inU(r));
      const key = com.length && [r1, r2].some((r, k) => { const cols = k ? b : a; const idx = com.map(c => cols.indexOf(c)); return new Set(r.map(x => JSON.stringify(idx.map(i => x[i])))).size === r.length; });
      $('[data-out]', el).innerHTML = `<div class="grid3">${relHTML(U)}${relHTML({ name: 'R1', cols: a, rows: r1 })}${relHTML({ name: 'R2', cols: b, rows: r2 })}</div>
        ${relHTML({ name: 'R1 ⋈ R2', cols: U.cols, rows: join }, { rowCls: i => inU(join[i]) ? '' : 'bad' })}
        <div class="${lossy ? 'badbox' : 'okbox'}">${lossy ? `<b>Lossy</b>: the join produced <b>${join.length - U.rows.length} spurious tuple(s)</b> (red). We can no longer tell which combination was real, so information is lost even though there are more rows.` : '<b>Non-loss</b> on this instance: the join returns exactly U.'} Common attribute(s): <b>${com.join(', ') || 'none'}</b>${com.length ? ` — ${key ? 'a key of one of the projections on this instance' : 'not unique in either projection'}` : ''}. Rissanen: the common attributes must be a candidate key of at least one relation (by the FDs, not just this instance).</div>`;
    }
    el.addEventListener('change', draw); draw();
  }

  const WS8L = [
    { t: 'Anomaly', req: ['e'] }, { t: 'Functional dependency', req: ['f', 'g', 'h'] }, { t: 'A → B', req: ['b', 'h'], ok: ['f'] }, { t: 'Prime attribute', req: ['c'] }, { t: 'Non-loss decomposition {R1, …, Rn} of R', req: ['m'], ok: ['n'] },
    { t: 'Full FD', req: ['j'] }, { t: 'Transitive', req: ['l'] }, { t: 'Relation in 2NF', req: ['k'] }, { t: 'Relation in 3NF', req: ['i'] }, { t: 'Relation in 1NF', req: ['d'] }];
  const WS8R = [['a', 'A is the dependent, B is the determinant'], ['b', 'A is the determinant, B is the dependant'], ['c', 'is one that is part of any primary key'], ['d', 'does not have any repeating groups such as composite or multi-valued attributes'], ['e', 'is an inconsistent, incompatible or contradictory state of the database'], ['f', 'is a many-to-one relationship between attribute set A and attribute set B'], ['g', 'if 2 tuples in a relational instance agree on their X-value, then they must agree on their Y-value'], ['h', 'each value of A has associated with it exactly one value of B'], ['i', 'does not have any transitive dependencies'], ['j', 'is a FD of an attribute S on attribute R such that S does not depend on any proper subset of R'], ['k', 'does not have any non-full dependencies'], ['l', 'if there exists a FD X → Y and Y → Z, then it implies that X → Z also exists'], ['m', 'natural join of R1, R2, … Rn produces exactly the relation R'], ['n', "Rissanen's rules"]].map(([k, t]) => ({ k, t }));

  App.chapter({
    id: 'norm', title: 'Normalization: FDs, 1NF → BCNF, MVDs and 4NF', short: 'Normalization', week: 'Weeks 7-8',
    refs: 'Week7_Normalization.pdf · Week8_Normalization_contd.pdf · NormalizationSolutions.pdf · Worksheets 7-8 · Assignment 1 Q2 · Quiz 6 · Exam Jam II · Elmasri & Navathe 7e Ch. 14 (14.1-14.6), 15.2-15.3',
    intro: 'Normalization decomposes a relation into smaller ones to remove redundancy and the update anomalies it causes. The exam syllabus lists: FDs, non-full and transitive FDs, keys, determinants, MVDs, 1NF/2NF/3NF/BCNF/4NF, converting to a higher NF and non-loss decomposition. On Quiz 6 the 2NF/3NF definitions were swapped, so drill them below.',
    sections: [
      { id: 'why', t: 'Why normalize: update anomalies', h: () => `
        <ul class="tight"><li>Reduce redundant data; increase integrity and stability; find missing tables, columns and constraints; useful when no ER model exists (Week7 p.6).</li></ul>
        ${anomHTML()}
        ${D('Insertion anomaly', 'An independent fact cannot be recorded unless unrelated information is inserted at the same time.', 'Week7 p.9')}${D('Modification anomaly', 'One fact is stored in several places, so an update must happen in all of them or the data becomes inconsistent.')}${D('Deletion anomaly', 'Deleting one fact unintentionally removes another.')}` },
      { id: '1nf', t: '1NF and repeating groups', h: () => `
        ${D('First normal form (1NF)', 'Every attribute value is <b>atomic</b>: no repeating groups, no composite or multivalued attributes.', 'Week7 p.11-15')}
        <p>Worksheet 8 Q2: Emp(name, address, phoneNumbers, beersLiked). Harry has 2 phones and 3 beers; Ansh has 2 phones and 1 beer. To reach 1NF every combination becomes a row:</p>
        ${relHTML({ name: 'Emp (1NF)', cols: ['name', 'address', 'phoneNumber', 'beerLiked'], pk: ['name', 'phoneNumber', 'beerLiked'], rows: [['Harry', '50 Stone Wall', '519 999 8888', 'Brahma'], ['Harry', '50 Stone Wall', '519 999 8888', 'Heineken'], ['Harry', '50 Stone Wall', '519 999 8888', 'Coors Light'], ['Harry', '50 Stone Wall', '647 999 2233', 'Brahma'], ['Harry', '50 Stone Wall', '647 999 2233', 'Heineken'], ['Harry', '50 Stone Wall', '647 999 2233', 'Coors Light'], ['Ansh', '3550 Mississauga Rd', '647 000 1111', 'Brahma'], ['Ansh', '3550 Mississauga Rd', '416 321 4133', 'Brahma']] })}
        ${Q('Worksheet 8 Q2b: SELECT COUNT(*) FROM Emp returns…', ['2', '5', '8', '9'], 2, 'Harry: 2 phones × 3 beers = 6 rows; Ansh: 2 × 1 = 2 rows. Total 8. Phones and beers are independent, so all combinations must be stored: that redundancy is a multivalued dependency (4NF section).')}` },
      { id: 'fd', t: 'Functional dependencies', h: () => `
        ${D('Functional dependency X → Y', 'Y is functionally dependent on X if whenever two tuples agree on X they also agree on Y (each X-value has exactly one Y-value). X is the <b>determinant</b>, Y the <b>dependent</b>.', 'Week7 p.17')}
        <ul class="tight"><li>X need not be a key; X and Y may be composite; X and Y can determine each other (Husband → Wife, Wife → Husband); the same Y value may repeat (Week7 p.19).</li><li><b>Trivial</b> FD: Y ⊆ X, e.g., (city, status) → status. Normalization cares about non-trivial FDs that hold for all time (p.20).</li><li>FDs come from the <b>meaning</b> of the data. An instance can only show that an FD does <b>not</b> hold.</li></ul>
        ${App.FDinst.html('fd-inst')}
        <h4>Quiz 6, Section I</h4><p>R(A, B, C, D) with FDs (A, B) → C and A → D; rows (a1,b1,c1,d1), (a1,b2,c2,?), (?,b1,c1,d3), (a4,b1,c4,d4).</p>
        ${Q('Q2: which value can fill the missing D in row 2 (a1, b2, c2, ?)?', ['Any value in dom(D)', 'd1', 'd2', 'd5'], 1, 'A → D and row 1 already pairs a1 with d1, so every a1 row must have D = d1.')}
        ${Q('Q3: which value can fill the missing A in row 3 (?, b1, c1, d3)?', ['a4', 'a1', 'Any value in dom(A)', 'Either a2 or a3'], 3, 'a1 must have D = d1 and a4 must have D = d4 (A → D), but this row has d3. a2 or a3 break nothing.')}
        ${Q('Q1: with primary key (A, B), the FD A → D is…', ['a transitive dependency on the PK', 'not a functional dependency', 'a partial (non-full) dependency on the PK', 'a full dependency on the PK'], 2, 'D depends on A, a proper subset of the key (A, B): partial / non-full dependency, which violates 2NF.')}` },
      { id: 'kinds', t: 'Full, partial and transitive dependencies; keys', h: () => `
        ${D('Full functional dependency', 'Y is fully functionally dependent on X if Y depends on X but <b>not on any proper subset</b> of X.', 'Week7 p.23')}
        ${D('Partial (non-full) dependency', 'Y depends on part of a composite key. Example in FIRST: (S#, P#) → CITY is not full because S# → CITY.', 'Week7 p.25')}
        ${D('Transitive dependency', 'Z is transitively dependent on X iff X → Y, Y → Z and X → Z (with Y not a key). Example: S# → CITY → STATUS.', 'Week7 p.24')}
        <div class="grid2"><div class="panel"><h4>Course definitions (use these on the exam)</h4><ul class="tight"><li><b>Non-prime-key attribute</b>: not part of the <b>primary key</b> (Week7 p.26).</li><li>2NF and 3NF are judged against the chosen <b>primary key</b>.</li><li>BCNF: every determinant is a candidate key.</li></ul></div>
        <div class="panel"><h4>Textbook general definitions (E&N 14.4)</h4><ul class="tight"><li><b>Prime attribute</b>: member of <b>any</b> candidate key.</li><li>2NF/3NF are stated using all candidate keys; 3NF allows X → A if X is a superkey or A is prime.</li></ul><p class="refs">They differ only when a relation has several candidate keys; the workbench below shows both.</p></div></div>
        <h4>Inference rules and closure (E&N 15.1)</h4><p>Armstrong\'s axioms: reflexivity (Y ⊆ X ⇒ X → Y), augmentation (X → Y ⇒ XZ → YZ), transitivity. Derived: union, decomposition, pseudo-transitivity. The <b>closure</b> X⁺ is every attribute X determines; X is a superkey iff X⁺ contains all attributes. The <i>Keys & closures</i> tab of the workbench computes it step by step.</p>` },
      { id: 'nf', t: '2NF, 3NF, BCNF', h: () => `
        <div class="grid3">
          <div class="panel"><h4>2NF</h4><p>In 1NF and every non-prime-key attribute is <b>fully</b> functionally dependent on the primary key: <b>no partial (non-full) dependencies</b>.</p><p class="refs">Only possible to violate with a composite PK.</p></div>
          <div class="panel"><h4>3NF</h4><p>In 2NF and <b>no transitive dependencies</b>: no non-prime attribute depends on another non-prime attribute.</p><p class="refs">"Every non-key attribute depends on the key, the whole key, and nothing but the key."</p></div>
          <div class="panel"><h4>BCNF</h4><p><b>Every determinant is a candidate key.</b> Stricter than 3NF: catches a non-key determinant of a <i>prime</i> attribute.</p><p class="refs">Week7 p.42-43, Week8 p.14-15</p></div></div>
        ${App.matchHTML('Quiz 6 Q6: which normal form does each description violate or define?', [
          { t: 'R(A, B, C) with PK (A, B): the dependency A → C violates…', req: ['2NF'], why: 'C depends on part of the composite key (partial).' },
          { t: 'R(A, B, C) with PK A: A → B and B → C violate…', req: ['3NF'], why: 'C depends on non-key B (transitive).' },
          { t: 'All values atomic; no repeating groups or multivalued attributes', req: ['1NF'] },
          { t: 'A non-prime attribute depends on another non-prime attribute', req: ['3NF'] },
          { t: 'A non-prime attribute depends on part of a composite primary key', req: ['2NF'] },
          { t: 'Some determinant is not a candidate key, though 3NF holds', req: ['BCNF'] }], ['1NF', '2NF', '3NF', 'BCNF'].map(k => ({ k, t: { '1NF': 'atomic values', '2NF': 'no partial dependencies', '3NF': 'no transitive dependencies', BCNF: 'every determinant a candidate key' }[k] })))}
        ${Q('Quiz 6 Q4: ENROLLMENT(StudentID, CourseID, StudentName, Grade), PK (StudentID, CourseID), StudentID → StudentName. Which decomposition brings it to 2NF?', ['No decomposition is needed', 'R1(StudentID, CourseID, StudentName), R2(StudentID, Grade)', 'R1(StudentID, CourseID), R2(StudentName, Grade)', 'R1(StudentID, StudentName), R2(StudentID, CourseID, Grade)'], 3, 'Move the partial dependency StudentID → StudentName into its own relation keyed by StudentID; keep Grade with the full key.')}
        ${Q('Quiz 6 Q5: EMPLOYEE(EmpID, EmpName, DeptID, DeptName), PK EmpID, DeptID → DeptName. Best description?', ['2NF but not 3NF: DeptName is transitively dependent on EmpID', 'Not in 1NF', 'Not in 2NF: DeptName is partially dependent on EmpID', 'In 3NF because EmpID determines everything'], 0, 'A single-attribute key cannot have partial dependencies, so it is in 2NF. EmpID → DeptID → DeptName is transitive, so not 3NF.')}
        ${App.matchHTML('Worksheet 8 Q1: match each term (several letters may apply)', WS8L, WS8R)}
        ${T('2NF = no <b>partial</b> dependencies (on part of the key). 3NF = no <b>transitive</b> dependencies (through a non-key). Memory hook: "2 = part, 3 = through".')}` },
      { id: 'worked', t: 'Worked example: FIRST → 2NF → 3NF', h: () => App.stepperHTML({
        id: 'norm-first', title: 'Normalize FIRST(S#, STATUS, CITY, P#, QTY)', refs: 'Week7 p.7-41 (C. J. Date example)',
        problem: '<p>PK (S#, P#). FDs: (S#, P#) → QTY, S# → CITY, S# → STATUS, CITY → STATUS.</p>',
        steps: [
          { t: 'Check 1NF', h: '<p>All values are atomic, so FIRST is in 1NF, but it still has all three anomalies.</p>' },
          { t: 'Find partial dependencies', h: '<p>CITY and STATUS depend on S# alone, a proper subset of the key ⇒ <b>not in 2NF</b>. QTY depends on the full key.</p>' },
          { t: 'Decompose to 2NF', h: `<p>Move the partial dependency out with its determinant as the key:</p>${relHTML({ name: 'SECOND', cols: ['S#', 'STATUS', 'CITY'], pk: ['S#'], rows: [['S1', 20, 'London'], ['S2', 10, 'Paris'], ['S3', 50, 'Guelph'], ['S4', 20, 'London']] })}${relHTML({ name: 'SP', cols: ['S#', 'P#', 'QTY'], pk: ['S#', 'P#'], rows: [] }, { nodim: true, cap: '<b>SP</b> (S#, P#, QTY), the 12 shipments' })}${W('The common attribute S# is the key of SECOND, so by Rissanen the split is non-loss, and all FDs are still inside one relation each.')}` },
          { t: 'Find transitive dependencies', h: '<p>In SECOND: S# → CITY and CITY → STATUS, CITY is not a key ⇒ STATUS is transitively dependent on S# ⇒ <b>not in 3NF</b>. Anomaly left: cannot record that Rome has status 50 until a supplier lives there.</p>' },
          { t: 'Decompose to 3NF', h: `${relHTML({ name: 'SC', cols: ['S#', 'CITY'], pk: ['S#'], rows: [['S1', 'London'], ['S2', 'Paris'], ['S3', 'Guelph'], ['S4', 'London']] })}${relHTML({ name: 'CS', cols: ['CITY', 'STATUS'], pk: ['CITY'], rows: [['London', 20], ['Paris', 10], ['Guelph', 50]] })}<p>plus SP(S#, P#, QTY). Every determinant is now a key of its own relation, so all three are also in <b>BCNF</b>.</p>` },
          { t: 'Why not split SECOND into (S#, STATUS) and (CITY, STATUS)?', h: '<p>That loses CITY → STATUS being enforceable from S#\'s city, and the common attribute STATUS is not a key of either relation: lossy (Rissanen fails). Always split on the determinant of the offending FD.</p>' }
        ]
      }) },
      { id: 'decomp', t: 'Non-loss decomposition and Rissanen\'s rules', h: () => `
        ${D('Non-loss (lossless-join) decomposition', 'R is replaced by projections R1, …, Rn whose <b>natural join gives back exactly R</b>. A lossy decomposition creates <b>spurious tuples</b>.', 'Week8 p.8-10')}
        ${lossHTML()}
        ${D('Rissanen\'s rules', 'Decomposing R into R1 and R2 is good if (1) the common attributes form a <b>candidate key of at least one</b> of the pair, and (2) <b>every FD of R can be derived</b> from those in R1 and R2 (dependency preservation).', 'Week8 p.11')}
        ${W('Rule 1 guarantees each tuple of the "key side" matches at most one tuple of the other, so the join cannot invent combinations. Rule 2 means every constraint can still be checked inside a single table, with no join.')}
        ${T('BCNF decomposition is always lossless but may <b>not preserve</b> every FD. TEACH(Student, Course, Instructor) with Instructor → Course: the BCNF split loses (Student, Course) → Instructor. Try preset "TEACH" in the workbench.')}` },
      { id: 'mvd', t: 'Multivalued dependencies and 4NF', h: () => `
        ${D('Multivalued dependency A →→ B | C', 'For each A there is a <b>set</b> of B values and a set of C values, and the two sets are <b>independent</b>. Arises when two independent 1:N relationships are forced into one 1NF relation.', 'Week8 p.16-20')}
        ${relHTML({ name: 'SCH', cols: ['Student', 'Course', 'Hobby'], pk: ['Student', 'Course', 'Hobby'], rows: [['Jin', 'DBMS', 'Tennis'], ['Jin', 'DBMS', 'Cooking'], ['Jin', 'OS', 'Tennis'], ['Jin', 'OS', 'Cooking'], ['Habib', 'C++', 'Reading'], ['Habib', 'C++', 'Surfing'], ['Habib', 'Networking', 'Reading'], ['Habib', 'Networking', 'Surfing'], ['Habib', 'CA', 'Reading'], ['Habib', 'CA', 'Surfing']] })}
        ${D('4NF', 'In BCNF and has <b>no MVDs, or all its MVDs are also FDs</b> (course definition). Decompose by splitting the MVD: SC(Student, Course), SH(Student, Hobby).', 'Week8 p.21-22')}
        ${W('SCH is all-key, so it is in BCNF, yet adding a hobby for Habib requires 3 new rows. The redundancy comes from the MVD, which BCNF (about FDs) cannot see. STUINFO(StudentNo, Height, ShoeSize) is in 4NF: its MVDs StudentNo →→ Height are also FDs.')}
        ${Q('Worksheet 8 Q2c/d: for Emp(name, address, phoneNumber, beerLiked) with key (name, phoneNumber, beerLiked), which set is the 4NF decomposition?', ['(name, address, phoneNumber, beerLiked)', '(name, address), (name, phoneNumber), (name, beerLiked)', '(name, phoneNumber, beerLiked), (address)', '(name, address, phoneNumber), (address, beerLiked)'], 1, 'name → address is a partial dependency (fix for 2NF: (name, address)); name →→ phoneNumber | beerLiked is an MVD (fix for 4NF: separate tables). Each split shares name, which is the key of (name, address) and determines the sets, so it is non-loss.')}` },
      { id: 'denorm', t: 'Denormalization', h: () => `
        ${D('Denormalization', 'Deliberately adding redundant data or grouping data (moving to a lower normal form) to speed up retrieval.', 'Week8 p.23-28')}
        <div class="grid2"><div class="okbox"><b>Normalized</b>: one fact in one place. Updates are fast and safe.</div><div class="note"><b>Denormalized</b>: fewer joins, faster reads, but update anomalies return and must be controlled (e.g., by triggers).</div></div>` },
      { id: 'lab', t: 'Normalization workbench', h: () => `<p>Enter any schema, FDs and MVDs (or pick a course example). It finds candidate keys, classifies every dependency, names the highest normal form under both the course and textbook definitions, draws the FD diagram and decomposes step by step with a non-loss check.</p>${App.NormLab.html('norm-lab', 4)}` },
      { id: 'sum', t: 'Summary & exam traps', h: () => `
        <ul class="tight"><li>1NF atomic → 2NF no partial → 3NF no transitive → BCNF every determinant a candidate key → 4NF no non-FD MVDs.</li><li>Decompose on the <b>determinant</b> of the violating dependency; check Rissanen (common attributes = key of one side; FDs preserved).</li><li>A relation with a single-attribute PK is automatically in 2NF.</li><li>A relation whose only key is all its attributes (all-key) is in BCNF but may violate 4NF.</li></ul>
        ${T('Being in BCNF implies 3NF; the reverse is not true.')}
        ${T('Lossy decompositions give <b>more</b> rows when joined, not fewer: the extra rows are the lost information.')}` }
    ]
  });
  const nc = App.chapters[App.chapters.length - 1];
  nc.sections.find(s => s.id === 'why').mount = anomMount;
  nc.sections.find(s => s.id === 'fd').mount = sec => App.FDinst.mount(sec);
  nc.sections.find(s => s.id === 'decomp').mount = lossMount;
  nc.sections.find(s => s.id === 'lab').mount = sec => App.NormLab.mount(sec);
})();
