/* Chapters: DDL & constraints, triggers & functions (Week 9 + Assignment 2), transactions (Weeks 10-11), security & recovery (Week 12) */
(function () {
  const { esc, $, $$, relHTML } = App;
  const Q = App.quick, T = App.trap, W = App.why, D = App.def;

  /* ---------- extra datasets ---------- */
  App.SQLDATA.clubs = { label: 'Quiz 8: CLUB and MEMBERSHIP', sql: `CREATE TABLE CLUB (clubID INTEGER PRIMARY KEY, clubName VARCHAR(30), presidentID INTEGER);
CREATE TABLE MEMBERSHIP (studentID INTEGER, clubID INTEGER, PRIMARY KEY (studentID, clubID), FOREIGN KEY (clubID) REFERENCES CLUB(clubID));
INSERT INTO CLUB VALUES (10, 'Computing Club', 101), (20, 'Photography Club', 103), (30, 'Board Game Club', 105);
INSERT INTO MEMBERSHIP VALUES (101, 10), (102, 10), (103, 20), (105, 30);` };
  App.SQLDATA.gryphon = { label: 'Lab 5: Gryphon Clubs (constraints)', sql: `CREATE TABLE Student (studentID INTEGER PRIMARY KEY, firstName VARCHAR(30) NOT NULL, lastName VARCHAR(30) NOT NULL, email VARCHAR(60) NOT NULL UNIQUE, program VARCHAR(10));
CREATE TABLE Club (clubID INTEGER PRIMARY KEY, clubName VARCHAR(40) NOT NULL UNIQUE, category VARCHAR(20) NOT NULL, presidentID INTEGER, FOREIGN KEY (presidentID, clubID) REFERENCES Membership (studentID, clubID));
CREATE TABLE Membership (studentID INTEGER REFERENCES Student, clubID INTEGER REFERENCES Club, joinDate DATE NOT NULL, role VARCHAR(10) CHECK (role IN ('Member', 'Executive', 'President')), PRIMARY KEY (studentID, clubID));
CREATE TABLE Event (eventID INTEGER PRIMARY KEY, clubID INTEGER REFERENCES Club, eventName VARCHAR(40) NOT NULL, eventDate DATE NOT NULL, location VARCHAR(40) NOT NULL, organizerID INTEGER REFERENCES Student);
CREATE TABLE Registration (studentID INTEGER REFERENCES Student, eventID INTEGER REFERENCES Event, registrationDate DATE NOT NULL, status VARCHAR(10) CHECK (status IN ('Registered', 'Attended', 'Cancelled')), PRIMARY KEY (studentID, eventID));
INSERT INTO Student VALUES (101, 'Maya', 'Singh', 'msingh@uoguelph.ca', 'CIS'), (102, 'Ethan', 'Chen', 'echen@uoguelph.ca', 'SENG'), (103, 'Sofia', 'Martin', 'smartin@uoguelph.ca', 'CIS'), (104, 'Noah', 'Patel', 'npatel@uoguelph.ca', 'MATH'), (105, 'Ava', 'Wilson', 'awilson@uoguelph.ca', 'CIS');
INSERT INTO Club VALUES (10, 'Computing Club', 'Academic', NULL), (20, 'Photography Club', 'Arts', NULL), (30, 'Board Game Club', 'Recreation', NULL);
INSERT INTO Membership VALUES (101, 10, '2026-09-05', 'President'), (102, 10, '2026-09-06', 'Member'), (103, 10, '2026-09-06', 'Executive'), (103, 20, '2026-09-10', 'President'), (104, 20, '2026-09-11', 'Member'), (105, 30, '2026-09-12', 'President');
UPDATE Club SET presidentID = 101 WHERE clubID = 10; UPDATE Club SET presidentID = 103 WHERE clubID = 20; UPDATE Club SET presidentID = 105 WHERE clubID = 30;
INSERT INTO Event VALUES (501, 10, 'Hack Night', '2026-10-15', 'Reynolds 1101', 103), (502, 20, 'Fall Photo Walk', '2026-10-20', 'Johnston Green', 103);
INSERT INTO Registration VALUES (101, 501, '2026-10-01', 'Registered'), (102, 501, '2026-10-01', 'Registered'), (104, 502, '2026-10-02', 'Registered');` };

  /* ================= DDL ================= */
  const DDLP = [
    { t: 'Quiz 8 Q2b: FK violation (club 40 does not exist)', ds: 'clubs', q: 'INSERT INTO MEMBERSHIP VALUES (104, 40);' },
    { t: 'Quiz 8 Q3e: duplicate primary key (105, 30)', ds: 'clubs', q: 'INSERT INTO MEMBERSHIP VALUES (105, 30);' },
    { t: 'Quiz 8 Q4b: NULL primary key', ds: 'clubs', q: "INSERT INTO CLUB VALUES (NULL, 'SOCIS', 222);" },
    { t: 'Quiz 8 Q4a: double quotes are identifiers in PostgreSQL', ds: 'clubs', q: 'INSERT INTO CLUB VALUES (111, "SOCIS", NULL);' },
    { t: 'Quiz 8 Q6-7: CREATE TABLE AS copies rows, not keys', ds: 'sp', q: 'CREATE TABLE S_for_quiz AS (SELECT sno, sname FROM S);\nSELECT * FROM S_for_quiz;\nINSERT INTO S_for_quiz VALUES (\'S1\', \'DUPLICATE\');  -- works: no PK was copied\nSELECT COUNT(*) FROM S_for_quiz;' },
    { t: 'CREATE TABLE AS … WHERE 1 = 2: structure only', ds: 'sp', q: 'CREATE TABLE S_after_delete AS (SELECT * FROM S WHERE 1 = 2);\nSELECT * FROM S_after_delete;' },
    { t: 'DROP TABLE with dependants: RESTRICT (default) fails', ds: 'concert', q: 'DROP TABLE students;' },
    { t: 'DROP TABLE … CASCADE drops the dependent FK constraints', ds: 'concert', q: 'DROP TABLE students CASCADE;\nSELECT * FROM rsvp;   -- rsvp and its rows are still there' },
    { t: 'DROP TABLE IF EXISTS', ds: 'sp', q: 'DROP TABLE IF EXISTS Department;' },
    { t: 'Lab 5: CHECK constraint on role', ds: 'gryphon', q: "INSERT INTO Membership VALUES (104, 10, '2026-09-20', 'Boss');" },
    { t: 'Lab 5: UNIQUE email', ds: 'gryphon', q: "INSERT INTO Student VALUES (106, 'Mia', 'Lee', 'msingh@uoguelph.ca', 'CIS');" },
    { t: 'Lab 5: president must be a member (composite FK)', ds: 'gryphon', q: 'UPDATE Club SET presidentID = 104 WHERE clubID = 10;' },
    { t: 'Lab 5 g-h: UPDATE location, DELETE registration', ds: 'gryphon', q: "UPDATE Event SET location = 'Reynolds 1103' WHERE eventName = 'Hack Night';\nDELETE FROM Registration WHERE studentID = 104 AND eventID = 502;\nSELECT * FROM Event;\nSELECT * FROM Registration;" },
    { t: 'TRUNCATE inside a transaction can be rolled back (PostgreSQL)', ds: 'sp', q: 'BEGIN;\nTRUNCATE TABLE SP;\nSELECT COUNT(*) FROM SP;\nROLLBACK;\nSELECT COUNT(*) FROM SP;' },
    { t: 'ALTER TABLE ADD column: new column is NULL everywhere', ds: 'sp', q: 'ALTER TABLE S ADD rating INTEGER;\nSELECT * FROM S;' }
  ];
  App.chapter({
    id: 'ddl', title: 'SQL DDL and integrity constraints', short: 'DDL & constraints', week: 'Week 9',
    refs: 'Week9_SQL_DDL_Updated.pdf p.4-33 · Lab 5 · Quiz 8 · Elmasri & Navathe 7e Ch. 6.1-6.2, 7.2',
    intro: 'The syllabus strikes DDL syntax from the exam but keeps it <b>conceptually</b>: what each command does, and how constraints declared in CREATE TABLE (and triggers) protect the data. Quiz 8 is the model for these questions.',
    sections: [
      { id: 'create', t: 'CREATE TABLE, data types, constraints', h: () => `
        <pre>CREATE TABLE Membership (
  studentID INTEGER REFERENCES Student,              -- foreign key (column level)
  clubID    INTEGER,
  joinDate  DATE NOT NULL,                           -- required value
  role      VARCHAR(10) CHECK (role IN ('Member','Executive','President')),
  PRIMARY KEY (studentID, clubID),                   -- composite PK (table level)
  FOREIGN KEY (clubID) REFERENCES Club (clubID)
);</pre>
        <table class="t"><tr><th>Constraint</th><th>Enforces</th></tr><tr><td>PRIMARY KEY</td><td>key constraint (unique) + entity integrity (not null)</td></tr><tr><td>FOREIGN KEY … REFERENCES</td><td>referential integrity (value exists in parent, or NULL)</td></tr><tr><td>NOT NULL</td><td>value required</td></tr><tr><td>UNIQUE</td><td>alternate key (NULLs allowed)</td></tr><tr><td>CHECK (cond)</td><td>row-level rule (domain restriction)</td></tr></table>
        <p>Types: INTEGER/INT, REAL, DECIMAL(i,j)/NUMERIC, CHAR(n) fixed, VARCHAR(n) varying, DATE (Week9 p.6-7). A <b>schema</b> groups related tables: <code>CREATE SCHEMA for3530; SET SEARCH_PATH TO for3530;</code> (p.5).</p>
        ${W('Constraints in the schema are checked by the DBMS on every INSERT/UPDATE/DELETE, for every application, so a buggy program cannot break them. Rules that PK/FK/CHECK cannot express (e.g., "a president must be a member") need a composite FK or a trigger (Week9 p.34-36).')}` },
      { id: 'copy', t: 'CREATE TABLE AS, ALTER, DROP, TRUNCATE', h: () => `
        <ul class="tight"><li><code>CREATE TABLE T2 AS (SELECT …)</code> copies the <b>structure and rows</b> of the query result, but <b>not the keys</b> or other constraints. Add <code>WHERE 1 = 2</code> to copy only the structure (p.13-14).</li><li><code>ALTER TABLE</code> adds/drops columns and constraints. A new column is NULL in every existing row, so it cannot be NOT NULL (p.19-20). Needed when two tables reference each other: create both, then add the second FK (p.21-22).</li><li><code>DROP TABLE</code> removes the table and its data. PostgreSQL default <b>RESTRICT</b> refuses if another table\'s FK depends on it; <b>CASCADE</b> also drops those dependent FK constraints; <b>IF EXISTS</b> avoids an error (p.15-18).</li><li><code>TRUNCATE TABLE</code> removes <b>all rows</b>, keeps the table, no WHERE (p.23).</li></ul>
        <table class="t"><tr><th></th><th>DELETE</th><th>TRUNCATE</th><th>DROP TABLE</th></tr><tr><td>Removes</td><td>selected / all rows</td><td>all rows</td><td>table + rows</td></tr><tr><td>Table remains?</td><td>yes</td><td>yes</td><td>no</td></tr><tr><td>WHERE?</td><td>yes</td><td>no</td><td>no</td></tr><tr><td>PostgreSQL rollback?</td><td>yes, in a transaction</td><td>yes, in a transaction</td><td>yes, before commit</td></tr></table>
        <p class="refs">Week9 p.29-30: in Oracle, TRUNCATE is DDL and cannot be rolled back. Do not assume all DBMSs behave alike.</p>
        ${App.SQLlab.html('ddl-lab', { ds: 'clubs', title: 'Constraint and DDL lab (Quiz 8 and Lab 5 tables)', presets: DDLP, q: DDLP[0].q, rows: 5 })}` },
      { id: 'quiz8', t: 'Quiz 8 practice', h: () => `<p class="refs">CLUB(clubID PK, clubName, presidentID) = {(10, Computing Club, 101), (20, Photography Club, 103), (30, Board Game Club, 105)}; MEMBERSHIP(studentID, clubID) PK both, clubID → CLUB = {(101,10), (102,10), (103,20), (105,30)}.</p>
        ${Q('Q2: which statement fails?', ['INSERT INTO MEMBERSHIP VALUES (101, 20);', 'INSERT INTO MEMBERSHIP VALUES (104, 40);', 'INSERT INTO MEMBERSHIP VALUES (103, 10);', 'INSERT INTO MEMBERSHIP VALUES (102, 30);'], 1, 'Club 40 does not exist: referential integrity. studentID has no FK in this schema, so 104 is fine.')}
        ${Q('Q3: which statement fails?', ['INSERT INTO MEMBERSHIP VALUES (105, 20);', 'INSERT INTO MEMBERSHIP VALUES (105, 10);', 'INSERT INTO MEMBERSHIP VALUES (105, 30);', 'None of them'], 2, '(105, 30) already exists: duplicate primary key.')}
        ${Q('Q4 (intended answer): which fails? <code>insert into club values (NULL, \'SOCIS\', 222);</code> vs <code>(111, NULL, 222)</code>', ['(NULL, \'SOCIS\', 222)', '(111, NULL, 222)', 'both', 'neither'], 0, 'A NULL primary key violates entity integrity; clubName has no NOT NULL. Careful: the quiz wrote "SOCIS" in double quotes. In real PostgreSQL that is a column name, so every choice containing "SOCIS" would fail with <i>column "SOCIS" does not exist</i>. Run the preset in the lab above to see it.')}
        ${Q('Q5: <code>DROP TABLE S;</code> fails because SP has a FK referencing S. Which command drops S?', ['DROP TABLE S CASCADE;', 'DROP TABLE S FORCE;', 'DROP TABLE S DELETE;', 'DROP TABLE S RESTRICT;'], 0, 'CASCADE drops S and the dependent FK constraint in SP (SP and its rows stay). RESTRICT is the default behaviour that just failed; FORCE and DELETE are not options.')}
        ${Q('Q6-7: after <code>CREATE TABLE S_for_quiz AS (SELECT sno, sname FROM S);</code> with 6 suppliers, which is true?', ['PK is sno; degree 2, cardinality 6', 'No primary key; degree 2, cardinality 6', 'No primary key; degree 4, cardinality 6', 'PK is (sno, sname); degree 2, cardinality 6'], 1, 'CREATE TABLE AS copies rows and column types but not constraints. 2 columns, 6 rows.')}` }
    ]
  });
  App.chapters[App.chapters.length - 1].sections.find(s => s.id === 'copy').mount = sec => App.SQLlab.mount(sec);

  /* ================= Triggers & functions ================= */
  const FUNCS = {
    log: { name: 'log_supplier()', body: "BEGIN\n  INSERT INTO log_transaction VALUES (NEW.sno, CURRENT_DATE);\n  RETURN NEW;\nEND;" },
    save: { name: 'save_old_values()', body: "BEGIN\n  RAISE NOTICE 'Saving old values %', OLD.sno;\n  INSERT INTO S_after_delete VALUES (OLD.sno, NULL, NULL, NULL);\n  RETURN OLD;\nEND;" },
    check: { name: 'check_status()', body: "BEGIN\n  IF NEW.status < 0 OR NEW.status > 100 THEN\n    RAISE EXCEPTION 'status % out of range', NEW.status;\n  END IF;\n  RETURN NEW;\nEND;" },
    upper: { name: 'upper_city()', body: "BEGIN\n  NEW.city := UPPER(NEW.city);\n  RETURN NEW;\nEND;" },
    skip: { name: 'block_change()', body: "BEGIN\n  RETURN NULL;   -- in a BEFORE ROW trigger: skip this row\nEND;" }
  };
  const STMTS = [
    { ev: 'INSERT', sql: "INSERT INTO S VALUES ('S7', 'PATEL', 20, 'guelph');", run: S => ({ rows: [{ old: null, new: ['S7', 'PATEL', 20, 'guelph'] }] }) },
    { ev: 'INSERT', sql: "INSERT INTO S VALUES ('S7','PATEL',20,'guelph'), ('S8','LEE',-5,'rome');", run: S => ({ rows: [{ old: null, new: ['S7', 'PATEL', 20, 'guelph'] }, { old: null, new: ['S8', 'LEE', -5, 'rome'] }] }) },
    { ev: 'UPDATE', sql: "UPDATE S SET status = status + 5 WHERE city = 'PARIS';", run: S => ({ rows: S.filter(r => r[3] === 'PARIS').map(r => ({ old: r, new: [r[0], r[1], r[2] + 5, r[3]] })) }) },
    { ev: 'UPDATE', sql: "UPDATE S SET status = 999 WHERE sno = 'S1';", run: S => ({ rows: S.filter(r => r[0] === 'S1').map(r => ({ old: r, new: [r[0], r[1], 999, r[3]] })) }) },
    { ev: 'UPDATE', sql: "UPDATE S SET status = 0 WHERE city = 'ROME';   -- matches no row", run: S => ({ rows: [] }) },
    { ev: 'DELETE', sql: "DELETE FROM S WHERE sno = 'S2';", run: S => ({ rows: S.filter(r => r[0] === 'S2').map(r => ({ old: r, new: null })) }) },
    { ev: 'DELETE', sql: "DELETE FROM S WHERE city = 'LONDON';", run: S => ({ rows: S.filter(r => r[3] === 'LONDON').map(r => ({ old: r, new: null })) }) }
  ];
  function trigHTML() {
    const opt = (a, sel) => a.map(([v, t]) => `<option value="${v}" ${v === sel ? 'selected' : ''}>${t}</option>`).join('');
    return `<div class="lab" data-trig><div class="lh"><span class="tag">Simulator</span><b>Trigger firing simulator on table S</b></div>
      <div class="row"><label>Timing <select data-k="time">${opt([['AFTER', 'AFTER'], ['BEFORE', 'BEFORE']], 'AFTER')}</select></label><label>Event <select data-k="ev">${opt([['INSERT', 'INSERT'], ['UPDATE', 'UPDATE'], ['DELETE', 'DELETE']], 'INSERT')}</select></label><label>Granularity <select data-k="gran">${opt([['ROW', 'FOR EACH ROW'], ['STATEMENT', 'FOR EACH STATEMENT']], 'ROW')}</select></label><label>Function <select data-k="fn">${opt(Object.keys(FUNCS).map(k => [k, FUNCS[k].name]), 'log')}</select></label></div>
      <div class="grid2"><pre data-code></pre><div><label for="tg-s"><b>Then run this statement</b></label><select id="tg-s" data-k="stmt" style="width:100%">${STMTS.map((s, i) => `<option value="${i}">${esc(s.sql)}</option>`).join('')}</select><div class="row" style="margin-top:8px"><button class="btn pri" data-go>Run statement ▶</button></div></div></div>
      <div data-out></div></div>`;
  }
  function trigMount(root) {
    const el = $('[data-trig]', root); if (!el) return;
    const g = k => $(`[data-k="${k}"]`, el).value;
    function code() {
      const f = FUNCS[g('fn')];
      $('[data-code]', el).textContent = `CREATE OR REPLACE FUNCTION ${f.name}\nRETURNS TRIGGER\nLANGUAGE plpgsql\nAS $$\n${f.body}\n$$;\n\nCREATE TRIGGER my_trigger\n${g('time')} ${g('ev')} ON S\nFOR EACH ${g('gran')}\nEXECUTE FUNCTION ${f.name};`;
    }
    function run() {
      code();
      const S0 = App.DATA.sp.rels.S.rows.map(r => r.slice()); const st = STMTS[+g('stmt')]; const fn = g('fn'), time = g('time'), gran = g('gran');
      const res = st.run(S0); const log = [], notes = [], fired = []; let error = null;
      const matches = st.ev === g('ev');
      const finalRows = []; // rows actually applied
      const apply = (r) => finalRows.push(r);
      const fire = (rowOld, rowNew, k) => {
        const N = rowNew ? rowNew.slice() : null, O = rowOld;
        const f = { k, old: O, new: N, ret: '', eff: '' };
        if (fn === 'log') { log.push(['log_transaction', N ? N[0] : null]); f.eff = `INSERT INTO log_transaction (${N ? `'${N[0]}'` : 'NULL'}, CURRENT_DATE)`; f.ret = 'NEW'; if (!N) f.eff += st.ev === 'DELETE' ? ' — NEW is NULL in a DELETE trigger, so the logged sno is NULL' : ' — NEW is NULL in a statement-level trigger'; }
        if (fn === 'save') { if (O) { notes.push(`NOTICE:  Saving old values ${O[0]}`); log.push(['S_after_delete', O[0]]); f.eff = `NOTICE + INSERT INTO S_after_delete ('${O[0]}', NULL, NULL, NULL)`; } else { f.eff = 'OLD is NULL here (INSERT or statement level): the logged sno would be NULL'; log.push(['S_after_delete', null]); } f.ret = 'OLD'; }
        if (fn === 'check') { if (N && (N[2] < 0 || N[2] > 100)) { error = `ERROR:  status ${N[2]} out of range`; f.eff = 'RAISE EXCEPTION ⇒ the whole statement is rolled back'; } else f.eff = N ? 'status OK' : 'NEW is NULL: nothing to check'; f.ret = 'NEW'; }
        if (fn === 'upper') { if (N) { N[3] = String(N[3]).toUpperCase(); f.eff = time === 'BEFORE' && gran === 'ROW' ? `NEW.city changed to ${N[3]} before the row is written` : 'NEW.city changed, but in an AFTER (or statement) trigger the row is already written: the change is ignored'; } else f.eff = 'NEW is NULL here'; f.ret = 'NEW'; }
        if (fn === 'skip') { f.ret = 'NULL'; f.eff = time === 'BEFORE' && gran === 'ROW' ? 'returns NULL ⇒ this row\'s operation is skipped' : 'return value ignored for AFTER / statement-level triggers'; }
        fired.push(f); return f;
      };
      if (!matches) { res.rows.forEach(r => apply(r)); }
      else if (gran === 'STATEMENT') { fire(null, null, 1); res.rows.forEach(r => apply(r)); }
      else res.rows.forEach((r, i) => {
        if (error) return;
        const f = fire(r.old, r.new, i + 1);
        if (error) return;
        if (time === 'BEFORE' && fn === 'skip') return;
        apply(time === 'BEFORE' && fn === 'upper' && f.new ? { old: r.old, new: f.new } : r);
      });
      let h = `<p><b>${esc(st.sql)}</b> affects <b>${res.rows.length}</b> row${res.rows.length === 1 ? '' : 's'}. ${matches ? `The trigger is ${time} ${g('ev')} FOR EACH ${gran}, so it fires <b>${gran === 'ROW' ? res.rows.length + ' time' + (res.rows.length === 1 ? '' : 's') + ' (once per affected row)' : 'once (per statement, even if 0 rows change)'}</b>.` : `The trigger listens for <b>${g('ev')}</b>, but this is an ${st.ev}: it <b>does not fire</b>.`}</p>`;
      if (fired.length) h += `<div class="scroll"><table class="t"><tr><th>firing</th><th>OLD</th><th>NEW</th><th>effect</th><th>returns</th></tr>${fired.map(f => `<tr><td>${f.k}</td><td>${f.old ? esc(f.old.join(', ')) : '<span class="null">NULL</span>'}</td><td>${f.new ? esc(f.new.join(', ')) : '<span class="null">NULL</span>'}</td><td>${esc(f.eff)}</td><td><code>${f.ret}</code></td></tr>`).join('')}</table></div>`;
      if (error) h += `<div class="badbox"><div class="err">${esc(error)}</div>The statement fails and <b>none</b> of its row changes are kept (statement atomicity), including rows processed before the error. Logged rows are rolled back too.</div>`;
      else {
        h += `<p>Rows actually ${st.ev === 'INSERT' ? 'inserted' : st.ev === 'UPDATE' ? 'updated' : 'deleted'}: <b>${finalRows.length}</b>${finalRows.length ? ': ' + finalRows.map(r => esc((r.new || r.old).join(', '))).join(' | ') : ''}</p>`;
        if (notes.length) h += `<pre>${notes.map(esc).join('\n')}</pre>`;
        if (log.length) h += `<p>Rows written by the trigger: ${log.map(([t, v]) => `<code>${t}(${v === null ? 'NULL' : esc(v)}, …)</code>`).join(' ')}</p>`;
      }
      $('[data-out]', el).innerHTML = h;
    }
    el.addEventListener('change', e => { if (e.target.dataset.k === 'ev') { const i = STMTS.findIndex(s => s.ev === g('ev')); $('#tg-s', el).value = i; } code(); });
    $('[data-go]', el).addEventListener('click', run); code(); run();
  }
  function bindHTML() {
    return `<div class="lab" data-bind><div class="lh"><span class="tag">Interactive</span><b>Parameters and binding variables: find_max_qty(sno)</b></div>
      <pre>CREATE OR REPLACE FUNCTION find_max_qty(p_sno VARCHAR)
RETURNS INTEGER
LANGUAGE plpgsql
AS $$
DECLARE
  v_max INTEGER;                       -- variable declaration
BEGIN
  SELECT MAX(qty) INTO v_max FROM SP WHERE sno = p_sno;   -- or $1
  RETURN v_max;
END;
$$;
SELECT find_max_qty('S5');</pre>
      <div class="row"><label>Argument <input data-arg value="S5" style="width:240px"></label><button class="btn pri" data-go>Call function</button></div><div data-out></div></div>`;
  }
  function bindMount(root) {
    const el = $('[data-bind]', root); if (!el) return; let db;
    function run() {
      const v = $('[data-arg]', el).value; const st = db.prepare('SELECT MAX(qty) FROM SP WHERE sno = ?'); st.bind([v]); st.step(); const r = st.get()[0]; st.free();
      $('[data-out]', el).innerHTML = `<p><code>find_max_qty('${esc(v)}')</code> returns <b>${r === null ? 'NULL' : r}</b>. The argument is passed <b>separately</b> from the SQL text (a bound parameter), so even a value like <code>S2' OR 1=1 --</code> is just a strange supplier number: it matches nothing.</p>`;
    }
    $('[data-go]', el).addEventListener('click', run);
    App.SQL.ready().then(() => { db = App.SQL.newDB('sp'); run(); }).catch(e => { $('[data-out]', el).innerHTML = `<p class="err">${esc(e.message)}</p>`; });
  }
  function cursorSteps() {
    const S = App.DATA.sp.rels.S.rows.filter(r => r[3] === 'LONDON' || r[3] === 'PARIS');
    const steps = [{ t: 'DECLARE the cursor', h: '<p><code>c_sup CURSOR FOR SELECT sno, status FROM S WHERE city IN (\'LONDON\', \'PARIS\');</code> only <b>defines</b> the query. Nothing runs yet.</p>' }, { t: 'OPEN', h: `<p>The query executes; its result (${S.length} rows) is ready and the cursor points <b>before</b> the first row.</p>` }];
    let total = 0;
    S.forEach((r, i) => { total += r[2]; steps.push({ t: `FETCH row ${i + 1}`, h: `<p><code>FETCH c_sup INTO v_sno, v_status;</code> ⇒ v_sno = <b>${r[0]}</b>, v_status = <b>${r[2]}</b>. FOUND is true, so the loop body runs: <code>v_total := v_total + v_status;</code> ⇒ v_total = <b>${total}</b>.</p>` }); });
    steps.push({ t: 'FETCH past the end', h: '<p>No row left: FOUND becomes false, so <code>EXIT WHEN NOT FOUND;</code> leaves the loop.</p>' });
    steps.push({ t: 'CLOSE and RETURN', h: `<p><code>CLOSE c_sup;</code> releases the result. The function returns v_total = <b>${total}</b>.</p>${W('A cursor processes a query result one row at a time, which plain SQL (set-at-a-time) cannot do, e.g., to apply logic per row or print a message per row.')}` });
    return steps;
  }
  App.chapter({
    id: 'trig', title: 'Triggers, functions and procedures (PL/pgSQL)', short: 'Triggers & functions', week: 'Week 9 + Assignment 2',
    refs: 'Week9_SQL_DDL_Updated.pdf p.34-47 · Worksheet 9 · Quiz 8 Section C · Assignment 2 · W12 review · Elmasri & Navathe 7e Ch. 7.2 (triggers), 10.4 (stored procedures)',
    intro: 'A trigger is an action the DBMS executes <b>automatically</b> when an event occurs on a table. In PostgreSQL every trigger runs a <b>trigger function</b>, so triggers and user-defined functions are learned together.',
    sections: [
      { id: 'what', t: 'Event, condition, action; timing and granularity', h: () => `
        ${D('Trigger', 'An action the DBMS executes automatically when a specified database event occurs. It is attached to a table (or view), not called by the user. Used for audit logs, maintaining related data, and business rules that CHECK / PK / FK cannot express.', 'Week9 p.35-36')}
        <div class="grid3"><div class="panel"><h4>Event</h4><p>INSERT, UPDATE, DELETE (also TRUNCATE in PostgreSQL)</p></div><div class="panel"><h4>Condition</h4><p>optional <code>WHEN (…)</code></p></div><div class="panel"><h4>Action</h4><p>EXECUTE FUNCTION a trigger function</p></div></div>
        <table class="t"><tr><th>Timing</th><th>Use</th></tr><tr><td>BEFORE</td><td>validate or change NEW before the row is written</td></tr><tr><td>AFTER</td><td>react after success: logging, auditing</td></tr><tr><td>INSTEAD OF</td><td>on views</td></tr></table>
        <table class="t"><tr><th>Granularity</th><th>Fires</th></tr><tr><td>FOR EACH ROW</td><td>once per affected row; NEW / OLD available</td></tr><tr><td>FOR EACH STATEMENT</td><td>once per statement, even if 0 rows are affected</td></tr></table>
        ${D('NEW and OLD', '<b>NEW</b> = the new row (INSERT, UPDATE). <b>OLD</b> = the existing row (UPDATE, DELETE). INSERT has no OLD; DELETE has no NEW.', 'Week9 p.44')}
        ${W('Prefer declarative constraints when they suffice: ON DELETE CASCADE for FK behaviour, CHECK for value rules, NOT NULL for required values. They are simpler, faster and visible in the schema (p.36).')}` },
      { id: 'two', t: 'Two steps in PostgreSQL', h: () => `
        <div class="grid2"><div><h4>1. Trigger function</h4><pre>CREATE OR REPLACE FUNCTION log_supplier()
RETURNS TRIGGER          -- no ordinary parameters
LANGUAGE plpgsql
AS $$
BEGIN
  INSERT INTO log_transaction
    VALUES (NEW.sno, CURRENT_DATE);
  RETURN NEW;
END;
$$;</pre></div><div><h4>2. The trigger</h4><pre>CREATE TRIGGER log_supplier_insert
AFTER INSERT ON S
FOR EACH ROW
EXECUTE FUNCTION log_supplier();

INSERT INTO S VALUES ('S7','PATEL',20,'GUELPH');
-- a log row is added automatically

DROP TRIGGER log_supplier_insert ON S;
-- the function is NOT dropped</pre></div></div>
        <p class="refs">Week9 p.39-47. Inspect a function in psql with <code>\\sf log_supplier</code>.</p>
        ${trigHTML()}
        ${T('A trigger cannot be created without first defining its trigger function (Worksheet 9 Q1, Quiz 8 Q1c: false).')}
        ${T('Statement-level triggers fire even when zero rows are affected; row-level triggers fire zero times then. Try the "matches no row" statement above.')}` },
      { id: 'ws9', t: 'Worksheet 9 and Quiz 8 practice', h: () => `
        ${Q('Quiz 8 Q1: which statements about triggers are true?', ['A trigger is executed automatically by the DBMS when its event occurs; it is not called by the user', 'A FOR EACH ROW trigger executes once for every row affected by the statement', 'In PostgreSQL a trigger can be created without first defining a trigger function', 'In a row-level INSERT trigger, NEW gives the values of the row being inserted'], [0, 1, 3], 'Only the third is false: PostgreSQL triggers must execute an existing trigger function.')}
        ${App.matchHTML('Worksheet 9 Q2: match Column A with Column B', [{ t: 'BEFORE INSERT', req: ['E', 'C'], why: 'it executes before the operation, and INSERT is the event' }, { t: 'NEW', req: ['D'] }, { t: 'OLD', req: ['A'] }, { t: 'FOR EACH ROW', req: ['B'] }, { t: 'DELETE', req: ['C'] }], [{ k: 'A', t: 'Refers to the row values before a change' }, { k: 'B', t: 'Executes once for every affected row' }, { k: 'C', t: 'Specifies an event that can cause a trigger to execute' }, { k: 'D', t: 'Refers to the new row values' }, { k: 'E', t: 'Executes before the specified operation' }, { k: 'F', t: 'Executes once for the entire SQL statement' }, { k: 'G', t: 'Removes the trigger from a table' }], 'A choice in Column B may be used more than once.')}
        ${App.stepperHTML({ id: 'ws9-q3', title: 'Worksheet 9 Q3: save deleted suppliers with a trigger', refs: 'Worksheet 9 Q3',
          problem: '<p>Keep a copy of every supplier deleted from S, and print a message.</p>',
          steps: [
            { t: 'Prerequisite table', h: '<pre>CREATE TABLE S_after_delete AS (SELECT * FROM S WHERE 1 = 2);</pre><p>Same columns as S, zero rows (1 = 2 is always false), no keys.</p>' },
            { t: 'Trigger function', h: "<pre>CREATE OR REPLACE FUNCTION save_old_values()\nRETURNS TRIGGER LANGUAGE plpgsql AS $$\nBEGIN\n  RAISE NOTICE 'Saving old values %', OLD.sno;\n  INSERT INTO S_after_delete VALUES (OLD.sno, NULL, NULL, NULL);\n  RETURN OLD;\nEND; $$;</pre>" + W('A DELETE has no NEW row, so the deleted values come from OLD.') },
            { t: 'Trigger', h: '<pre>CREATE TRIGGER allow_for_rollback_delete\nAFTER DELETE ON S\nFOR EACH ROW\nEXECUTE FUNCTION save_old_values();</pre>' },
            { t: 'Fire it', h: "<pre>DELETE FROM S WHERE sno = 'S2';</pre><p><b>Action 1:</b> the row S2 is deleted from S. <b>Action 2:</b> the trigger prints <i>NOTICE: Saving old values S2</i> and inserts (S2, NULL, NULL, NULL) into S_after_delete. (If SP still references S2 through a FK, the DELETE itself fails and the trigger\'s work is rolled back too.)</p>" }
          ] })}` },
      { id: 'func', t: 'User-defined functions, procedures and cursors (Assignment 2)', h: () => `
        <pre>CREATE OR REPLACE FUNCTION func_name(param_list)
RETURNS return_type          -- INTEGER, VARCHAR, TABLE(...), SETOF S, VOID, TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  -- variable declarations
BEGIN
  -- logic: SELECT … INTO var, IF … THEN … END IF, LOOP / FOR, RAISE NOTICE
  RETURN …;
END;
$$;</pre>
        <ul class="tight"><li>Parameters can be named (<code>p_sno</code>) or referred to positionally as <b>$1, $2</b> (binding variables).</li><li>A <b>function</b> returns a value and is used in SQL: <code>SELECT f(…)</code>. A <b>procedure</b> (<code>CREATE PROCEDURE</code>, run with <code>CALL</code>) returns nothing and may COMMIT inside.</li><li><code>RAISE NOTICE 'text %', var;</code> prints a message; <code>RAISE EXCEPTION</code> aborts.</li><li>The DECLARE / BEGIN / END block is the unit of PL/pgSQL code.</li></ul>
        ${bindHTML()}
        ${App.stepperHTML({ id: 'cursor-loop', title: 'A cursor loop, row by row: total status of London and Paris suppliers', refs: 'Assignment 2 concepts · W12 review', problem: "<pre>DECLARE\n  c_sup CURSOR FOR SELECT sno, status FROM S\n        WHERE city IN ('LONDON', 'PARIS');\n  v_sno VARCHAR; v_status INTEGER; v_total INTEGER := 0;\nBEGIN\n  OPEN c_sup;\n  LOOP\n    FETCH c_sup INTO v_sno, v_status;\n    EXIT WHEN NOT FOUND;\n    v_total := v_total + v_status;\n  END LOOP;\n  CLOSE c_sup;\n  RETURN v_total;\nEND;</pre>", steps: cursorSteps() })}` },
      { id: 'sum', t: 'Summary & exam traps', h: () => `
        <ul class="tight"><li>Trigger = event + (condition) + action; BEFORE/AFTER/INSTEAD OF; FOR EACH ROW/STATEMENT; NEW/OLD.</li><li>PostgreSQL: trigger function (RETURNS TRIGGER, no parameters) first, then CREATE TRIGGER … EXECUTE FUNCTION.</li><li>DROP TRIGGER t ON table does not drop the function.</li><li>Functions: DECLARE / BEGIN / END, parameters ($1), RETURN; cursors: DECLARE, OPEN, FETCH, EXIT WHEN NOT FOUND, CLOSE.</li></ul>
        ${T('Changing NEW in an AFTER trigger has no effect; the row has already been written. Use BEFORE.')}
        ${T('An exception raised in a trigger aborts the whole triggering statement.')}` }
    ]
  });
  const tc = App.chapters[App.chapters.length - 1];
  tc.sections.find(s => s.id === 'two').mount = trigMount;
  tc.sections.find(s => s.id === 'func').mount = bindMount;

  /* ================= Transactions ================= */
  App.chapter({
    id: 'txn', title: 'Transactions, concurrency and two-phase locking', short: 'Transactions', week: 'Weeks 10-11',
    refs: 'W10_TransactionM.pdf · W11_TransactionM_Continued.pdf · Worksheets 10-11 · Quizzes 9-10 · Elmasri & Navathe 7e Ch. 20 (20.1-20.5), 21.1',
    intro: 'The review lecture called transactions <b>very important</b>. Expect to: explain ACID, name the concurrency problem in a schedule, compute final values, decide (conflict) serializability with a precedence graph, list equivalent serial schedules, and trace two-phase locking (who waits, which value is read). For the car or a walk, there is a <a href="#podcast" data-goto="podcast|pod-txn">half-hour podcast episode on transactions</a>.',
    sections: [
      { id: 'basics', t: 'What is a transaction? COMMIT and ROLLBACK', h: () => `
        ${D('Transaction', 'A logical unit of work: a sequence of one or more database operations (read(X), write(X)) that must be executed entirely or not at all. Changes are not permanent until COMMIT.', 'W10 p.7-18')}
        <ul class="tight"><li><b>COMMIT</b> makes the transaction\'s changes permanent; <b>ROLLBACK</b> undoes them (using undo information).</li><li><b>read(X)</b> copies data item X from the database (via the buffer) into a program variable; <b>write(X)</b> copies the variable back to the buffer. The page reaches disk <b>later</b> (W12 p.6).</li><li>Why transactions: multi-user access (concurrency) and failures (recovery).</li></ul>
        ${Q('Quiz 9 Q6: a transaction has executed Write(X) but not COMMIT. Which is true?', ['The new value is already permanently stored on disk', 'After Write(X) the transaction can no longer be rolled back', 'PostgreSQL never needs an explicit COMMIT', 'X has been updated, but the change is not committed and can still be rolled back'], 3, 'Write(X) changes the buffer copy. Until COMMIT the change can be undone with ROLLBACK (in psql, autocommit applies only outside BEGIN … COMMIT).')}
        ${Q('Quiz 9 Q5: T sets X from 3 to 4 and COMMITs; the system crashes immediately afterwards. What must hold after recovery?', ['The transaction must automatically execute again', 'The DBA must manually update X from 3 to 4', 'The DBMS must preserve the committed value X = 4', 'X returns to 3 because the crash came right after COMMIT'], 2, 'Durability: once committed, the change must survive failures. Recovery REDOes committed work from the log if the page had not reached disk.')}` },
      { id: 'acid', t: 'ACID properties', h: () => `
        <table class="t"><tr><th>Property</th><th>Meaning</th><th>Who ensures it</th></tr>
        <tr><td><b>A</b>tomicity</td><td>all or nothing: a failed or rolled-back transaction leaves no partial effect</td><td>recovery manager (UNDO)</td></tr>
        <tr><td><b>C</b>onsistency</td><td>a correct transaction takes the database from one consistent state to another (e.g., A + B stays 3000)</td><td>programmer + integrity constraints</td></tr>
        <tr><td><b>I</b>solation</td><td>concurrent transactions do not interfere; the result is as if they ran one at a time</td><td>concurrency control (locking, 2PL)</td></tr>
        <tr><td><b>D</b>urability</td><td>committed changes survive any later failure</td><td>recovery manager (REDO, log)</td></tr></table>
        ${App.matchHTML('Which ACID property is at stake?', [{ t: 'The power fails after money left account A but before it reached B; on restart A is restored.', req: ['A'] }, { t: 'A committed grade change is still there after the server crashes.', req: ['D'] }, { t: 'Two cashiers update the same balance at once and one update is lost.', req: ['I'] }, { t: 'A transfer program subtracts 50 from A but adds 60 to B, so A + B changes.', req: ['C'] }, { t: 'T1 reads a value written by T2, and T2 later rolls back.', req: ['I'] }], [{ k: 'A', t: 'Atomicity' }, { k: 'C', t: 'Consistency' }, { k: 'I', t: 'Isolation' }, { k: 'D', t: 'Durability' }])}` },
      { id: 'problems', t: 'Concurrency problems', h: () => `
        <div class="grid2">
          <div class="panel"><h4>Lost update (write–write)</h4><p>Two transactions read the same X, both update it; the second write overwrites the first.</p></div>
          <div class="panel"><h4>Dirty read (write–read)</h4><p>T1 reads a value written by T2 before T2 commits; T2 then rolls back, so T1 used a value that never officially existed.</p></div>
          <div class="panel"><h4>Unrepeatable read (read–write)</h4><p>T1 reads X twice and gets different values because T2 changed X in between.</p></div>
          <div class="panel"><h4>Phantom read</h4><p>T1 re-runs a query and sees new rows inserted (or rows deleted) by T2 in between.</p></div></div>
        <p class="refs">W10 p.32-41. Step through each schedule: the lab tracks every variable and compares the final values with every serial order.</p>
        ${App.TXlab.html('tx-prob', 12)}
        ${Q('Quiz 9 Q8-9 style: X = 100. T2 reads X, T1 reads X, T2 sets X = X + 120 and writes, T1 sets X = X − 50 and writes. Final X?', ['170', '220', '50', '100'], 2, 'T1 computed from the stale 100: 100 − 50 = 50 overwrites T2\'s 220. A serial execution gives 170. This is a <b>lost update</b>. Pick "W11 slide 48" in the lab to watch it.')}` },
      { id: 'serial', t: 'Schedules and serializability', h: () => `
        ${D('Schedule', 'An ordering of the operations of several transactions, keeping each transaction\'s own order. <b>Serial</b>: one transaction completely after another (always correct, no concurrency). <b>Non-serial</b>: interleaved.', 'W11 p.11-15')}
        ${D('Serializable schedule', 'A schedule equivalent to <b>some</b> serial schedule. Conflict serializable: same order of every pair of conflicting operations as a serial schedule.', 'W11 p.16-17')}
        ${D('Conflicting operations', 'Two operations conflict if they (1) belong to <b>different transactions</b>, (2) access the <b>same item</b>, and (3) <b>at least one is a write</b>: r-w, w-r, w-w.', 'W11 p.18-20')}
        <h4>Test: precedence graph</h4><ol class="tight"><li>One node per transaction.</li><li>For each conflicting pair where Ti\'s operation comes first, draw Ti → Tj.</li><li><b>Cycle ⇒ not conflict serializable.</b> No cycle ⇒ serializable; every topological order is an equivalent serial schedule.</li></ol>
        ${App.TXlab.html('tx-ser', 3)}
        ${Q('Which pair conflicts?', ['r1(X), r2(X)', 'r1(X), w2(X)', 'w1(X), w1(X)', 'w1(X), r2(Y)'], 1, 'Different transactions, same item, one write. Two reads never conflict; operations of the same transaction never conflict; different items never conflict.')}
        ${Q('Quiz 10 Q3: r1(X) w1(X) r2(X) w2(X) r3(Y) w3(Y) r2(Y) w2(Y). Which serial schedules are equivalent? (Select all.)', ['T1, T2, T3', 'T1, T3, T2', 'T3, T1, T2', 'T2, T1, T3', 'T3, T2, T1'], [1, 2], 'Edges: T1 → T2 (on X) and T3 → T2 (on Y). T2 must come after both T1 and T3, which can be in either order: T1 T3 T2 or T3 T1 T2. Load the Quiz 10 Q3 preset to see the graph.')}` },
      { id: 'locks', t: 'Locking and two-phase locking (2PL)', h: () => `
        <div class="grid2"><div>${D('Binary lock', 'Locked/unlocked: one transaction at a time, even for reading.', 'W11 p.34')}${D('Shared (S) / read lock', 'Several transactions may hold it at once: reads only.')}${D('Exclusive (X) / write lock', 'One transaction alone: needed to write.')}</div>
        <div><table class="t"><tr><th>held \\ requested</th><th>S</th><th>X</th></tr><tr><th>S</th><td class="okt">yes</td><td class="badt">wait</td></tr><tr><th>X</th><td class="badt">wait</td><td class="badt">wait</td></tr></table><p class="refs">Compatibility matrix (W11 p.40)</p></div></div>
        ${D('Two-phase locking (2PL)', 'A transaction follows 2PL if <b>all locking operations precede the first unlock</b>: a <b>growing</b> phase (acquire, maybe upgrade) then a <b>shrinking</b> phase (release, maybe downgrade). If every transaction follows 2PL, every schedule is <b>conflict serializable</b>.', 'W11 p.41-46')}
        ${D('Strict 2PL', 'Holds all exclusive (write) locks until commit/abort. Prevents dirty reads and cascading rollback. Most DBMSs use it.')}
        ${D('Deadlock', 'Each transaction waits for a lock the other holds (a cycle in the wait-for graph). 2PL does not prevent it; the DBMS detects it and aborts a victim (W11 p.52).')}
        ${App.LockLab.html('tx-lock', 0)}
        <h4>Quiz 10 Section A (X = 100)</h4><p class="refs">T1: write_lock(X), read(X), X = X + 20, write(X), commit, unlock(X). T2: write_lock(X) requested right after T1\'s read, then read(X), X = X − 10, write(X), commit, unlock(X).</p>
        ${Q('When T2 requests write_lock(X), what happens?', ['Granted immediately', 'T2 waits', 'T1 is aborted', 'Deadlock'], 1, 'T1 holds an exclusive lock on X, which is incompatible with any other lock.')}
        ${Q('What value does T1 write?', ['100', '110', '120', '130'], 2, '100 + 20.')}
        ${Q('After T1 unlocks X, T2\'s request is…', ['granted', 'still waiting', 'rejected', 'converted to a shared lock'], 0, 'No one else holds X.')}
        ${Q('Which value of X does T2 read, and what is the final X?', ['100 and 90', '120 and 110', '120 and 130', '100 and 110'], 1, 'T2 reads the committed 120 and writes 110: the same as serial T1 then T2. Locking prevented the lost update.')}
        ${Q('Figure 21.3(c): T1 unlocks Y before it locks X. Does T1 follow 2PL?', ['Yes', 'No'], 1, 'An unlock followed by a later lock request violates the rule "all locks before the first unlock". The resulting schedule (X=50, Y=50) is not serializable. Load "Figure 21.3(c)" in the lock lab.')}` },
      { id: 'sum', t: 'Summary & exam traps', h: () => `
        <ul class="tight"><li>ACID: A = all-or-nothing (undo), C = correct state change, I = no interference (2PL), D = survives failures (redo).</li><li>Problems: lost update (w-w), dirty read (w-r with rollback), unrepeatable read (r-w), phantom.</li><li>Conflict = different txns + same item + ≥ 1 write. Precedence graph cycle ⇒ not serializable.</li><li>2PL ⇒ serializable, but deadlock is possible. Strict 2PL also avoids dirty reads.</li></ul>
        ${T('A serializable schedule is not necessarily serial; it is <i>equivalent</i> to a serial one.')}
        ${T('Draw the edge from the transaction whose operation comes <b>first</b>. Reads of the same item by two transactions produce no edge.')}
        ${T('Write(X) does not mean the value is on disk or committed.')}` }
    ]
  });
  const xc = App.chapters[App.chapters.length - 1];
  xc.sections.find(s => s.id === 'problems').mount = sec => App.TXlab.mount(sec);
  xc.sections.find(s => s.id === 'serial').mount = sec => App.TXlab.mount(sec);
  xc.sections.find(s => s.id === 'locks').mount = sec => App.LockLab.mount(sec);

  /* ================= Security & recovery ================= */
  function injHTML() {
    return `<div class="lab" data-inj><div class="lh"><span class="tag">Interactive</span><b>SQL injection: concatenation vs a bound parameter</b></div>
      <div class="row"><label>User input for sno <input data-v value="S2" style="width:260px"></label><button class="btn sm" data-ex>Try: S2' OR 1=1 --</button><button class="btn pri" data-go>Run both</button></div><div data-out></div></div>`;
  }
  function injMount(root) {
    const el = $('[data-inj]', root); if (!el) return; let db;
    function run() {
      const v = $('[data-v]', el).value; const unsafe = `SELECT sname FROM S WHERE sno = '${v}'`;
      let a; try { const r = db.exec(unsafe)[0]; a = relHTML({ cols: ['sname'], rows: r ? r.values : [] }, { cap: '' }); } catch (e) { a = `<p class="err">${esc(e.message)}</p>`; }
      const st = db.prepare('SELECT sname FROM S WHERE sno = ?'); st.bind([v]); const rows = []; while (st.step()) rows.push(st.get()); st.free();
      $('[data-out]', el).innerHTML = `<div class="grid2"><div class="badbox"><b>Unsafe</b>: <code>"SELECT sname FROM S WHERE sno = '" + input + "'"</code><pre>${esc(unsafe)}</pre>${a}</div><div class="okbox"><b>Safe</b>: prepared statement <code>WHERE sno = $1</code>, value bound separately<pre>SELECT sname FROM S WHERE sno = $1   -- $1 = ${esc(JSON.stringify(v))}</pre>${relHTML({ cols: ['sname'], rows }, { cap: '' })}</div></div>${/or\s+1\s*=\s*1/i.test(v) ? '<p>The quote in the input closed the string, so <b>OR 1=1</b> became part of the SQL: always true, every supplier is returned, and <b>--</b> commented out the rest. The bound version treats the whole input as one (odd) supplier number.</p>' : ''}`;
    }
    $('[data-ex]', el).addEventListener('click', () => { $('[data-v]', el).value = "S2' OR 1=1 --"; run(); });
    $('[data-go]', el).addEventListener('click', run);
    App.SQL.ready().then(() => { db = App.SQL.newDB('sp'); run(); }).catch(e => { $('[data-out]', el).innerHTML = `<p class="err">${esc(e.message)}</p>`; });
  }
  App.chapter({
    id: 'secrec', title: 'Database security and recovery (introduction)', short: 'Security & recovery', week: 'Week 12',
    refs: 'W12.pdf p.2-22 · W12 review lecture · W10 p.30 (checkpoint) · Elmasri & Navathe 7e Ch. 22 (recovery), 30 (security)',
    intro: 'Week 12 was introductory: know the vocabulary and the reasoning, not algorithms. The review flagged GRANT/REVOKE, least privilege, roles, SQL injection, UNDO/REDO, WAL, checkpoints and recovery vs backup.',
    sections: [
      { id: 'dbms', t: 'Where security and recovery fit', h: () => `
        <table class="t"><tr><th>DBMS component</th><th>Job</th></tr><tr><td>Query processor</td><td>interprets and executes SQL</td></tr><tr><td>Buffer manager</td><td>moves pages between storage and memory</td></tr><tr><td>Concurrency control</td><td>controls interference (isolation)</td></tr><tr><td>Recovery manager</td><td>handles failures (atomicity, durability)</td></tr><tr><td>Security / authorization</td><td>controls access and privileges</td></tr><tr><td>Integrity manager</td><td>enforces PK, FK, CHECK</td></tr></table>
        <p><b>Logical</b> database: schemas, tables, rows, constraints, SQL. <b>Physical</b> database: files, pages, indexes, buffer pool, disk. The DBMS maps one to the other (W12 p.2-6).</p>
        <div class="grid3"><div class="panel"><h4>Concurrency control</h4><p>locks, 2PL, serializability → <b>I</b></p></div><div class="panel"><h4>Recovery</h4><p>log, WAL, UNDO/REDO, checkpoints, backups → <b>A, D</b></p></div><div class="panel"><h4>Security</h4><p>authentication, authorization, roles, parameterized SQL</p></div></div>` },
      { id: 'security', t: 'Security: CIA, authentication, GRANT / REVOKE, roles', h: () => `
        <div class="grid3"><div class="panel"><h4>Confidentiality</h4><p>prevent unauthorized disclosure (a student cannot see another\'s grades)</p></div><div class="panel"><h4>Integrity</h4><p>prevent unauthorized or improper modification</p></div><div class="panel"><h4>Availability</h4><p>authorized users can access data when needed</p></div></div>
        ${D('Authentication vs authorization', '<b>Authentication</b>: "who are you?" (password, institutional login, certificate). <b>Authorization</b>: "what may you do?" (privileges).', 'W12 p.9')}
        ${D('Principle of least privilege', 'Give a user only the privileges required to do their job, nothing more.')}
        <pre>GRANT SELECT ON Student TO instructor1;
GRANT SELECT, UPDATE ON Grade TO instructor1;
REVOKE UPDATE ON Grade FROM instructor1;

CREATE ROLE instructor;                       -- RBAC
GRANT SELECT, UPDATE ON Grade TO instructor;
GRANT instructor TO alice;</pre>
        <p>Object privileges: SELECT, INSERT, UPDATE, DELETE, REFERENCES, TRIGGER. System privileges such as <b>CONNECT</b> and <b>RESOURCE</b> let a user connect and create objects (granted by the DBA). GRANT / REVOKE form the <b>DCL</b> (data control language), next to DDL, DML and TCL (COMMIT, ROLLBACK).</p>
        ${injHTML()}
        ${Q('A TA only needs to view grades. Should they also be granted UPDATE on Grade?', ['Yes, in case they need it later', 'No: least privilege', 'Only through a role', 'Only if they are also authenticated'], 1, 'Grant exactly what the job requires (W12 p.10).')}
        ${Q('Which statements belong to the data control language (DCL)?', ['GRANT', 'COMMIT', 'REVOKE', 'CREATE TABLE'], [0, 2], 'COMMIT/ROLLBACK are transaction control (TCL); CREATE TABLE is DDL.')}` },
      { id: 'recovery', t: 'Recovery: log, WAL, UNDO / REDO, checkpoints', h: () => `
        <table class="t"><tr><th>Failure</th><th>Examples</th><th>Needs</th></tr><tr><td>Transaction</td><td>constraint violation, explicit ROLLBACK, deadlock victim</td><td>UNDO that transaction</td></tr><tr><td>System</td><td>DBMS/OS crash, power failure (memory lost)</td><td>log: UNDO uncommitted, REDO committed</td></tr><tr><td>Media</td><td>damaged disk, corrupted files</td><td>backup + archived logs</td></tr></table>
        ${D('Log records', '&lt;START T&gt;, &lt;T, X, old value, new value&gt;, &lt;COMMIT T&gt; (or ABORT). <b>UNDO</b> uses old values to reverse uncommitted work; <b>REDO</b> uses new values to reapply committed work.', 'W12 p.17')}
        ${D('Write-ahead logging (WAL)', 'The log record must reach persistent storage <b>before</b> the changed data page does. Then the log always has what is needed to undo or redo.', 'W12 p.18')}
        ${D('Checkpoint', 'A point where the DBMS forces buffered changes to disk and records it in the log, so recovery only examines the log after the last checkpoint. Changes before it are already on disk (W10 p.30).', 'W12 p.20')}
        ${RecLabSafe()}
        <table class="t"><tr><th>Mechanism</th><th>Purpose</th></tr><tr><td>ROLLBACK</td><td>undo the current transaction</td></tr><tr><td>Log / WAL</td><td>recover from transaction or system failures</td></tr><tr><td>Checkpoint</td><td>reduce recovery work</td></tr><tr><td>Backup</td><td>restore after storage/data loss</td></tr><tr><td>Backup + archived logs</td><td>point-in-time recovery (roll forward)</td></tr></table>
        ${Q('After a crash the log shows &lt;START T1&gt; &lt;T1, X, 20, 30&gt; &lt;COMMIT T1&gt; &lt;START T2&gt; &lt;T2, Y, 50, 70&gt;. What does recovery do?', ['UNDO T1, REDO T2', 'REDO T1, UNDO T2 (X = 30, Y = 50)', 'REDO both', 'UNDO both'], 1, 'T1 committed ⇒ REDO (durability), X = 30. T2 did not commit ⇒ UNDO (atomicity), Y back to 50 (W12 p.19).')}
        ${T('Recovery is not the same as backup: a simple ROLLBACK cannot fix a lost disk.')}` }
    ]
  });
  function RecLabSafe() { return App.RecLab ? App.RecLab.html('rec-lab') : ''; }
  const sc = App.chapters[App.chapters.length - 1];
  sc.sections.find(s => s.id === 'security').mount = injMount;
  sc.sections.find(s => s.id === 'recovery').mount = sec => App.RecLab.mount(sec);
})();
