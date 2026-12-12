/* quick-revise: a "Revise in 5 minutes" box at the top of every topic page (the big idea, must-knows, the method for the usual
   exam question, where marks are lost, three tap-to-reveal checks and a memory hook), plus one page with all nine in order.
   Written from the site's own chapter notes; "revised" ticks are stored as S.map('qrv'). */
(function () {
  const { $, $$, S, esc } = App;

  const QR = {
    model: {
      big: 'Data lives in <b>tables (relations)</b>. Keys identify the rows, and three integrity rules keep the data valid.',
      know: [
        'Relation = table · attribute = column (its values come from a <b>domain</b>) · tuple = row.',
        '<b>Degree</b> = number of columns. <b>Cardinality</b> = number of rows.',
        'A relation is a <b>set</b>: no duplicate rows, row and column order don\'t matter, every cell holds one atomic value.',
        '<b>Schema</b> = the shape (name + attributes). <b>Instance</b> = the rows stored right now.',
        '<b>Superkey</b>: unique. <b>Candidate key</b>: a minimal superkey. <b>Primary key</b>: the candidate key chosen; the rest are <b>alternate keys</b>. <b>Surrogate key</b>: a made-up ID such as an auto-number.',
        '<b>Foreign key</b>: refers to a primary key, in another table or the same one.'
      ],
      how: ['Is it a superkey? Check that no two rows can ever share those values.', 'Is it a candidate key? Remove any one attribute: it must stop being unique.', 'Name the integrity rule: <b>domain</b> (right type of value), <b>entity</b> (PK never NULL), <b>referential</b> (FK matches an existing PK, or is NULL).'],
      traps: ['Data can show something is <b>not</b> a key, but it can never prove that it <b>is</b> one. Keys are rules about every legal instance.', '{sno, sname} is a superkey, not a candidate key, if sno alone is already unique.', 'A foreign key may be NULL (unless declared NOT NULL). A primary key never can.'],
      check: [
        ['A table has 4 columns and 5 rows. What are its degree and cardinality?', 'Degree 4 (columns), cardinality 5 (rows).'],
        ['What makes a candidate key different from a superkey?', 'It is minimal: remove any attribute and it is no longer unique.'],
        ['Which rule says a foreign key must match an existing primary key or be NULL?', 'Referential integrity.']
      ],
      hook: '<b>C</b>ardinality <b>C</b>ounts the rows. Degree is the other one: the columns.'
    },
    ra: {
      big: 'A few operators that each take relations and return a relation. Every one of them maps onto a piece of SQL.',
      know: [
        '<b>σ</b> select: keeps the <b>rows</b> that match (SQL WHERE). The degree stays the same.',
        '<b>π</b> project: keeps <b>columns</b> and <b>removes duplicates</b> (SELECT DISTINCT).',
        '<b>ρ</b> renames. <b>×</b> pairs every row with every row: cardinalities multiply, degrees add.',
        '<b>⋈</b> natural join: matches on <b>all</b> same-named attributes and keeps one copy of each. A theta join is σ applied to a ×.',
        '<b>⟕ ⟖ ⟗</b> outer joins keep the unmatched rows, padded with NULL.',
        '<b>∪ ∩ −</b> need <b>union compatibility</b>: same degree and matching domains. <b>÷</b> answers "for all" questions.'
      ],
      how: ['Join the tables you need.', 'σ the rows the question asks for.', 'π the asked-for columns last. Before − or ÷, project both sides so their columns line up.'],
      traps: ['S ⋈ P also matches on <b>city</b>, because both tables have it. Rename or project first.', '"Not" and "never" questions need <b>difference (−)</b>, not ≠.', '"Every" or "all" means <b>division ÷</b>.'],
      check: [
        ['R has 3 rows and S has 4. How many rows does R × S have?', '12 (3 × 4).'],
        ['Which removes duplicates, σ or π?', 'π, projection.'],
        ['"Suppliers who supply every red part": which operator?', 'Division ÷.']
      ],
      hook: '<b>σ</b>igma <b>S</b>elects rows. <b>π</b>i <b>P</b>icks columns.'
    },
    sql: {
      big: 'SELECT reads data; INSERT, UPDATE and DELETE change it. The clauses run in a different order from the one you write them in.',
      know: [
        'Run order: <b>FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY</b>.',
        'SELECT keeps duplicates. DISTINCT and UNION / INTERSECT / EXCEPT remove them (add ALL to keep them).',
        'Any comparison with <b>NULL</b> is unknown, and WHERE keeps only true. Test with <code>IS NULL</code>.',
        '<code>COUNT(*)</code> counts rows. <code>COUNT(col)</code> skips NULLs. Conditions on aggregates go in <b>HAVING</b>.',
        'Every SELECT column that isn\'t inside an aggregate must be in GROUP BY.',
        'Subqueries: IN, = (only if it returns one row), ANY / ALL, EXISTS. A correlated subquery uses the outer row.'
      ],
      how: ['Which tables? → FROM and the joins.', 'Which rows? → WHERE.', 'Per what? → GROUP BY. Which groups? → HAVING.', 'What to show, and sorted how? → SELECT, ORDER BY.'],
      traps: ['"Not / never / no" → NOT IN, NOT EXISTS or EXCEPT, never <code>&lt;&gt;</code>.', 'NOT IN against a subquery that contains a NULL returns <b>nothing</b>. NOT EXISTS is safe.', '<code>WHERE COUNT(*) &gt; 2</code> is an error: put it in HAVING.'],
      check: [
        ['Where does a condition like COUNT(*) >= 2 go?', 'In HAVING. WHERE runs before the groups exist.'],
        ['What does WHERE city = NULL return?', 'No rows. Write WHERE city IS NULL.'],
        ['How do you write "suppliers who supply every part"?', 'Double NOT EXISTS: there is no part that this supplier does not supply.']
      ],
      hook: 'The run order as a sentence: <b>F</b>at <b>W</b>ombats <b>G</b>rab <b>H</b>ot <b>S</b>weet <b>O</b>ranges.'
    },
    er: {
      big: 'Draw the world as entities (rectangles), attributes (ovals) and relationships (diamonds), then turn the drawing into tables with 7 steps.',
      know: [
        'Rectangle = entity type. <b>Double</b> rectangle = weak entity. Diamond = relationship. <b>Double</b> diamond = identifying relationship.',
        'Ovals: <u>underlined</u> = key · dashed underline = partial key · double = multivalued · dashed = derived · smaller ovals hanging off = composite.',
        'Ratios <b>1:1, 1:N, M:N</b>. Single line = partial participation. <b>Double line = total</b> (existence dependency).',
        'Weak entity: its key is the <b>owner\'s key + the partial key</b>, and it always participates totally.',
        'A recursive relationship uses the same entity type twice, with role names (supervisor / supervisee).',
        'An attribute of the relationship itself (hours on VOLUNTEERS) stays on the relationship.'
      ],
      how: ['Strong entity → a table (a composite attribute becomes its parts).', 'Weak entity → a table + the owner\'s PK; PK = owner key + partial key.', '1:1 → FK on the <b>total</b> side.', '1:N → FK on the <b>N</b> side.', 'M:N → a new table: both keys together form its PK, plus the relationship\'s attributes.', 'Multivalued → a new table (owner key + value).', '3 or more participants → a new table holding all of their keys.'],
      traps: ['A multivalued attribute written as a column (that breaks 1NF).', 'A separate table for a 1:N relationship, or <b>hours</b> put in EMPLOYEE.', 'No written assumptions when the requirements are unclear.'],
      check: [
        ['In a 1:N relationship, which table gets the foreign key?', 'The N side. Each of the "many" rows points to its one partner.'],
        ['A department has several locations. How do you map that?', 'A new table DEP_LOCATION(dnumber, location), with both columns together as the key.'],
        ['Does total participation make an entity weak?', 'No. An entity is weak when its key comes from its owner.']
      ],
      hook: 'Rectangles, ovals, diamonds and lines. Double means "more serious": weak, identifying, multivalued, total.'
    },
    norm: {
      big: 'Split tables until each fact is stored once. The normal forms tell you which dependency to split on.',
      know: [
        'FD <b>X → Y</b>: any two rows that agree on X also agree on Y.',
        'Closure <b>X⁺</b>: start with X and keep adding the right side of any FD whose left side you already have. All attributes ⇒ superkey; minimal ⇒ candidate key.',
        'An attribute that is never on the right side of any FD is in <b>every</b> key.',
        '<b>1NF</b> atomic values · <b>2NF</b> no partial dependency (on part of the key) · <b>3NF</b> no transitive dependency (non-key → non-key).',
        '<b>BCNF</b>: every determinant is a candidate key. <b>4NF</b>: no MVDs except ones from a key.',
        'Bad design causes update, insertion and deletion anomalies.'
      ],
      how: ['Find the keys with closures.', 'Label each FD: partial, transitive, or a determinant that isn\'t a key.', 'Split on the violating FD X → Y: R1 = X ∪ Y and R2 = R − Y. X stays in both.', 'Underline the keys of each new table and repeat. It is non-loss if the shared attributes are a key of one side (Rissanen: and the FDs are preserved).'],
      traps: ['A single-attribute PK means automatically 2NF.', 'This course judges 2NF and 3NF against the <b>primary key</b>.', 'BCNF can lose a dependency (TEACH). An all-key table is in BCNF but can still break 4NF.'],
      check: [
        ['R(A, B, C, D), key AB, with B → C. Which normal form fails first?', '2NF: C depends on B, which is only part of the key.'],
        ['R(A, B, C), key A, with A → B and B → C. Which normal form fails?', '3NF: C depends on the key only through B (transitive).'],
        ['How do you show that X is a superkey?', 'Compute X⁺. If it contains every attribute, X is a superkey.']
      ],
      hook: 'Every non-key attribute depends on <b>the key, the whole key, and nothing but the key</b>.'
    },
    ddl: {
      big: 'DDL builds and changes the structure; constraints make the database reject bad data. The exam tests this <b>conceptually</b>: know what each one does, not the exact syntax.',
      know: [
        '<b>PRIMARY KEY</b> = unique + not null. <b>UNIQUE</b> = an alternate key; it allows NULLs.',
        '<b>NOT NULL</b> makes a value required. <b>CHECK</b> tests a condition on each row.',
        '<b>FOREIGN KEY … REFERENCES</b> enforces referential integrity.',
        'Deleting a parent row that is still referenced: <b>rejected</b> by default (NO ACTION / RESTRICT). <b>ON DELETE CASCADE</b> deletes the children too. <b>SET NULL</b> keeps the children with a NULL FK.',
        '<b>CREATE TABLE AS</b> copies columns and rows but <b>no constraints</b>, not even the PK.',
        '<b>ALTER</b> adds or drops columns and constraints (a new column starts NULL). <b>DROP</b> removes the table. <b>TRUNCATE</b> empties it but keeps it.'
      ],
      how: ['Pick the constraint for the rule: required → NOT NULL; no repeats → UNIQUE / PK; a value rule → CHECK; must exist elsewhere → FOREIGN KEY.', 'For "what happens when the parent is deleted", read the ON DELETE clause, or the default (rejected).', 'A rule that involves other rows or tables needs a <b>trigger</b>, not a constraint.'],
      traps: ['UNIQUE is not the same as PRIMARY KEY: UNIQUE allows NULL.', 'DROP TABLE refuses while a foreign key depends on the table. DROP … CASCADE drops that FK <b>constraint</b>, not the child table.', 'DELETE removes chosen rows (DML, takes WHERE). TRUNCATE removes all rows. DROP removes the table.'],
      check: [
        ['A parent row is deleted and the child FK says ON DELETE SET NULL. What happens to the child rows?', 'They stay, with the foreign key set to NULL.'],
        ['What is the difference between DROP TABLE and TRUNCATE?', 'DROP removes the table itself. TRUNCATE removes every row but keeps the table.'],
        ['Does CREATE TABLE AS copy the primary key?', 'No. It copies the columns and rows, with no constraints.']
      ],
      hook: '<b>DROP</b> throws away the box. <b>TRUNCATE</b> empties the box. <b>DELETE</b> picks things out of it.'
    },
    trig: {
      big: 'A trigger runs a function automatically when a table changes. It covers rules that a constraint can\'t express.',
      know: [
        'Trigger = <b>Event</b> (INSERT / UPDATE / DELETE) + optional <b>Condition</b> (WHEN) + <b>Action</b> (a function).',
        '<b>BEFORE</b>: check or change the row before it is written. <b>AFTER</b>: react once it has succeeded (for example, logging). <b>INSTEAD OF</b>: for views.',
        '<b>FOR EACH ROW</b> fires once per affected row. <b>FOR EACH STATEMENT</b> fires once per statement, even if 0 rows are affected.',
        '<b>NEW</b> = the row after the change (INSERT, UPDATE). <b>OLD</b> = the row before (UPDATE, DELETE).',
        'PostgreSQL takes two steps: ① <code>CREATE FUNCTION f() RETURNS TRIGGER</code> (no parameters), ② <code>CREATE TRIGGER … EXECUTE FUNCTION f()</code>.',
        'Functions: DECLARE / BEGIN / END, parameters $1…, RETURN. Cursors: DECLARE, OPEN, FETCH, EXIT WHEN NOT FOUND, CLOSE.'
      ],
      how: ['Event: which statement on which table?', 'Timing: BEFORE (to block or fix the row) or AFTER (to react).', 'Granularity: per row (needs NEW / OLD) or per statement.', 'In a BEFORE row trigger: <code>RETURN NEW</code> lets it through, <code>RAISE EXCEPTION</code> rejects it, <code>RETURN NULL</code> silently skips the row.'],
      traps: ['A DELETE trigger has no NEW, and an INSERT trigger has no OLD.', 'DROP TRIGGER t ON table does not drop the function.', 'A trigger function takes no parameters; it reads NEW, OLD and TG_ variables instead.'],
      check: [
        ['Which rows can an UPDATE row trigger see?', 'Both: OLD (before) and NEW (after).'],
        ['What are the two steps to make a trigger in PostgreSQL?', 'A function that RETURNS TRIGGER, then CREATE TRIGGER … EXECUTE FUNCTION.'],
        ['A statement-level trigger on DELETE, and the DELETE hits 0 rows. Does it fire?', 'Yes, once. Statement triggers fire even when no rows are affected.']
      ],
      hook: '<b>E-C-A</b>: Event, Condition, Action. Before can block, after can only react.'
    },
    txn: {
      big: 'A transaction is all or nothing. When several run at once, locking keeps the result the same as running them one after another.',
      know: [
        'A transaction ends with <b>COMMIT</b> (keep its changes) or <b>ROLLBACK</b> (undo them).',
        '<b>ACID</b>: Atomicity, all or nothing (undo) · Consistency, correct state to correct state · Isolation, no interference (locking) · Durability, committed work survives crashes (redo).',
        'Problems: <b>lost update</b> (w-w) · <b>dirty read</b> (reading data that is later rolled back) · <b>unrepeatable read</b> (r-w) · <b>phantom</b> (new rows appear).',
        '<b>Conflict</b> = different transactions + the same item + at least one write.',
        'Precedence graph: Ti → Tj when Ti\'s conflicting operation comes first. <b>Cycle ⇒ not serializable.</b> No cycle ⇒ serializable, and the order of the arrows gives the serial order.',
        '<b>2PL</b>: a growing phase, then a shrinking phase (no new lock after the first unlock). It guarantees serializability but <b>not</b> freedom from deadlock. <b>Strict 2PL</b> keeps write locks until commit, which also stops dirty reads.'
      ],
      how: ['List every conflicting pair (r-w, w-r, w-w) between different transactions on the same item.', 'Draw an arrow from the one that came first.', 'Cycle → not serializable. No cycle → give the serial order.', 'For a 2PL check, mark where each transaction first unlocks: it may not lock anything after that.'],
      traps: ['Two reads never conflict, and a transaction never conflicts with itself.', '2PL does not prevent deadlock (a wait-for graph cycle; abort one transaction to break it).', 'Many transactions can hold a shared (read) lock on an item at once; an exclusive (write) lock blocks everyone else.'],
      check: [
        ['r1(X) comes before w2(X). Is that a conflict, and which way is the arrow?', 'Yes: different transactions, same item, one write. Arrow T1 → T2.'],
        ['The graph has T1 → T2 and T2 → T1. Is the schedule serializable?', 'No. There is a cycle.'],
        ['Does 2PL prevent deadlock?', 'No. It guarantees serializability, not deadlock freedom.']
      ],
      hook: '<b>ACID</b> = All or nothing, Correct, Isolated, Durable.'
    },
    secrec: {
      big: 'Security decides who may see or change the data. Recovery puts the data right after a failure, using the log.',
      know: [
        '<b>CIA</b>: Confidentiality (no unauthorized reading) · Integrity (no improper changes) · Availability (there when needed).',
        '<b>Authentication</b> = who are you? <b>Authorization</b> = what may you do?',
        '<code>GRANT SELECT ON t TO u</code> gives a privilege and <code>REVOKE … FROM</code> takes it away. <b>Roles</b> bundle privileges. Least privilege: only what the job needs.',
        '<b>SQL injection</b>: user input pasted into the query text (<code>\' OR 1=1 --</code>). The fix is a <b>parameterized query</b>.',
        'The log stores (transaction, item, <b>old</b> value, <b>new</b> value). <b>WAL</b>: the log record reaches disk <b>before</b> the data page.',
        'Transaction failure → undo that transaction · system crash → redo the committed, undo the rest · disk failure → backup + archived log.'
      ],
      how: ['Find the last checkpoint.', 'Committed <b>before</b> it → nothing to do.', 'Committed <b>after</b> it → <b>REDO</b> with the new values, scanning forward.', 'Never committed → <b>UNDO</b> with the old values, scanning backward.'],
      traps: ['Undo uses the <b>old</b> value; redo uses the <b>new</b> value.', 'WAL is about order: log first, then the data.', 'Authentication is not authorization.'],
      check: [
        ['T1 changed A from 5 to 8 and never committed. What does recovery do?', 'Undo T1: A goes back to 5.'],
        ['T2 committed after the last checkpoint. What happens to it?', 'Redo T2 with its new values.'],
        ['What stops SQL injection?', 'Parameterized queries: the input is bound as a value and can never become SQL.']
      ],
      hook: '<b>Committed → redo. Not committed → undo.</b> Before the checkpoint → nothing.'
    }
  };
  App.QUICK = QR;

  const done = id => !!S.map('qrv')[id];
  function box(c, opts) {
    const q = QR[c.id]; if (!q) return '';
    opts = opts || {};
    const open = opts.all || !S.map('qrclosed')[c.id];
    return `<details class="qr" data-qr="${c.id}" ${open ? 'open' : ''}><summary><span class="qr-t">⚡ Revise ${esc(c.short)} in 5 minutes</span>${done(c.id) ? '<span class="tag qr-done">✓ revised</span>' : ''}<span class="qr-x">${open ? 'hide' : 'show'}</span></summary>
      <div class="qr-in"><p class="qr-big">${q.big}</p>
        <div class="qr-grid"><div><h4>Know these</h4><ul class="tight">${q.know.map(k => `<li>${k}</li>`).join('')}</ul></div>
          <div><h4>How to answer</h4><ol class="tight">${q.how.map(k => `<li>${k}</li>`).join('')}</ol>
            <h4>Don't lose marks on</h4><ul class="tight qr-traps">${q.traps.map(k => `<li>${k}</li>`).join('')}</ul></div></div>
        <h4>Check yourself <small class="refs">tap a question to see the answer</small></h4>
        <div class="qr-checks">${q.check.map(([a, b]) => `<details class="qr-q"><summary>${esc(a)}</summary><p>${esc(b)}</p></details>`).join('')}</div>
        <p class="qr-hook"><b>Remember it:</b> ${q.hook}</p>
        <div class="row"><button class="btn ${done(c.id) ? '' : 'pri'}" data-qrdone="${c.id}">${done(c.id) ? '✓ Revised' : 'Mark as revised'}</button>${opts.all ? `<a class="btn" href="#${c.id}">Open the full topic ▸</a>` : '<a class="btn" href="#quickrev">All topics on one page</a>'}</div></div></details>`;
  }

  /* on every topic page: the box goes right under the title and intro */
  App.afterRoute.push((page, name, ch) => {
    if (!ch || !QR[ch.id]) return;
    const lede = $('.lede', page); if (lede) lede.insertAdjacentHTML('afterend', box(ch));
  });

  document.addEventListener('click', e => {
    const b = e.target.closest('[data-qrdone]'); if (!b) return;
    const id = b.dataset.qrdone, on = !done(id);
    S.put('qrv', id, on ? 1 : null);
    $$(`[data-qrdone="${id}"]`).forEach(x => { x.textContent = on ? '✓ Revised' : 'Mark as revised'; x.classList.toggle('pri', !on); });
    $$(`details.qr[data-qr="${id}"] > summary`).forEach(s => { const t = $('.qr-done', s); if (on && !t) $('.qr-t', s).insertAdjacentHTML('afterend', '<span class="tag qr-done">✓ revised</span>'); if (!on && t) t.remove(); });
    const cnt = $('[data-qrcount]'); if (cnt) cnt.textContent = count();
    App.toast(on ? 'Marked as revised' : 'Unmarked');
  });
  /* remember a box you closed on a topic page (the all-topics page always opens them) */
  document.addEventListener('toggle', e => {
    const d = e.target; if (!d.matches || !d.matches('details.qr')) return;
    const x = $('.qr-x', d); if (x) x.textContent = d.open ? 'hide' : 'show';
    if (!d.closest('[data-qrall]')) S.put('qrclosed', d.dataset.qr, d.open ? null : 1);
  }, true);

  const count = () => `${App.chapters.filter(c => QR[c.id] && done(c.id)).length} of ${App.chapters.filter(c => QR[c.id]).length} revised`;
  App.tool({
    id: 'quickrev', title: 'Quick revise: all topics',
    render: () => `<div class="crumb">Study tool · for the day before the exam</div><h1>Quick revise: every topic</h1>
      <p class="lede">Every topic squeezed onto one page: the big idea, what to know, how to answer, where marks are lost, and three quick checks. About 5 minutes per topic and 45 for all nine. The same box sits at the top of each topic page.</p>
      <div class="row"><span class="tag" data-qrcount>${count()}</span>${App.chapters.filter(c => QR[c.id]).map(c => `<button class="btn sm" data-jump="qr-${c.id}">${esc(c.short)}</button>`).join('')}</div>
      <div data-qrall>${App.chapters.filter(c => QR[c.id]).map(c => `<div id="qr-${c.id}">${box(c, { all: true })}</div>`).join('')}</div>`
  });
  (function () { const t = App.tools.pop(), i = App.tools.findIndex(x => x.id === 'revise'); App.tools.splice(i >= 0 ? i + 1 : App.tools.length, 0, t); })();

  const plain = h => h.replace(/<[^>]+>/g, ' ');
  App.addIndex({ t: 'Quick revise: every topic on one page', sub: 'Revise in 5 minutes', txt: 'quick revise revision summary cheat review tomorrow every topic five minutes', r: 'quickrev', el: '' });
  Object.keys(QR).forEach(id => { const q = QR[id]; const c = App.chapters.find(x => x.id === id); App.addIndex({ t: `Revise in 5 minutes: ${c ? c.short : id}`, sub: 'Quick revise', txt: ['quick revise', plain(q.big), ...q.know.map(plain), ...q.check.flat()].join(' ').toLowerCase(), r: 'quickrev', el: 'qr-' + id }); });
})();
