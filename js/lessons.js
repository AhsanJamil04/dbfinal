/* lessons: the narrated video lessons, one per chapter. say[] = narration sentences; data-at / data-on in the
   visual are keyed to the sentence index, so each part of the picture appears as the narrator reaches it. */
(function () {
  const { A, big, note, card, arrow, sym, row, col, L, PRE, RECAP, SC, T, SCH, PG, ER } = App.LH;
  const SCOLS = ['sno', 'sname', 'status', 'city'];
  const S5 = [['S1', 'SMITH', 20, 'LONDON'], ['S2', 'JONES', 10, 'PARIS'], ['S3', 'BLAKE', 30, 'PARIS'], ['S4', 'CLARK', 20, 'LONDON'], ['S5', 'ADAMS', 30, 'ATHENS']];
  const SP12 = [['S1', 'P1', 200], ['S2', 'P3', 400], ['S2', 'P5', 100], ['S3', 'P3', 200], ['S3', 'P4', 500], ['S4', 'P6', 300], ['S5', 'P2', 200], ['S5', 'P5', 500], ['S5', 'P6', 200], ['S5', 'P1', 100], ['S5', 'P3', 200], ['S5', 'P4', 800]];
  const FIRST = [['S1', 20, 'London', 'P1', 300], ['S1', 20, 'London', 'P2', 200], ['S1', 20, 'London', 'P3', 400], ['S2', 10, 'Paris', 'P1', 300], ['S2', 10, 'Paris', 'P2', 400], ['S3', 50, 'Guelph', 'P2', 200], ['S4', 20, 'London', 'P2', 200]];
  const chip = (t, cls) => `<span class="pchip ${cls || ''}">${t}</span>`;

  App.LESSONS = [
    /* ===================== 1. Relational model ===================== */
    {
      id: 'model', ch: 'model', title: 'The relational model, keys and integrity', scenes: [
        {
          t: 'Relations, tuples and attributes', say: [
            "In the relational model, every piece of data lives in a relation, which you can picture as a table.",
            "Each column is an attribute. An attribute takes its values from a domain, the set of allowed atomic values, such as all city names.",
            "Each row is a tuple: one fact, here one supplier.",
            "The number of attributes is the degree, and the number of tuples is the cardinality. This relation S has degree four and cardinality five."],
          v: row(T({ cap: '<b>S</b> (suppliers)', cols: SCOLS, pk: ['sno'], rows: S5, colOn: { 3: '1-1:hl' }, ron: { 1: '2-2:hl' } }),
            col(note(1, '<b>attribute</b> = column<br>domain(city) = city names'), note(2, '<b>tuple</b> = row = one supplier'), big(3, 'degree 4 · cardinality 5')))
        },
        {
          t: 'A relation is a set', say: [
            "A relation is a mathematical set of tuples, and three rules follow from that.",
            "First, there are no duplicate tuples. Stating the same fact twice adds nothing.",
            "Second, the order of the rows and of the columns has no meaning. These two tables are the same relation.",
            "Third, each cell holds one atomic value from its domain, never a list. That is what first normal form means."],
          v: row(A(1, T({ cols: ['sno', 'city'], rows: [['S1', 'LONDON'], ['S2', 'PARIS'], ['S1', 'LONDON']], ron: { 2: '1:x' } }) + '<small>duplicate tuple: not allowed</small>'),
            A(2, row(T({ cols: ['sno', 'city'], rows: [['S1', 'LONDON'], ['S2', 'PARIS']] }), sym(2, '='), T({ cols: ['city', 'sno'], rows: [['PARIS', 'S2'], ['LONDON', 'S1']] }))),
            A(3, T({ cols: ['sno', 'phone'], rows: [['S1', '519-1111'], ['S2', '{519-2222, 416-3333}']], con: { '1,1': '3:bad' } }) + '<small>a list in one cell: not atomic</small>'))
        },
        {
          t: 'Schema and instance', say: [
            "Keep two words apart.",
            "The schema is the structure: the relation name and its attributes, written S of sno, sname, status, city. It rarely changes.",
            "The instance, or state, is the set of tuples stored at one moment.",
            "Every insert, update or delete produces a new instance, but the schema stays the same."],
          v: col(big(1, '<code>S(sno, sname, status, city)</code> &nbsp;← schema'), row(T({ at: 2, cap: 'instance at 9:00', cols: SCOLS, rows: S5.slice(0, 3) }), arrow(3), T({ at: 3, cap: 'instance at 9:05, after an INSERT', cols: SCOLS, rows: S5.slice(0, 3).concat([['S6', 'HENRY', 12, 'GUELPH']]), ron: { 3: '3:ok' } })))
        },
        {
          t: 'Superkeys and candidate keys', say: [
            "A superkey is a set of attributes whose values are different for every tuple, in every legal instance.",
            "The supplier number, sno, is unique, so it is a superkey.",
            "sno together with city is also unique, so it is a superkey too, but it carries an attribute that is not needed.",
            "A candidate key is a minimal superkey: remove any attribute and uniqueness is lost. So sno is a candidate key, and sno plus city is not.",
            "City alone is not a key at all: London appears twice."],
          v: row(T({ cap: 'S', cols: SCOLS, rows: S5, colOn: { 0: '1-3:hl', 3: '2-2:hl' }, con: { '0,3': '4-4:bad', '3,3': '4-4:bad' } }),
            col(card(1, '{sno}', 'unique: superkey', 'ok'), card(2, '{sno, city}', 'unique but not minimal: superkey only'), card(3, '{sno}', 'unique and minimal: candidate key ✓', 'ok'), card(4, '{city}', 'LONDON twice: not a key', 'bad')))
        },
        {
          t: 'Primary, alternate and foreign keys', say: [
            "From the candidate keys, the designer chooses one as the primary key. The other candidate keys are called alternate keys.",
            "A foreign key is a set of attributes in one relation that refers to the primary key of another relation, or of the same one.",
            "In SP, sno refers to S, and pno refers to P. Together, sno and pno form the composite primary key of SP.",
            "A surrogate key is a value the system generates, like an auto-increment number, with no meaning in the real world."],
          v: col(row(T({ cap: '<b>S</b>', cols: ['sno', 'sname', 'city'], pk: ['sno'], rows: [['S1', 'SMITH', 'LONDON'], ['S2', 'JONES', 'PARIS']], colOn: { 0: '1-2:hl' } }), arrow(1, '⟵ FK'),
            T({ cap: '<b>SP</b>', cols: ['sno', 'pno', 'qty'], pk: ['sno', 'pno'], rows: [['S1', 'P1', 200], ['S2', 'P3', 400], ['S2', 'P5', 100]], colOn: { 0: '1-2:hl', 1: '2-2:hl' } })),
            note(2, 'SP: primary key (sno, pno) · foreign keys sno → S and pno → P'), note(3, 'surrogate key: a generated id with no business meaning'))
        },
        {
          t: 'Exam trap: data can disprove a key, never prove one', say: [
            "Here is a classic exam trap.",
            "Looking at one instance, you can prove that an attribute set is not a key: just find two tuples that agree on it.",
            "But you cannot prove that a set is a key from data alone. A key is a rule about every legal instance, so it comes from the meaning of the data.",
            "So on the exam, say could be a key, given this instance, or is not a key, and justify it with two rows."],
          v: row(T({ cap: 'Course', cols: ['deptCode', 'courseNo', 'courseName'], rows: [['CIS', '3530', 'Databases'], ['CIS', '2520', 'Data Structures'], ['MATH', '2520', 'Linear Algebra'], ['STAT', '2040', 'Statistics']], con: { '1,1': '1:bad', '2,1': '1:bad' } }),
            col(note(1, 'courseNo: 2520 appears twice → <b>not</b> a key', 'bad'), note(2, '(deptCode, courseNo): unique here → <b>could</b> be a key', 'ok'), note(3, 'justify with two rows', 'trap')))
        },
        {
          t: 'Integrity constraints', say: [
            "Integrity constraints keep the data correct.",
            "Domain constraints: every value is atomic and comes from the attribute's domain.",
            "Key constraints: no two tuples share a candidate key value.",
            "Entity integrity: no primary key value may be NULL, because NULL cannot identify a tuple.",
            "Referential integrity: a foreign key value must match an existing primary key value in the referenced relation, or else be NULL."],
          v: col(card(1, 'Domain', 'atomic value from the domain'), card(2, 'Key', 'no duplicate key values'), card(3, 'Entity integrity', 'primary key never NULL'), card(4, 'Referential integrity', 'FK value exists in the parent, or is NULL'))
        },
        {
          t: 'Which operation can break which constraint', say: [
            "You may be asked which operation can violate which constraint.",
            "An insert can violate all four: a bad value, a duplicate key, a NULL key, or a foreign key that points nowhere.",
            "A delete can only violate referential integrity, by removing a parent row that other rows still reference.",
            "An update can violate all four.",
            "When referential integrity is at risk, the DBMS can reject the operation, cascade it to the referencing rows, or set their foreign keys to NULL."],
          v: col(T({ cols: ['operation', 'domain', 'key', 'entity', 'referential'], rows: [['INSERT', 'can', 'can', 'can', 'can'], ['DELETE', '—', '—', '—', 'can'], ['UPDATE', 'can', 'can', 'can', 'can']], rat: [1, 2, 3] }), note(4, 'on violation: reject (RESTRICT) · CASCADE · SET NULL'))
        },
        {
          t: 'Quick check', say: ["Quick check. SP has a foreign key sno that refers to S, and there is no supplier S9. What happens when we insert a shipment for S9? Pick an answer."],
          quiz: { q: 'SP.sno is a foreign key to S, and there is no supplier S9. What happens to <code>INSERT INTO SP VALUES (\'S9\', \'P1\', 100)</code>?', o: ['It succeeds, because SP is a different table', 'It is rejected: entity integrity', 'It is rejected: referential integrity', 'It is rejected: key constraint'], a: 2, why: 'S9 has no matching row in S, so the foreign key points nowhere. Entity integrity is about NULL primary keys, and the key constraint is about duplicates.' }
        },
        {
          t: 'Recap', say: ["To recap.", "A relation is a set of tuples: no duplicates, no order, atomic values.", "Degree counts attributes, and cardinality counts tuples.", "A superkey is unique; a candidate key is unique and minimal; one of them becomes the primary key.", "Foreign keys must match a parent value or be NULL, and data can disprove a key but never prove one."],
          v: RECAP(['relation = set: no duplicates, no order, atomic values', 'degree = # attributes · cardinality = # tuples', 'superkey ⊇ candidate key (minimal) → primary key / alternate keys', 'FK value exists in the parent or is NULL · instances only disprove keys'])
        }
      ]
    },

    /* ===================== 2. Relational algebra ===================== */
    {
      id: 'ra', ch: 'ra', title: 'Relational algebra, operator by operator', scenes: [
        {
          t: 'Operators on relations', say: [
            "Relational algebra is a small set of operators. Each one takes one or two relations and returns a new relation.",
            "Because the output is again a relation, you can feed it into another operator and nest expressions, just like arithmetic.",
            "The unary operators are select, project and rename. The binary ones are product, join, union, intersection, difference and division."],
          v: col(row(A(0, 'S', 'pbox'), arrow(1), A(1, 'σ', 'pbox op'), arrow(1), A(1, 'π', 'pbox op'), arrow(1), A(1, 'a new relation', 'pbox')),
            A(2, ['σ select', 'π project', 'ρ rename', '× product', '⋈ join', '∪ ∩ − set operators', '÷ division'].map(x => chip(x)).join(''), 'pchips'))
        },
        {
          t: 'Selection σ keeps rows', say: [
            "Selection, written sigma, keeps the tuples that satisfy a condition.",
            "Sigma city equals Paris, applied to S, tests every supplier. London and Athens fail and are dropped.",
            "The result keeps every attribute, so the degree stays four, and the cardinality can only shrink."],
          v: row(T({ cap: 'S', cols: SCOLS, rows: S5, ron: { 0: '1:x', 1: '1:ok', 2: '1:ok', 3: '1:x', 4: '1:x' } }), arrow(2), T({ at: 2, cap: "σ<sub>city = 'PARIS'</sub>(S)", cols: SCOLS, rows: [S5[1], S5[2]] }))
        },
        {
          t: 'Projection π keeps columns', say: [
            "Projection, written pi, keeps only the listed attributes.",
            "Pi city, applied to S, takes the city column: London, Paris, Paris, London, Athens.",
            "Because the result is a relation, and a relation is a set, the duplicates are removed. Only three tuples remain.",
            "Exam trap: in SQL, SELECT does not remove duplicates unless you write DISTINCT."],
          v: col(row(T({ cap: 'S', cols: SCOLS, rows: S5, colOn: { 3: '1:hl' } }), arrow(1), T({ at: 1, cap: 'city column', cols: ['city'], rows: S5.map(r => [r[3]]), ron: { 2: '2:x', 3: '2:x' } }), arrow(2), T({ at: 2, cap: 'π<sub>city</sub>(S)', cols: ['city'], rows: [['LONDON'], ['PARIS'], ['ATHENS']] })),
            note(3, '<code>SELECT city FROM S</code> → 5 rows · <code>SELECT DISTINCT city FROM S</code> → 3 rows', 'trap'))
        },
        {
          t: 'Cartesian product ×', say: [
            "The Cartesian product pairs every tuple of the first relation with every tuple of the second.",
            "R has two tuples and S has three, so R times S has two times three, six tuples.",
            "The degrees add: two attributes plus one gives three. On its own, the product is mostly meaningless pairs, so it is usually followed by a selection."],
          v: col(row(T({ cap: 'R', cols: ['A', 'B'], rows: [['a1', 'b1'], ['a2', 'b2']] }), sym(0, '×'), T({ cap: 'S', cols: ['C'], rows: [['c1'], ['c2'], ['c3']] }), arrow(1),
            T({ at: 1, cap: 'R × S', cols: ['A', 'B', 'C'], rows: [['a1', 'b1', 'c1'], ['a1', 'b1', 'c2'], ['a1', 'b1', 'c3'], ['a2', 'b2', 'c1'], ['a2', 'b2', 'c2'], ['a2', 'b2', 'c3']] })), big(2, 'degree 2 + 1 = 3 · cardinality 2 × 3 = 6'))
        },
        {
          t: 'Natural join ⋈', say: [
            "The natural join combines tuples that agree on all attributes with the same name, and keeps one copy of each common attribute.",
            "S natural join SP matches on sno. Smith matches one shipment, and Jones matches two.",
            "Henry, S6, has no shipment, so he simply disappears from the result.",
            "In fact a natural join is a product, followed by a selection on the common attributes, followed by a projection that drops the duplicate column."],
          v: col(row(T({ cap: 'S', cols: ['sno', 'sname'], rows: [['S1', 'SMITH'], ['S2', 'JONES'], ['S6', 'HENRY']], ron: { 0: '1:ok', 1: '1:ok', 2: '2:x' } }), sym(0, '⋈'),
            T({ cap: 'SP', cols: ['sno', 'pno', 'qty'], rows: [['S1', 'P1', 200], ['S2', 'P3', 400], ['S2', 'P5', 100]], ron: { 0: '1:ok', 1: '1:ok', 2: '1:ok' } }), arrow(1),
            T({ at: 1, cap: 'S ⋈ SP', cols: ['sno', 'sname', 'pno', 'qty'], rows: [['S1', 'SMITH', 'P1', 200], ['S2', 'JONES', 'P3', 400], ['S2', 'JONES', 'P5', 100]] })),
            big(3, 'R ⋈ S = π<sub>all, once</sub>( σ<sub>R.a = S.a</sub>( R × S ) )'))
        },
        {
          t: 'Outer joins keep the unmatched', say: [
            "Outer joins keep tuples that found no partner, padding the missing attributes with NULL.",
            "The left outer join of S and SP keeps every supplier. Henry now appears, with NULL for pno and qty.",
            "A right outer join keeps every tuple of the right relation, and a full outer join keeps the unmatched tuples from both sides."],
          v: col(T({ cap: 'S ⟕ SP', cols: ['sno', 'sname', 'pno', 'qty'], rows: [['S1', 'SMITH', 'P1', 200], ['S2', 'JONES', 'P3', 400], ['S2', 'JONES', 'P5', 100], ['S6', 'HENRY', null, null]], ron: { 3: '1:hl' } }),
            row(card(2, '⟕ left', 'all of the left side'), card(2, '⟖ right', 'all of the right side'), card(2, '⟗ full', 'unmatched from both')))
        },
        {
          t: 'Set operators need union compatibility', say: [
            "Union, intersection and difference need two relations with the same degree and matching domains. That is called union compatibility.",
            "Which suppliers have never shipped anything? Take all supplier numbers, pi sno of S, minus the ones that appear in SP.",
            "S1 to S5 all ship something, so the difference is just S6.",
            "Difference is not symmetric: R minus S is usually not the same as S minus R."],
          v: col(row(T({ at: 1, cap: 'π<sub>sno</sub>(S)', cols: ['sno'], rows: [['S1'], ['S2'], ['S3'], ['S4'], ['S5'], ['S6']], ron: { 0: '2:x', 1: '2:x', 2: '2:x', 3: '2:x', 4: '2:x', 5: '2:ok' } }), sym(1, '−'),
            T({ at: 1, cap: 'π<sub>sno</sub>(SP)', cols: ['sno'], rows: [['S1'], ['S2'], ['S3'], ['S4'], ['S5']] }), arrow(2), T({ at: 2, cap: 'result', cols: ['sno'], rows: [['S6']] })),
            note(0, 'R ∪ S, R ∩ S, R − S: same degree, matching domains'), note(3, 'R − S ≠ S − R', 'trap'))
        },
        {
          t: 'Rename ρ and self-joins', say: [
            "Sometimes you need two copies of the same relation, for example to find pairs of suppliers in the same city.",
            "Rename, written rho, gives each copy its own name: X and Y.",
            "Take the product of X and Y, and select the pairs where X dot city equals Y dot city, and X dot sno is less than Y dot sno.",
            "The less-than condition removes a supplier paired with itself and keeps each pair only once: S1 with S4 in London, and S2 with S3 in Paris."],
          v: col(big(1, 'ρ<sub>X</sub>(S) &nbsp;·&nbsp; ρ<sub>Y</sub>(S)'), big(2, 'σ<sub>X.city = Y.city ∧ X.sno &lt; Y.sno</sub>( X × Y )'), A(3, T({ cols: ['X.sno', 'Y.sno', 'city'], rows: [['S1', 'S4', 'LONDON'], ['S2', 'S3', 'PARIS']] })))
        },
        {
          t: 'Division ÷ answers "for all"', say: [
            "Division answers questions with the word all. Which suppliers supply all the parts in a given list?",
            "Divide SP, with attributes sno and pno, by a relation holding the parts P1 and P2.",
            "S1 supplies both P1 and P2, so S1 qualifies.",
            "S2 supplies only P1, so S2 fails.",
            "S3 supplies P1 and P2, and also P3. Extra parts do not matter, so S3 qualifies. The answer is S1 and S3."],
          v: row(T({ cap: 'SP', cols: ['sno', 'pno'], rows: [['S1', 'P1'], ['S1', 'P2'], ['S2', 'P1'], ['S3', 'P1'], ['S3', 'P2'], ['S3', 'P3']], ron: { 0: '2-2:ok', 1: '2-2:ok', 2: '3-3:bad', 3: '4-4:ok', 4: '4-4:ok', 5: '4-4:hl' } }), sym(1, '÷'),
            T({ at: 1, cap: 'PARTS', cols: ['pno'], rows: [['P1'], ['P2']] }), arrow(4), T({ at: 4, cap: 'SP ÷ PARTS', cols: ['sno'], rows: [['S1'], ['S3']] }))
        },
        {
          t: 'Quick check', say: ["Quick check. R has degree three and four tuples. S has degree two and five tuples. What are the degree and the cardinality of R times S?"],
          quiz: { q: 'R has degree 3 and 4 tuples; S has degree 2 and 5 tuples. What are the degree and cardinality of R × S?', o: ['degree 5, cardinality 20', 'degree 6, cardinality 9', 'degree 5, cardinality 9', 'degree 6, cardinality 20'], a: 0, why: 'Degrees add (3 + 2 = 5) and cardinalities multiply (4 × 5 = 20).' }
        },
        {
          t: 'Recap', say: ["To recap.", "Sigma filters rows and keeps the degree. Pi keeps columns and removes duplicates.", "A product multiplies cardinalities. A natural join matches on same-named attributes and drops unmatched tuples.", "Outer joins keep unmatched tuples with NULLs, and set operators need union-compatible inputs.", "Division answers for-all questions."],
          v: RECAP(['σ rows (degree same) · π columns (duplicates removed)', '× multiplies cardinality · ⋈ = σ on common attributes of ×, one copy kept', '⟕ ⟖ ⟗ keep unmatched with NULL · ∪ ∩ − need union compatibility', '÷ = "for all"'])
        }
      ]
    },

    /* ===================== 3. SQL ===================== */
    {
      id: 'sql', ch: 'sql', title: 'SQL queries: how SELECT really works', scenes: [
        {
          t: 'The order SQL really runs in', say: [
            "You write SELECT first, but PostgreSQL evaluates the clauses in a different order.",
            "First, FROM builds the working table.",
            "Then WHERE filters individual rows.",
            "Then GROUP BY forms groups, and HAVING filters whole groups.",
            "Only then does SELECT compute the output columns. Finally, ORDER BY sorts them.",
            "That explains two rules: you cannot use an aggregate in WHERE, and you cannot use a SELECT alias in WHERE."],
          v: col(PRE(L('<i class="pn5" data-at="4">⑤</i> SELECT   sno, COUNT(*) AS n', '4-4:hl'), L('<i data-at="1">①</i> FROM     SP', '1-1:hl'), L('<i data-at="2">②</i> WHERE    qty &gt; 100', '2-2:hl'), L('<i data-at="3">③</i> GROUP BY sno', '3-3:hl'), L('<i data-at="3">④</i> HAVING   COUNT(*) &gt;= 2', '3-3:hl'), L('<i data-at="4">⑥</i> ORDER BY n DESC;', '4-4:hl')),
            note(5, '<code>WHERE COUNT(*) &gt; 1</code> → error · <code>WHERE n &gt; 1</code> → error', 'trap'))
        },
        {
          t: 'FROM, WHERE and joins', say: [
            "A comma between tables in FROM is a Cartesian product. Every supplier is paired with every shipment.",
            "The WHERE condition, S dot sno equals SP dot sno, keeps only the matching pairs. That is a join.",
            "JOIN with ON says the same thing more clearly, and NATURAL JOIN matches every column that has the same name.",
            "If a column like sno exists in both tables, you must qualify it as S dot sno, or PostgreSQL reports that it is ambiguous."],
          v: col(PRE(L('SELECT sname, pno'), L('FROM S, SP', '0-0:hl'), L('WHERE S.sno = SP.sno;', '1-1:hl')), A(2, PRE(L('SELECT sname, pno FROM S JOIN SP ON S.sno = SP.sno;'), L('SELECT sname, pno FROM S NATURAL JOIN SP;'))),
            note(3, '<code>SELECT sno FROM S, SP</code> → ERROR: column reference "sno" is ambiguous', 'trap'))
        },
        {
          t: 'NULL and three-valued logic', say: [
            "NULL means unknown or missing. Any comparison with NULL is neither true nor false. It is UNKNOWN.",
            "Take the condition: director is not equal to Steven Spielberg.",
            "Star Wars gives TRUE and is kept. E.T. gives FALSE and is dropped.",
            "Snow White has no director. NULL compared with anything is UNKNOWN, and WHERE keeps only TRUE rows, so Snow White is dropped too.",
            "To test for a missing value, write IS NULL or IS NOT NULL. Equals NULL never matches anything."],
          v: col(PRE(L("SELECT title FROM Movie WHERE director &lt;&gt; 'Steven Spielberg';", '1-1:hl')),
            T({ cols: ['title', 'director', 'condition'], rows: [['Star Wars', 'George Lucas', 'TRUE'], ['E.T.', 'Steven Spielberg', 'FALSE'], ['Snow White', null, 'UNKNOWN'], ['Avatar', 'James Cameron', 'TRUE']], cat: { '0,2': 2, '1,2': 2, '2,2': 3, '3,2': 2 }, con: { '0,2': '2:ok', '1,2': '2:bad', '2,2': '3:warn', '3,2': '2:ok' }, ron: { 1: '2:x', 2: '3:x' } }),
            note(4, '<code>WHERE director IS NULL</code> ✓ &nbsp; <code>WHERE director = NULL</code> ✗ always UNKNOWN', 'trap'))
        },
        {
          t: 'Aggregates skip NULLs', say: [
            "Aggregate functions summarize a column, and all of them ignore NULLs, except COUNT star.",
            "Column x holds 1, NULL, 1 and 3. COUNT star counts rows: four.",
            "COUNT of x counts non-null values: three. COUNT DISTINCT x counts distinct non-null values: two.",
            "SUM is five, and AVG is five divided by three, not by four, because the NULL is ignored.",
            "Over zero rows, COUNT returns zero, but SUM, AVG, MIN and MAX return NULL."],
          v: row(T({ cap: 'T', cols: ['x'], rows: [[1], [null], [1], [3]], ron: { 1: '2-3:x' } }), col(big(1, 'COUNT(*) = 4'), big(2, 'COUNT(x) = 3 · COUNT(DISTINCT x) = 2'), big(3, 'SUM(x) = 5 · AVG(x) = 5 / 3 ≈ 1.67'), note(4, 'no rows: COUNT = 0, SUM / AVG / MIN / MAX = NULL', 'trap')))
        },
        {
          t: 'GROUP BY: one row per group', say: [
            "GROUP BY sno puts the shipments of each supplier into one group.",
            "S1 and S4 have one shipment each, S2 and S3 have two, and S5 has six.",
            "Each group becomes exactly one output row, so SELECT may list only the grouping columns and aggregates.",
            "Listing pno here would be an error: a group holds several pno values, and PostgreSQL cannot know which one to show."],
          v: col(row(T({ cap: 'SP grouped by sno', cls: 'tight', cols: ['sno', 'pno', 'qty'], rows: SP12, ron: Object.fromEntries(SP12.map((r, i) => [i, '0:' + (['S1', 'S3', 'S5'].includes(r[0]) ? 'ga' : 'gb')])) }), arrow(2),
            T({ at: 1, cap: 'SELECT sno, COUNT(*) … GROUP BY sno', cols: ['sno', 'count'], rows: [['S1', 1], ['S2', 2], ['S3', 2], ['S4', 1], ['S5', 6]] })),
            note(3, '<code>SELECT sno, pno, COUNT(*) … GROUP BY sno</code> → ERROR: pno must appear in GROUP BY or be used in an aggregate', 'trap'))
        },
        {
          t: 'WHERE filters rows, HAVING filters groups', say: [
            "WHERE and HAVING both filter, but at different moments.",
            "WHERE qty greater than 100 runs first, on single rows. It removes the two shipments of exactly 100.",
            "HAVING COUNT star at least two runs after grouping, on whole groups. Only S3 and S5 still have at least two shipments.",
            "Aggregates are allowed in HAVING, but never in WHERE, because WHERE runs before any group exists."],
          v: col(PRE(L('SELECT sno, COUNT(*) AS n FROM SP'), L('WHERE qty &gt; 100', '1-1:hl'), L('GROUP BY sno'), L('HAVING COUNT(*) &gt;= 2;', '2-2:hl')),
            row(T({ at: 1, cap: 'groups after WHERE', cols: ['sno', 'n'], rows: [['S1', 1], ['S2', 1], ['S3', 2], ['S4', 1], ['S5', 5]], ron: { 0: '2:x', 1: '2:x', 2: '2:ok', 3: '2:x', 4: '2:ok' } }), arrow(2), T({ at: 2, cap: 'result', cols: ['sno', 'n'], rows: [['S3', 2], ['S5', 5]] })))
        },
        {
          t: 'Outer joins and the COUNT trap', say: [
            "An inner join drops suppliers that have no shipments. A LEFT JOIN keeps them, with NULLs on the right side.",
            "Henry, S6, has no shipments, so he appears once, with pno NULL.",
            "Now count shipments per supplier. COUNT star counts Henry's padded row and says one.",
            "COUNT of SP dot pno skips the NULL and correctly says zero. Count a column of the right-hand table."],
          v: col(PRE(L('SELECT S.sno, COUNT(*), COUNT(SP.pno)'), L('FROM S LEFT JOIN SP ON S.sno = SP.sno'), L('GROUP BY S.sno;')),
            row(T({ cap: 'S ⟕ SP (last rows)', cols: ['S.sno', 'SP.pno'], rows: [['S4', 'P6'], ['S5', 'P1'], ['S5', 'P2'], ['S6', null]], ron: { 3: '1:hl' } }), arrow(2),
              T({ at: 2, cols: ['sno', 'COUNT(*)', 'COUNT(SP.pno)'], rows: [['S4', 1, 1], ['S5', 6, 6], ['S6', 1, 0]], con: { '2,1': '2:bad', '2,2': '3:ok' }, cat: { '0,2': 3, '1,2': 3, '2,2': 3 } })))
        },
        {
          t: 'Subqueries: IN, EXISTS and correlation', say: [
            "A subquery is a query inside another query.",
            "With IN, the inner query returns a set. For suppliers who ship part P2, the inner query returns S5, so the answer is Adams.",
            "If you write equals instead of IN, the subquery must return at most one row, or PostgreSQL raises an error at run time.",
            "EXISTS is true when the subquery returns at least one row. When the inner query mentions the outer table, it is correlated: it is evaluated again for every outer row."],
          v: col(A(1, PRE(L('SELECT sname FROM S'), L("WHERE sno IN (SELECT sno FROM SP WHERE pno = 'P2');", '1-1:hl'))),
            note(2, '<code>WHERE sno = (SELECT sno FROM SP …)</code> → error when the subquery returns more than one row', 'trap'),
            A(3, PRE(L('SELECT sname FROM S'), L('WHERE EXISTS (SELECT * FROM SP'), L("               WHERE SP.sno = S.sno AND pno = 'P2');", '3:hl'))))
        },
        {
          t: 'The NOT IN trap', say: [
            "Here is a trap that catches many students.",
            "Suppose the subquery returns S1 and a NULL.",
            "For S2, the test S2 not in S1 and NULL means: S2 is not equal to S1, which is true, and S2 is not equal to NULL, which is UNKNOWN. True and unknown is UNKNOWN.",
            "So no row is ever TRUE, and the whole query returns nothing. NOT EXISTS does not have this problem."],
          v: col(PRE(L('SELECT sno FROM S'), L('WHERE sno NOT IN (SELECT sno FROM X);', '2-2:hl')),
            row(T({ at: 1, cap: 'X', cols: ['sno'], rows: [['S1'], [null]] }), col(note(2, "S2 &lt;&gt; 'S1' → TRUE<br>S2 &lt;&gt; NULL → UNKNOWN<br>TRUE AND UNKNOWN → <b>UNKNOWN</b>"), big(3, 'result: 0 rows'))))
        },
        {
          t: 'Division with double NOT EXISTS', say: [
            "SQL has no division operator. To find the suppliers who supply all parts, rephrase the question.",
            "A supplier qualifies when there is no part that the supplier does not supply.",
            "That becomes two nested NOT EXISTS. The outer one looks for a missing part, and the inner one checks whether this supplier ships that part.",
            "Only Adams, S5, ships all six parts, so Adams is the only answer."],
          v: col(big(1, 'no part p such that there is no shipment (s, p)'), PRE(L('SELECT sname FROM S'), L('WHERE NOT EXISTS (', '2-2:hl'), L('  SELECT * FROM P', '2-2:hl'), L('  WHERE NOT EXISTS (', '2-2:hl'), L('    SELECT * FROM SP', '2-2:hl'), L('    WHERE SP.sno = S.sno'), L('      AND SP.pno = P.pno));')), big(3, '→ ADAMS'))
        },
        {
          t: 'Set operations and changing data', say: [
            "UNION, INTERSECT and EXCEPT combine query results that have the same columns. They remove duplicates unless you add ALL.",
            "INSERT adds rows, UPDATE changes them, and DELETE removes them.",
            "UPDATE and DELETE apply to every row that matches WHERE. Forget the WHERE, and every row in the table is changed or deleted.",
            "Inside a transaction, ROLLBACK undoes these changes and COMMIT makes them permanent."],
          v: col(PRE(L('SELECT city FROM S UNION SELECT city FROM P;      -- no duplicates', '0-0:hl'), L("INSERT INTO S VALUES ('S7', 'PATEL', 20, 'GUELPH');", '1-1:hl'), L("UPDATE SP SET qty = qty * 2 WHERE sno = 'S1';", '1-2:hl'), L('DELETE FROM SP WHERE qty &lt; 150;', '1-1:hl'), L('ROLLBACK;   -- or COMMIT;', '3-3:hl')), note(2, '<code>DELETE FROM SP;</code> deletes every row', 'trap'))
        },
        {
          t: 'Quick check', say: ["Quick check. Why does this query fail: select sno from SP where COUNT star is greater than one, group by sno?"],
          quiz: { q: 'Why does <code>SELECT sno FROM SP WHERE COUNT(*) &gt; 1 GROUP BY sno;</code> fail?', o: ['COUNT needs a column name', 'Aggregates are not allowed in WHERE: WHERE runs before grouping, so use HAVING', 'GROUP BY must come before WHERE', 'sno is ambiguous'], a: 1, why: 'Write <code>GROUP BY sno HAVING COUNT(*) &gt; 1</code>. HAVING runs after the groups exist.' }
        },
        {
          t: 'Recap', say: ["To recap.", "The clauses run in the order FROM, WHERE, GROUP BY, HAVING, SELECT, ORDER BY.", "Comparisons with NULL are UNKNOWN, and aggregates other than COUNT star skip NULLs.", "WHERE filters rows, HAVING filters groups, and SELECT lists only grouping columns and aggregates.", "Use NOT EXISTS rather than NOT IN when NULLs are possible, and use double NOT EXISTS for division."],
          v: RECAP(['FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY', 'NULL comparisons are UNKNOWN · COUNT(*) counts rows, COUNT(col) skips NULL', 'WHERE = rows · HAVING = groups · SELECT only grouped columns + aggregates', 'NOT IN + NULL = no rows · division = NOT EXISTS ( … NOT EXISTS … )'])
        }
      ]
    },

    /* ===================== 4. ER model ===================== */
    {
      id: 'er', ch: 'er', title: 'ER modelling: from requirements to tables', scenes: [
        {
          t: 'Entities and attributes', say: [
            "An ER diagram describes the data before any table exists. In Chen notation, an entity type is drawn as a rectangle.",
            "Attributes are ovals connected to their entity.",
            "A key attribute, whose value is unique for each entity, is underlined. Here every employee has a unique Ssn.",
            "An entity type is the set of similar things, like EMPLOYEE, and each employee is one entity."],
          v: ER(640, 250, [{ k: 'L', a: [320, 125], b: [140, 55], at: 1 }, { k: 'L', a: [320, 125], b: [320, 35], at: 1 }, { k: 'L', a: [320, 125], b: [500, 55], at: 1 }, { k: 'L', a: [320, 125], b: [500, 205], at: 1 }, { k: 'L', a: [320, 125], b: [140, 205], at: 1 },
            { k: 'E', x: 320, y: 125, t: 'EMPLOYEE', at: 0 }, { k: 'K', x: 140, y: 55, t: 'Ssn', at: 1, on: '2-2:hl' }, { k: 'A', x: 320, y: 35, t: 'Name', at: 1 }, { k: 'A', x: 500, y: 55, t: 'Salary', at: 1 }, { k: 'A', x: 500, y: 205, t: 'BirthDate', at: 1 }, { k: 'A', x: 140, y: 205, t: 'Address', at: 1 }])
        },
        {
          t: 'Kinds of attributes', say: [
            "Attributes come in several kinds.",
            "A composite attribute, like Name, is made of smaller parts: first name and last name.",
            "A multivalued attribute, drawn as a double oval, can hold several values, like the locations of a department.",
            "A derived attribute, drawn dashed, is computed from another one: Age comes from BirthDate.",
            "Only atomic values reach the tables later: a composite is split into its parts, and a multivalued attribute gets a table of its own."],
          v: ER(640, 260, [{ k: 'L', a: [200, 150], b: [70, 150] }, { k: 'L', a: [200, 150], b: [200, 80], at: 1 }, { k: 'L', a: [200, 80], b: [115, 28], at: 1 }, { k: 'L', a: [200, 80], b: [285, 28], at: 1 }, { k: 'L', a: [200, 150], b: [95, 230], at: 3 }, { k: 'L', a: [200, 150], b: [300, 230], at: 3 }, { k: 'L', a: [500, 150], b: [500, 62], at: 2 }, { k: 'L', a: [500, 150], b: [520, 232], at: 2 },
            { k: 'E', x: 200, y: 150, t: 'EMPLOYEE' }, { k: 'K', x: 70, y: 150, t: 'Ssn' }, { k: 'A', x: 200, y: 80, t: 'Name', at: 1, on: '1-1:hl' }, { k: 'A', x: 115, y: 28, t: 'Fname', at: 1 }, { k: 'A', x: 285, y: 28, t: 'Lname', at: 1 }, { k: 'A', x: 95, y: 230, t: 'BirthDate', at: 3 }, { k: 'D', x: 300, y: 230, t: 'Age', at: 3, on: '3-3:hl' },
            { k: 'E', x: 500, y: 150, t: 'DEPARTMENT', at: 2 }, { k: 'MV', x: 500, y: 62, t: 'Locations', at: 2, on: '2-2:hl' }, { k: 'K', x: 520, y: 232, t: 'Dnumber', at: 2 }])
        },
        {
          t: 'Relationships and their degree', say: [
            "A relationship type, drawn as a diamond, associates entity types.",
            "WORKS_FOR connects EMPLOYEE and DEPARTMENT. It involves two entity types, so its degree is two: it is binary.",
            "A relationship with three participants is ternary. A relationship can also have attributes of its own, such as the Hours an employee works on a project."],
          v: ER(640, 250, [{ k: 'L', a: [110, 100], b: [320, 100] }, { k: 'L', a: [320, 100], b: [530, 100] }, { k: 'L', a: [320, 100], b: [320, 190], at: 2 },
            { k: 'E', x: 110, y: 100, t: 'EMPLOYEE' }, { k: 'R', x: 320, y: 100, t: 'WORKS_FOR', on: '1-1:hl' }, { k: 'E', x: 530, y: 100, t: 'DEPARTMENT' }, { k: 'T', x: 320, y: 30, t: 'degree 2: binary', at: 1 }, { k: 'A', x: 320, y: 205, t: 'Hours (on WORKS_ON)', at: 2 }])
        },
        {
          t: 'Cardinality ratios', say: [
            "The cardinality ratio says how many entities on the other side an entity can be related to.",
            "One to one: an employee manages at most one department, and each department has one manager.",
            "One to N: read across the diamond. Each employee works for one department, the 1 next to DEPARTMENT, and a department has N employees, the N next to EMPLOYEE.",
            "M to N: an employee works on many projects, and a project has many employees."],
          v: ER(640, 260, [{ k: 'L', a: [95, 45], b: [320, 45], lab: '1', lp: [205, 37], at: 1 }, { k: 'L', a: [320, 45], b: [545, 45], lab: '1', lp: [440, 37], at: 1 }, { k: 'L', a: [95, 130], b: [320, 130], lab: 'N', lp: [205, 122], at: 2 }, { k: 'L', a: [320, 130], b: [545, 130], lab: '1', lp: [440, 122], at: 2 }, { k: 'L', a: [95, 215], b: [320, 215], lab: 'M', lp: [205, 207], at: 3 }, { k: 'L', a: [320, 215], b: [545, 215], lab: 'N', lp: [440, 207], at: 3 },
            { k: 'E', x: 95, y: 45, t: 'EMPLOYEE', at: 1 }, { k: 'R', x: 320, y: 45, t: 'MANAGES', at: 1 }, { k: 'E', x: 545, y: 45, t: 'DEPARTMENT', at: 1 }, { k: 'E', x: 95, y: 130, t: 'EMPLOYEE', at: 2 }, { k: 'R', x: 320, y: 130, t: 'WORKS_FOR', at: 2 }, { k: 'E', x: 545, y: 130, t: 'DEPARTMENT', at: 2 }, { k: 'E', x: 95, y: 215, t: 'EMPLOYEE', at: 3 }, { k: 'R', x: 320, y: 215, t: 'WORKS_ON', at: 3 }, { k: 'E', x: 545, y: 215, t: 'PROJECT', at: 3 }])
        },
        {
          t: 'Participation: total or partial', say: [
            "Participation says whether every entity must take part in the relationship.",
            "Every department must have a manager, so DEPARTMENT participates totally in MANAGES. Total participation is drawn with a double line.",
            "Most employees manage nothing, so EMPLOYEE's participation is partial: a single line.",
            "Total participation is also called existence dependency. In requirements, words like must, every and at least one signal total participation."],
          v: ER(640, 220, [{ k: 'L', a: [110, 95], b: [320, 95], lab: '1', lp: [210, 87], on: '2-2:hl' }, { k: 'L', a: [320, 95], b: [530, 95], lab: '1', lp: [430, 85], total: true, on: '1-1:hl' },
            { k: 'E', x: 110, y: 95, t: 'EMPLOYEE' }, { k: 'R', x: 320, y: 95, t: 'MANAGES' }, { k: 'E', x: 530, y: 95, t: 'DEPARTMENT' }, { k: 'T', x: 210, y: 150, t: 'partial (single line)', at: 2 }, { k: 'T', x: 430, y: 150, t: 'total (double line)', at: 1 }, { k: 'T', x: 320, y: 195, t: 'must / every / at least one ⇒ total', at: 3, cls: 'note strong' }])
        },
        {
          t: 'Weak entity types', say: [
            "Some entities cannot be identified on their own. A dependent of an employee is identified only together with that employee.",
            "DEPENDENT is a weak entity type, drawn as a double rectangle. Its identifying relationship, DEPENDENTS_OF, is a double diamond.",
            "Its partial key, the dependent's name, has a dashed underline. A name is unique only among the dependents of one employee.",
            "The full key of a dependent is the owner's key plus the partial key: Ssn and Name. A weak entity always participates totally in its identifying relationship."],
          v: ER(680, 250, [{ k: 'L', a: [100, 110], b: [100, 35] }, { k: 'L', a: [100, 110], b: [330, 110], lab: '1', lp: [190, 102], at: 1 }, { k: 'L', a: [330, 110], b: [560, 110], lab: 'N', lp: [470, 100], total: true, at: 1, on: '3-3:hl' }, { k: 'L', a: [560, 110], b: [560, 200], at: 2 }, { k: 'L', a: [560, 110], b: [560, 35], at: 2 },
            { k: 'E', x: 100, y: 110, t: 'EMPLOYEE' }, { k: 'K', x: 100, y: 35, t: 'Ssn', on: '3-3:hl' }, { k: 'IR', x: 330, y: 110, t: 'DEPENDENTS_OF', at: 1 }, { k: 'W', x: 560, y: 110, t: 'DEPENDENT', at: 1 }, { k: 'P', x: 560, y: 200, t: 'Name', at: 2, on: '2-3:hl' }, { k: 'A', x: 560, y: 35, t: 'BirthDate', at: 2 }, { k: 'T', x: 330, y: 215, t: 'key of DEPENDENT = (Ssn, Name)', at: 3, cls: 'note strong' }])
        },
        {
          t: 'From requirements to a diagram', say: [
            "In design questions, you turn a paragraph of requirements into a diagram.",
            "Nouns that have data of their own become entity types.",
            "Nouns that describe something become attributes, and verbs become relationships.",
            "Words like each, one and many give the cardinality ratio, and must or every gives total participation.",
            "Write down any assumption you make. A reasonable assumption that you state earns credit."],
          v: col(`<p class="preq">Each <span data-on="1:ent">department</span> has a unique <span data-on="2:att">number</span> and a <span data-on="2:att">name</span>. A department <span data-on="2:relw">employs</span> <span data-on="3:card">many</span> <span data-on="1:ent">employees</span>, and <span data-on="3:tot">every</span> employee works for <span data-on="3:card">exactly one</span> department.</p>`,
            row(A(1, chip('entity', 'ent')), A(2, chip('attribute', 'att') + chip('relationship', 'relw')), A(3, chip('ratio', 'card') + chip('participation', 'tot'))),
            note(3, 'EMPLOYEE (N, total) — WORKS_FOR — (1) DEPARTMENT'), note(4, 'state your assumptions', 'trap'))
        },
        {
          t: 'Mapping, steps 1 and 2: entities', say: [
            "Converting an ER diagram to relations follows a seven-step algorithm.",
            "Step one: each strong entity type becomes a relation with its simple attributes. A composite contributes only its parts, and the key becomes the primary key.",
            "Step two: each weak entity type becomes a relation that includes its owner's primary key as a foreign key. Its primary key is the owner's key plus the partial key."],
          v: col(A(1, SC('EMPLOYEE', [['Ssn', 'pk'], ['Fname'], ['Lname'], ['BirthDate'], ['Salary']]) + '<small>Name was composite: only Fname and Lname are stored</small>'), A(2, SC('DEPENDENT', [['Essn', 'pk fk'], ['Name', 'pk'], ['BirthDate']]) + '<small>Essn → EMPLOYEE(Ssn); key = owner key + partial key</small>'))
        },
        {
          t: 'Steps 3 to 5: binary relationships', say: [
            "Binary relationships are mapped by deciding where the foreign key goes.",
            "One to one: put a foreign key in one of the two relations, preferably the side with total participation. DEPARTMENT gets Mgr_ssn.",
            "One to N: put the foreign key on the N side. Each employee works for one department, so EMPLOYEE gets Dno.",
            "M to N: create a new relation holding both primary keys as foreign keys. Together they form its primary key, plus any relationship attributes, like Hours."],
          v: col(A(1, SC('DEPARTMENT', [['Dnumber', 'pk'], ['Dname'], ['Mgr_ssn', 'fk']]) + '<small>1:1 MANAGES → FK on the total side</small>'), A(2, SC('EMPLOYEE', [['Ssn', 'pk'], ['Fname'], ['Lname'], ['Dno', 'fk']]) + '<small>1:N WORKS_FOR → FK on the N side</small>'), A(3, SC('WORKS_ON', [['Essn', 'pk fk'], ['Pno', 'pk fk'], ['Hours']]) + '<small>M:N → new relation</small>'))
        },
        {
          t: 'Steps 6 and 7', say: [
            "Step six: a multivalued attribute becomes a new relation, holding the owner's key and the attribute. Both together form the primary key.",
            "So department locations become DEPT_LOCATIONS, with Dnumber and Dlocation.",
            "Step seven: a relationship of degree three or more becomes a new relation, with the primary keys of all participants as foreign keys."],
          v: col(A(1, SC('DEPT_LOCATIONS', [['Dnumber', 'pk fk'], ['Dlocation', 'pk']])), A(2, SC('SUPPLY', [['Sname', 'pk fk'], ['Proj_name', 'pk fk'], ['Part_no', 'pk fk'], ['Quantity']]) + '<small>ternary SUPPLY between SUPPLIER, PROJECT, PART</small>'))
        },
        {
          t: 'Reverse: tables back to ER', say: [
            "Exams also ask the reverse: given tables, draw the ER diagram.",
            "A primary key made of two foreign keys means an M to N relationship. The other columns are relationship attributes.",
            "A primary key made of a foreign key plus the table's own attribute means a weak entity, owned by the referenced table.",
            "A foreign key that is not part of the key means a one to N relationship, or one to one if it is also UNIQUE."],
          v: T({ cols: ['pattern in the tables', 'ER construct'], rows: [['PK = (FK1, FK2)', 'M:N relationship'], ['PK = (FK, own attribute)', 'weak entity + identifying relationship'], ['FK outside the key', '1:N relationship (1:1 if UNIQUE)']], rat: [1, 2, 3] })
        },
        {
          t: 'Quick check', say: ["Quick check. WORKS_ON is an M to N relationship between EMPLOYEE and PROJECT, with the attribute Hours. How is it mapped?"],
          quiz: { q: 'WORKS_ON is an M:N relationship between EMPLOYEE and PROJECT with attribute Hours. How is it mapped?', o: ['Add Pno and Hours to EMPLOYEE', 'Add Essn and Hours to PROJECT', 'New relation WORKS_ON(Essn, Pno, Hours) with primary key (Essn, Pno)', 'New relation WORKS_ON(Essn, Pno, Hours) with primary key Hours'], a: 2, why: 'Step 5: an M:N relationship becomes its own relation. Both foreign keys together form the key; Hours describes the pair.' }
        },
        {
          t: 'Recap', say: ["To recap.", "Rectangles are entities, ovals are attributes, diamonds are relationships, and doubles mean weak, multivalued or total.", "Cardinality ratio and participation come from words like each, many and must.", "Map with seven steps: entities, weak entities, then one to one, one to N and M to N, multivalued attributes, and n-ary relationships.", "In reverse, the shape of the primary key tells you what each table was."],
          v: RECAP(['□ entity · ⬭ attribute · ◇ relationship · double = weak / multivalued / total', 'each / many → ratio · must / every → total participation', '1 strong · 2 weak · 3 1:1 · 4 1:N (FK on N) · 5 M:N (new) · 6 multivalued · 7 n-ary', 'reverse: PK of two FKs = M:N · FK + own = weak · other FK = 1:N'])
        }
      ]
    },

    /* ===================== 5. Normalization ===================== */
    {
      id: 'norm', ch: 'norm', title: 'Normalization: FDs to BCNF and 4NF', scenes: [
        {
          t: 'Why normalize: anomalies', say: [
            "FIRST stores suppliers and their shipments in one relation, with primary key S number and P number.",
            "The city of S1 is repeated in every one of its shipments. That redundancy causes three anomalies.",
            "Update anomaly: moving S1 to another city means changing many rows, and missing one leaves the data inconsistent.",
            "Insertion anomaly: a new supplier with no shipments cannot be inserted, because P number is part of the key and cannot be NULL.",
            "Deletion anomaly: deleting S3's only shipment also deletes the fact that S3 is in Guelph."],
          v: col(T({ cap: 'FIRST', cols: ['S#', 'STATUS', 'CITY', 'P#', 'QTY'], pk: ['S#', 'P#'], rows: FIRST, con: { '0,2': '1-2:hl', '1,2': '1-2:hl', '2,2': '1-2:hl' }, ron: { 5: '4-4:bad' } }),
            row(card(2, 'Update', 'change S1’s city in 3 rows'), card(3, 'Insert', 'new S6 with no parts? P# would be NULL'), card(4, 'Delete', 'S3’s city disappears with its last shipment')))
        },
        {
          t: 'Functional dependencies', say: [
            "A functional dependency, X determines Y, means: whenever two tuples agree on X, they agree on Y.",
            "S number determines CITY: every row for S1 says London.",
            "CITY does not determine S number, because London belongs to both S1 and S4.",
            "Like a key, an FD is a rule about all legal instances. Data can show that an FD does not hold, but never prove that it does."],
          v: row(T({ cap: 'FIRST', cols: ['S#', 'CITY', 'P#'], rows: FIRST.map(r => [r[0], r[2], r[3]]), ron: { 0: '1-1:hl', 1: '1-1:hl', 2: '1-1:hl', 6: '2-2:bad' }, con: { '0,1': '2-2:bad' } }), col(big(1, 'S# → CITY ✓'), big(2, 'CITY → S# ✗'), note(3, 'an instance can only disprove an FD', 'trap')))
        },
        {
          t: 'Closure and candidate keys', say: [
            "Given a set of FDs, the closure of X, written X plus, is every attribute that X determines.",
            "Start with X, and keep adding the right side of any FD whose left side is already inside.",
            "For FIRST, the FDs are: S number determines CITY, CITY determines STATUS, and S number with P number determines QTY.",
            "Start from S number and P number. S number gives CITY.",
            "CITY gives STATUS.",
            "The pair gives QTY, so the closure contains every attribute.",
            "So S number with P number is a superkey, and since neither part alone determines everything, it is a candidate key."],
          v: col(A(2, 'S# → CITY &nbsp;·&nbsp; CITY → STATUS &nbsp;·&nbsp; (S#, P#) → QTY', 'pfd'), A(3, `<span>{S#, P#}</span><span data-at="3">+ CITY</span><span data-at="4">+ STATUS</span><span data-at="5">+ QTY</span>`, 'pclos'), big(6, '(S#, P#)<sup>+</sup> = all attributes ⇒ candidate key'))
        },
        {
          t: 'Full, partial and transitive', say: [
            "Three kinds of dependency drive the normal forms.",
            "Full: QTY depends on the whole key, S number and P number, and on neither part alone.",
            "Partial: CITY depends on the key, but only through part of it, S number.",
            "Transitive: S number determines CITY, and CITY determines STATUS, so STATUS depends on the key through a non-key attribute."],
          v: col(card(1, 'Full', '(S#, P#) → QTY', 'ok'), card(2, 'Partial (non-full)', 'S# → CITY: part of the key decides', 'bad'), card(3, 'Transitive', 'S# → CITY → STATUS', 'warn'))
        },
        {
          t: 'Second normal form', say: [
            "A relation is in second normal form when it is in first normal form, and every non-key attribute depends fully on the primary key: no partial dependencies.",
            "FIRST breaks this: CITY and STATUS depend on S number alone.",
            "Fix it by moving the partial dependency into its own relation: SECOND, with S number, STATUS and CITY, and SP, with S number, P number and QTY.",
            "A relation whose primary key is a single attribute cannot have a partial dependency, so it is automatically in 2NF."],
          v: col(row(A(0, SC('FIRST', [['S#', 'pk'], ['STATUS'], ['CITY'], ['P#', 'pk'], ['QTY']]), '', '1-1:bad'), arrow(2), col(A(2, SC('SECOND', [['S#', 'pk'], ['STATUS'], ['CITY']])), A(2, SC('SP', [['S#', 'pk fk'], ['P#', 'pk'], ['QTY']])))), note(3, 'single-attribute primary key ⇒ automatically 2NF'))
        },
        {
          t: 'Third normal form', say: [
            "Third normal form adds: no transitive dependencies. No non-key attribute may depend on another non-key attribute.",
            "SECOND still has S number determines CITY, which determines STATUS.",
            "Split it on CITY: SC, with S number and CITY, and CS, with CITY and STATUS. Now the status of each city is stored once.",
            "A handy summary: every non-key attribute depends on the key, the whole key, and nothing but the key."],
          v: col(row(A(1, SC('SECOND', [['S#', 'pk'], ['STATUS'], ['CITY']]), '', '1-1:bad'), arrow(2), col(A(2, SC('SC', [['S#', 'pk'], ['CITY', 'fk']])), A(2, SC('CS', [['CITY', 'pk'], ['STATUS']])))), big(3, 'the key, the whole key, and nothing but the key'))
        },
        {
          t: 'Boyce–Codd normal form', say: [
            "Boyce-Codd normal form is stricter: every determinant must be a candidate key.",
            "TEACH, with Student, Course and Instructor, has the key Student and Course. Each instructor teaches only one course, so Instructor determines Course.",
            "That is allowed in 3NF, because Course is part of the key. But Instructor is a determinant that is not a candidate key, so TEACH is not in BCNF.",
            "Splitting into Student with Instructor, and Instructor with Course, reaches BCNF and is non-loss. But the FD Student and Course determines Instructor can no longer be checked in one table: BCNF may not preserve every dependency."],
          v: col(A(0, SC('TEACH', [['Student', 'pk'], ['Course', 'pk'], ['Instructor']])), A(1, '(Student, Course) → Instructor &nbsp;·&nbsp; Instructor → Course', 'pfd'), note(2, 'Instructor is a determinant but not a candidate key ⇒ 3NF, not BCNF', 'bad'), A(3, row(SC('SI', [['Student', 'pk'], ['Instructor', 'pk']]), SC('IC', [['Instructor', 'pk'], ['Course']])) + '<small>BCNF, non-loss, but (Student, Course) → Instructor is not preserved</small>'))
        },
        {
          t: 'Non-loss decomposition', say: [
            "A decomposition is non-loss when joining the pieces gives back exactly the original relation.",
            "Here R, with A, B and C, is split on B, but B is not a key of either piece.",
            "Joining them back pairs a1 with c2, and a2 with c1. These spurious tuples were never in R, so information was lost: we can no longer tell which rows are real.",
            "Rissanen's rule: split so that the common attributes form a candidate key of at least one piece, and so that every FD can still be checked inside one piece."],
          v: col(row(T({ cap: 'R', cols: ['A', 'B', 'C'], rows: [['a1', 'b1', 'c1'], ['a2', 'b1', 'c2']] }), arrow(1), col(T({ at: 1, cap: 'R1', cols: ['A', 'B'], rows: [['a1', 'b1'], ['a2', 'b1']] }), T({ at: 1, cap: 'R2', cols: ['B', 'C'], rows: [['b1', 'c1'], ['b1', 'c2']] })), arrow(2),
            T({ at: 2, cap: 'R1 ⋈ R2', cols: ['A', 'B', 'C'], rows: [['a1', 'b1', 'c1'], ['a1', 'b1', 'c2'], ['a2', 'b1', 'c1'], ['a2', 'b1', 'c2']], ron: { 1: '2:bad', 2: '2:bad' } })),
            note(3, 'common attributes = candidate key of one side ⇒ non-loss · every FD checkable ⇒ dependency-preserving', 'ok'))
        },
        {
          t: 'Multivalued dependencies and 4NF', say: [
            "One more case. SCH stores each student's courses and hobbies, and the two have nothing to do with each other.",
            "To stay consistent, every course must be paired with every hobby. Jin takes two courses and has two hobbies, which takes four rows.",
            "This is a multivalued dependency: Student multi-determines Course, independently of Hobby.",
            "SCH is all key, so it is in BCNF, yet adding one hobby costs one row per course. Fourth normal form removes the MVD: split into SC, with Student and Course, and SH, with Student and Hobby."],
          v: row(T({ cap: 'SCH', cols: ['Student', 'Course', 'Hobby'], pk: ['Student', 'Course', 'Hobby'], rows: [['Jin', 'DBMS', 'Tennis'], ['Jin', 'DBMS', 'Cooking'], ['Jin', 'OS', 'Tennis'], ['Jin', 'OS', 'Cooking']], ron: { 0: '1-1:hl', 1: '1-1:hl', 2: '1-1:hl', 3: '1-1:hl' } }),
            col(big(2, 'Student →→ Course | Hobby'), A(3, row(T({ cap: 'SC', cols: ['Student', 'Course'], rows: [['Jin', 'DBMS'], ['Jin', 'OS']] }), T({ cap: 'SH', cols: ['Student', 'Hobby'], rows: [['Jin', 'Tennis'], ['Jin', 'Cooking']] })))))
        },
        {
          t: 'Quick check', say: ["Quick check. R, with A, B, C and D, has primary key A and B. A and B determine C, and B determines D. What is the highest normal form of R?"],
          quiz: { q: 'R(A, B, C, D) has primary key (A, B) and FDs (A, B) → C and B → D. What is its highest normal form?', o: ['1NF', '2NF', '3NF', 'BCNF'], a: 0, why: 'D depends on B, only part of the key. That partial dependency breaks 2NF, so R is only in 1NF. Fix: R1(<u>A, B</u>, C) and R2(<u>B</u>, D).' }
        },
        {
          t: 'Recap: the exam method', say: ["The exam method, in order.", "One: find the candidate keys with attribute closures.", "Two: classify every FD as full, partial or transitive.", "Three: name the highest normal form. A partial dependency breaks 2NF, a transitive one breaks 3NF, and a determinant that is not a candidate key breaks BCNF.", "Four: decompose, then show that it is non-loss and say whether every dependency is preserved."],
          v: RECAP(['find candidate keys with X⁺', 'classify FDs: full · partial · transitive', 'partial ⇒ not 2NF · transitive ⇒ not 3NF · non-key determinant ⇒ not BCNF · MVD ⇒ not 4NF', 'decompose · non-loss (common attrs = key of one side) · dependencies preserved?'])
        }
      ]
    },

    /* ===================== 6. DDL & constraints ===================== */
    {
      id: 'ddl', ch: 'ddl', title: 'DDL and constraints', scenes: [
        {
          t: 'DDL defines the structure', say: [
            "The data definition language creates and changes the structure of the database: tables, their columns and their constraints.",
            "Each column gets a data type, such as INTEGER, NUMERIC, VARCHAR or DATE.",
            "A constraint can be written next to one column, or at the end as a table constraint. A composite primary key must be a table constraint.",
            "The review said DDL is conceptual on this exam: know what each constraint does, not the exact syntax."],
          v: col(PRE(L('CREATE TABLE Membership ('), L('  studentID INTEGER REFERENCES Student,', '2-2:hl'), L('  clubID    INTEGER,', '1-1:hl'), L('  joinDate  DATE NOT NULL,', '1-2:hl'), L("  role      VARCHAR(10) CHECK (role IN ('Member', 'Executive')),", '2-2:hl'), L('  PRIMARY KEY (studentID, clubID),', '2-2:hl'), L('  FOREIGN KEY (clubID) REFERENCES Club (clubID)', '2-2:hl'), L(');')), note(3, 'conceptual only: no memorizing syntax', 'ok'))
        },
        {
          t: 'What each constraint enforces', say: [
            "PRIMARY KEY means unique and not null, so it enforces both the key constraint and entity integrity.",
            "UNIQUE declares an alternate key. Unlike a primary key, it allows NULLs.",
            "NOT NULL makes a value required, and CHECK enforces a condition on each row.",
            "FOREIGN KEY with REFERENCES enforces referential integrity: the value must exist in the parent table, or be NULL."],
          v: T({ cols: ['constraint', 'enforces'], rows: [['PRIMARY KEY', 'unique + not null (key + entity integrity)'], ['UNIQUE', 'alternate key, NULL allowed'], ['NOT NULL', 'value required'], ['CHECK (condition)', 'rule on each row'], ['FOREIGN KEY … REFERENCES', 'referential integrity']], rat: [0, 1, 2, 2, 3] })
        },
        {
          t: 'Referential actions', say: [
            "What happens when someone deletes a parent row that child rows still reference?",
            "By default, PostgreSQL rejects the delete. That is NO ACTION, or RESTRICT.",
            "With ON DELETE CASCADE, deleting the parent also deletes the child rows.",
            "With ON DELETE SET NULL, the child rows stay, but their foreign key becomes NULL. The same choices exist for ON UPDATE."],
          v: row(T({ cap: 'Club (parent)', cols: ['clubID', 'name'], rows: [[1, 'Chess'], [2, 'Drama']], ron: { 0: '0-3:hl' } }),
            col(note(1, '<code>DELETE FROM Club WHERE clubID = 1</code> → <b>ERROR</b> (default)', 'bad'), row(T({ at: 2, cap: 'ON DELETE CASCADE', cols: ['studentID', 'clubID'], rows: [[11, 1], [12, 1], [13, 2]], ron: { 0: '2:x', 1: '2:x' } }), T({ at: 3, cap: 'ON DELETE SET NULL', cols: ['studentID', 'clubID'], rows: [[11, null], [12, null], [13, 2]] }))))
        },
        {
          t: 'Copy, alter, drop, truncate', say: [
            "CREATE TABLE AS copies the columns and rows of a query result, but not the keys or any other constraint.",
            "ALTER TABLE adds or drops columns and constraints. A new column starts as NULL in every existing row.",
            "DROP TABLE removes the table itself. PostgreSQL refuses by default if a foreign key depends on it, and CASCADE also drops those dependent constraints.",
            "TRUNCATE removes all rows but keeps the table, and DELETE removes the rows that match WHERE."],
          v: T({ cols: ['statement', 'effect'], rows: [['CREATE TABLE T2 AS SELECT …', 'rows and columns, no constraints'], ['ALTER TABLE … ADD COLUMN', 'new column is NULL everywhere'], ['DROP TABLE … [CASCADE]', 'table gone; RESTRICT is the default'], ['TRUNCATE / DELETE', 'all rows / matching rows; table stays']], rat: [0, 1, 2, 3] })
        },
        {
          t: 'When a constraint is not enough', say: [
            "Declarative constraints are checked by the DBMS on every insert, update and delete, for every application. Use them whenever they can express the rule.",
            "Some rules cannot be written with PRIMARY KEY, FOREIGN KEY or CHECK, because they involve other rows or other tables. For example: a club's president must be one of its members.",
            "Rules like that need a trigger, which is the next lesson."],
          v: col(card(0, 'Prefer constraints', 'simple, fast, visible in the schema, enforced for every program', 'ok'), card(1, 'Cross-row or cross-table rule', 'president must be a member → trigger (or a composite foreign key)', 'warn'), note(2, 'next: triggers and functions'))
        },
        {
          t: 'Quick check', say: ["Quick check. T1 has a primary key. We run CREATE TABLE T2 AS SELECT star FROM T1. What does T2 get?"],
          quiz: { q: '<code>CREATE TABLE T2 AS SELECT * FROM T1;</code> T1 has a primary key. What does T2 get?', o: ['Columns, rows and the primary key', 'Columns and rows, but no primary key or other constraints', 'Only the columns, no rows', 'Nothing until T1 is committed'], a: 1, why: 'CREATE TABLE AS copies the structure and data of the query result, not the constraints. Add <code>WHERE 1 = 2</code> to copy only the structure.' }
        },
        {
          t: 'Recap', say: ["To recap.", "PRIMARY KEY is unique and not null, UNIQUE allows NULL, CHECK tests each row, and FOREIGN KEY enforces referential integrity.", "Deleting a referenced parent is rejected by default, or handled by CASCADE or SET NULL.", "CREATE TABLE AS copies data without constraints, and DROP is RESTRICT unless you say CASCADE."],
          v: RECAP(['PK = unique + not null · UNIQUE allows NULL · CHECK per row · FK = referential integrity', 'parent delete: rejected by default · CASCADE · SET NULL', 'CREATE TABLE AS: no constraints · DROP: RESTRICT unless CASCADE'])
        }
      ]
    },

    /* ===================== 7. Triggers & functions ===================== */
    {
      id: 'trig', ch: 'trig', title: 'Triggers and stored functions', scenes: [
        {
          t: 'Event, condition, action', say: [
            "A trigger is an action that the DBMS runs automatically when a specified event happens on a table. Nobody calls it directly.",
            "It has three parts: the event, such as INSERT, UPDATE or DELETE; an optional condition; and the action, which executes a function.",
            "Triggers are used for audit logs, for keeping related data in step, and for business rules that constraints cannot express."],
          v: col(row(card(1, 'Event', 'INSERT · UPDATE · DELETE'), arrow(1), card(1, 'Condition', 'optional WHEN (…)'), arrow(1), card(1, 'Action', 'EXECUTE FUNCTION f()')), note(2, 'uses: audit logs · derived data · cross-table business rules'))
        },
        {
          t: 'Timing and granularity', say: [
            "A trigger fires BEFORE or AFTER its event. INSTEAD OF is used on views.",
            "A BEFORE trigger can check or change the new row before it is written. An AFTER trigger reacts once the change has succeeded, which suits logging.",
            "FOR EACH ROW fires once per affected row. FOR EACH STATEMENT fires once per statement, even when the statement affects zero rows."],
          v: T({ cols: ['choice', 'meaning'], rows: [['BEFORE', 'check or modify NEW before it is written'], ['AFTER', 'react after success, e.g. logging'], ['FOR EACH ROW', 'once per affected row'], ['FOR EACH STATEMENT', 'once per statement, even for 0 rows']], rat: [0, 0, 2, 2], ron: { 0: '1-1:hl', 1: '1-1:hl', 3: '2-2:hl' } })
        },
        {
          t: 'NEW and OLD', say: [
            "Inside a row-level trigger, two records describe the row.",
            "NEW is the row after the change. It exists for INSERT and UPDATE.",
            "OLD is the row before the change. It exists for UPDATE and DELETE.",
            "So an INSERT has no OLD, and a DELETE has no NEW."],
          v: T({ cols: ['event', 'OLD', 'NEW'], rows: [['INSERT', '—', 'the new row'], ['UPDATE', 'row before', 'row after'], ['DELETE', 'the deleted row', '—']], con: { '0,2': '1-1:hl', '1,2': '1-1:hl', '1,1': '2-2:hl', '2,1': '2-2:hl', '0,1': '3:bad', '2,2': '3:bad' } })
        },
        {
          t: 'Two steps in PostgreSQL', say: [
            "PostgreSQL creates a trigger in two steps.",
            "First, a trigger function. It takes no ordinary parameters, and it RETURNS TRIGGER.",
            "Second, the trigger itself, which names the table, the timing, the event, the granularity, and the function to execute.",
            "So a trigger cannot exist before its function, and dropping the trigger leaves the function in place."],
          v: col(row(PRE(L('CREATE FUNCTION log_supplier()', '1-1:hl'), L('RETURNS TRIGGER', '1-1:hl'), L('LANGUAGE plpgsql AS $$'), L('BEGIN'), L('  INSERT INTO log_transaction'), L('    VALUES (NEW.sno, CURRENT_DATE);'), L('  RETURN NEW;'), L('END; $$;')), A(2, PRE(L('CREATE TRIGGER log_supplier_insert'), L('AFTER INSERT ON S'), L('FOR EACH ROW'), L('EXECUTE FUNCTION log_supplier();')))), note(3, 'function first · DROP TRIGGER keeps the function', 'trap'))
        },
        {
          t: 'Enforcing a rule with a trigger', say: [
            "Here is a rule that CHECK cannot express, because it needs another table: suppliers in Athens may not ship more than 500 units.",
            "A BEFORE row trigger on SP looks up the city of the supplier NEW dot sno.",
            "If the rule is broken, RAISE EXCEPTION aborts the statement, so the row is never written.",
            "Otherwise the function returns NEW and the insert goes ahead. Returning NULL from a BEFORE row trigger would silently skip the row."],
          v: PRE(L('CREATE FUNCTION check_athens() RETURNS TRIGGER'), L('LANGUAGE plpgsql AS $$'), L('DECLARE c VARCHAR(10);'), L('BEGIN'), L('  SELECT city INTO c FROM S WHERE sno = NEW.sno;', '1-1:hl'), L("  IF c = 'ATHENS' AND NEW.qty &gt; 500 THEN", '2-2:hl'), L("    RAISE EXCEPTION 'Athens limit is 500';", '2-2:hl'), L('  END IF;'), L('  RETURN NEW;', '3-3:hl'), L('END; $$;'), L(''), L('CREATE TRIGGER athens_limit', '1-1:hl'), L('BEFORE INSERT OR UPDATE ON SP', '1-1:hl'), L('FOR EACH ROW EXECUTE FUNCTION check_athens();'))
        },
        {
          t: 'Functions, parameters and cursors', say: [
            "Assignment two also used ordinary functions. A function can take parameters, like find max qty of a supplier number, and return a value.",
            "Inside, the parameter is bound as a value, so user input can never change the SQL itself. That is also the defence against SQL injection.",
            "A cursor lets a function walk through a query result one row at a time, for example to build a running total."],
          v: col(PRE(L('CREATE FUNCTION find_max_qty(p_sno VARCHAR)', '0-0:hl'), L('RETURNS INTEGER LANGUAGE plpgsql AS $$'), L('DECLARE m INTEGER;'), L('BEGIN'), L('  SELECT MAX(qty) INTO m FROM SP WHERE sno = p_sno;', '1-1:hl'), L('  RETURN m;'), L('END; $$;'), L(''), L("SELECT find_max_qty('S5');    -- 800")), note(2, 'cursor: OPEN → FETCH one row at a time → CLOSE'))
        },
        {
          t: 'Quick check', say: ["Quick check. A row-level trigger fires on DELETE. Which record can its function use?"],
          quiz: { q: 'A row-level trigger fires on DELETE. Which record can its function use?', o: ['NEW only', 'OLD only', 'Both NEW and OLD', 'Neither'], a: 1, why: 'A deleted row has a before-image (OLD) but no after-image, so NEW is not available.' }
        },
        {
          t: 'Recap', say: ["To recap.", "A trigger is event, condition, action, and it runs automatically.", "BEFORE can change or reject the row, AFTER suits logging; row-level fires per row, statement-level once.", "NEW exists for INSERT and UPDATE, and OLD for UPDATE and DELETE.", "In PostgreSQL, create the trigger function first, then the trigger."],
          v: RECAP(['trigger = event + condition + action, automatic', 'BEFORE: check / modify · AFTER: log · ROW vs STATEMENT', 'NEW: INSERT, UPDATE · OLD: UPDATE, DELETE', 'function (RETURNS TRIGGER) first, then CREATE TRIGGER'])
        }
      ]
    },

    /* ===================== 8. Transactions ===================== */
    {
      id: 'txn', ch: 'txn', title: 'Transactions, serializability and locking', scenes: [
        {
          t: 'What a transaction is', say: [
            "A transaction is a logical unit of work: a sequence of reads and writes that must happen completely or not at all.",
            "Read X copies data item X from the database into a program variable. Write X copies the variable back, into the buffer in memory.",
            "The changed page reaches the disk later. Until COMMIT, the change is not permanent, and ROLLBACK can still undo it.",
            "Transactions exist for two reasons: many users at once, which is concurrency, and failures, which is recovery."],
          v: col(PRE(L('BEGIN;'), L('read(A);  A := A − 50;  write(A);', '1-1:hl'), L('read(B);  B := B + 50;  write(B);', '1-1:hl'), L('COMMIT;', '2-2:hl')), row(card(1, 'disk', 'A = 1000'), arrow(1, '⇄'), card(1, 'buffer (memory)', 'A = 950')), note(2, 'write(X) ≠ on disk ≠ committed', 'trap'), note(3, 'two reasons: concurrency and recovery')),
        },
        {
          t: 'ACID', say: [
            "Every transaction should have four properties: ACID.",
            "Atomicity: all or nothing. If a transfer fails halfway, the money taken from A is put back. The recovery manager does this with UNDO.",
            "Consistency: a correct transaction moves the database from one consistent state to another, for example A plus B stays the same. That is up to the programmer and the integrity constraints.",
            "Isolation: concurrent transactions do not interfere, so the result is as if they ran one at a time. Concurrency control, such as two-phase locking, provides it.",
            "Durability: once committed, a change survives any later failure. The recovery manager uses the log to REDO it."],
          v: `<div class="pgrid4">${card(1, 'A · Atomicity', 'all or nothing → UNDO')}${card(2, 'C · Consistency', 'valid state to valid state → programmer + constraints')}${card(3, 'I · Isolation', 'no interference → locking, 2PL')}${card(4, 'D · Durability', 'survives crashes → log, REDO')}</div>`
        },
        {
          t: 'Lost update', say: [
            "Now, what goes wrong without control. X starts at 100.",
            "T2 reads X, 100. Then T1 reads X, also 100.",
            "T2 adds 120 and writes 220.",
            "T1 subtracts 50 from its stale copy and writes 50, overwriting T2's update.",
            "Any serial order would give 170. T2's update is lost. This is a write-write conflict: the lost update problem."],
          v: row(SCH(2, [[2, 'read(X) → 100', 1], [1, 'read(X) → 100', 1], [2, 'X := X + 120', 2], [2, 'write(X) → <b>220</b>', 2], [1, 'X := X − 50', 3], [1, 'write(X) → <b>50</b>', 3, '3:bad']]), col(big(4, 'final X = 50, but serial gives 170'), note(4, 'lost update (write–write)', 'bad')))
        },
        {
          t: 'Dirty read', say: [
            "A dirty read happens when a transaction reads a value that another transaction wrote but has not committed.",
            "T1 writes X equals 80. T2 reads that 80 and uses it.",
            "Then T1 fails and rolls back, so X returns to its old value. T2 has used a value that never officially existed.",
            "This is a write-read conflict, also called the temporary update problem."],
          v: row(SCH(2, [[1, 'write(X) → 80', 1], [2, 'read(X) → 80', 1, '1:hl'], [1, '<b>ROLLBACK</b>: X back to 100', 2, '2:bad'], [2, 'uses 80 …', 2]]), note(3, 'dirty read (write–read)', 'bad'))
        },
        {
          t: 'Unrepeatable reads and phantoms', say: [
            "In an unrepeatable read, T1 reads X twice and gets two different values, because T2 changed X in between. That is a read-write conflict.",
            "A phantom is similar, but for sets of rows. T1 runs the same query twice, and the second time it sees a row that T2 inserted, or misses one that T2 deleted.",
            "All four problems are interference between transactions, so they all break isolation."],
          v: col(row(SCH(2, [[1, 'read(X) → 10'], [2, 'write(X) → 20; COMMIT'], [1, 'read(X) → 20 ?!', null, '0-0:hl']]), A(1, PRE(L('T1: SELECT COUNT(*) FROM SP;   -- 12'), L("T2: INSERT INTO SP VALUES ('S6', 'P1', 50); COMMIT;"), L('T1: SELECT COUNT(*) FROM SP;   -- 13: a phantom', '1:hl')))), note(2, 'lost update · dirty read · unrepeatable read · phantom ⇒ isolation'))
        },
        {
          t: 'Serial and serializable schedules', say: [
            "A schedule is an ordering of the operations of several transactions that keeps each transaction's own order.",
            "A serial schedule runs one transaction completely, then the next. It is always correct, but it allows no concurrency.",
            "A serializable schedule interleaves the operations, yet it is equivalent to some serial schedule. That is the goal: the speed of interleaving with the correctness of serial execution."],
          v: row(SCH(2, [[1, 'r(X)'], [1, 'w(X)'], [2, 'r(X)'], [2, 'w(X)']], { at: 1 }) + A(1, '<small>serial: T1 then T2</small>'), SCH(2, [[1, 'r(X)'], [1, 'w(X)'], [2, 'r(X)'], [1, 'r(Y)'], [2, 'w(X)'], [1, 'w(Y)']], { at: 2 }) + A(2, '<small>interleaved, equivalent to T1 then T2</small>'))
        },
        {
          t: 'Conflicting operations', say: [
            "To test serializability, we look at conflicts. Two operations conflict when three things all hold.",
            "They belong to different transactions.",
            "They access the same data item.",
            "And at least one of them is a write. So read-write, write-read and write-write pairs conflict, but two reads never do.",
            "Swapping two neighbouring operations that do not conflict never changes the result. Swapping a conflicting pair can."],
          v: col(row(card(1, '1', 'different transactions'), card(2, '2', 'same data item'), card(3, '3', 'at least one write')), A(3, chip('r1(X) w2(X) ✓', 'ok') + chip('w1(X) r2(X) ✓', 'ok') + chip('w1(X) w2(X) ✓', 'ok') + chip('r1(X) r2(X) ✗', 'bad') + chip('w1(X) w2(Y) ✗', 'bad') + chip('r1(X) w1(X) ✗', 'bad'), 'pchips'))
        },
        {
          t: 'The precedence graph', say: [
            "The precedence graph tests conflict serializability. Draw one node per transaction.",
            "For each conflicting pair, draw an edge from the transaction whose operation comes first.",
            "In this schedule from Quiz 10, T1 writes X before T2 reads it: edge T1 to T2.",
            "T3 writes Y before T2 reads it: edge T3 to T2.",
            "There is no cycle, so the schedule is conflict serializable. Any topological order is an equivalent serial schedule: T1, T3, T2, or T3, T1, T2."],
          v: row(SCH(3, [[1, 'r(X)'], [1, 'w(X)', null, '2-2:hl'], [2, 'r(X)', null, '2-2:hl'], [2, 'w(X)'], [3, 'r(Y)'], [3, 'w(Y)', null, '3-3:hl'], [2, 'r(Y)', null, '3-3:hl'], [2, 'w(Y)']]), col(PG(3, [[1, 2, 'X', 2], [3, 2, 'Y', 3]]), big(4, 'no cycle ⇒ T1 T3 T2 or T3 T1 T2')))
        },
        {
          t: 'A cycle means not serializable', say: [
            "Now a schedule with a cycle: r1 of X, w2 of X, w1 of X.",
            "T1 reads X before T2 writes it: edge T1 to T2.",
            "T2 writes X before T1 writes it: edge T2 to T1.",
            "The two edges form a cycle, so no serial order can respect both. The schedule is not conflict serializable."],
          v: row(SCH(2, [[1, 'read(X)', null, '1-1:hl'], [2, 'write(X)', null, '1-2:hl'], [1, 'write(X)', null, '2-2:hl']]), col(PG(2, [[1, 2, 'X', 1, '3:bad'], [2, 1, 'X', 2, '3:bad']]), big(3, 'cycle ⇒ not conflict-serializable')))
        },
        {
          t: 'Shared and exclusive locks', say: [
            "Concurrency control usually prevents these problems with locks.",
            "A shared lock, or read lock, lets several transactions read the item at the same time.",
            "An exclusive lock, or write lock, is held by one transaction alone, and it is needed to write.",
            "The compatibility matrix says it all: shared with shared is fine, and anything involving exclusive must wait."],
          v: row(col(card(1, 'S lock (read)', 'many holders at once'), card(2, 'X lock (write)', 'one holder only')), T({ at: 3, cols: ['held \\ requested', 'S', 'X'], rows: [['S', 'granted', 'wait'], ['X', 'wait', 'wait']], con: { '0,1': '3:ok', '0,2': '3:bad', '1,1': '3:bad', '1,2': '3:bad' } }))
        },
        {
          t: 'Two-phase locking', say: [
            "Locks alone are not enough. Each transaction must also follow two-phase locking.",
            "In the growing phase it acquires locks and releases none.",
            "In the shrinking phase it releases locks and acquires none. In other words, every lock comes before the first unlock.",
            "If every transaction obeys 2PL, every schedule is conflict serializable.",
            "Strict 2PL also holds every write lock until commit or abort, which prevents dirty reads and cascading rollbacks. Most DBMSs use it."],
          v: col(`<svg viewBox="0 0 420 170" class="p2pl" role="img" aria-label="lock count over time"><line class="ax" x1="30" y1="145" x2="410" y2="145"/><line class="ax" x1="30" y1="145" x2="30" y2="15"/><text x="34" y="14" class="axl">locks held</text><text x="404" y="162" text-anchor="end" class="axl">time</text>
              <path data-at="1" class="grow" d="M30,145 H80 V115 H140 V85 H200 V50"/><path data-at="2" class="shr" d="M200,50 H255 V85 H310 V115 H360 V145 H405"/>
              <text data-at="1" x="110" y="70" class="lab g">growing</text><text data-at="2" x="300" y="70" class="lab s">shrinking</text><g data-at="2"><line class="lp" x1="200" y1="40" x2="200" y2="145"/><text x="200" y="34" text-anchor="middle" class="axl">lock point</text></g></svg>`,
            note(3, 'all transactions 2PL ⇒ every schedule conflict-serializable', 'ok'), note(4, 'strict 2PL: keep X locks until COMMIT / ABORT ⇒ no dirty reads, no cascading rollback'))
        },
        {
          t: 'Deadlock', say: [
            "Two-phase locking does not prevent deadlock.",
            "T1 holds a lock on X and requests Y. T2 holds a lock on Y and requests X.",
            "Each waits for the other forever: a cycle in the wait-for graph.",
            "The DBMS detects the cycle and aborts one transaction, the victim. Its locks are released, so the other can finish."],
          v: row(SCH(2, [[1, 'write_lock(X) ✓'], [2, 'write_lock(Y) ✓'], [1, 'write_lock(Y) … waits', 1, '1:hl'], [2, 'write_lock(X) … waits', 1, '1:hl']]), col(PG(2, [[1, 2, 'waits for', 2, '2:bad'], [2, 1, 'waits for', 2, '2:bad']]), note(3, 'detect the cycle → abort a victim → restart it later')))
        },
        {
          t: 'Quick check', say: ["Quick check. The schedule is r1 of X, r2 of Y, w1 of Y, w2 of X. Is it conflict serializable?"],
          quiz: { q: 'Schedule: r1(X), r2(Y), w1(Y), w2(X). Is it conflict-serializable?', o: ['Yes, equivalent to T1 then T2', 'Yes, equivalent to T2 then T1', 'No: T1 → T2 (on X) and T2 → T1 (on Y) form a cycle', 'No: two reads conflict'], a: 2, why: 'r1(X) comes before w2(X), so T1 → T2. r2(Y) comes before w1(Y), so T2 → T1. A cycle means it is not conflict-serializable.' }
        },
        {
          t: 'Recap', say: ["To recap.", "ACID: atomicity and durability come from recovery, isolation from concurrency control, and consistency from correct programs and constraints.", "The four problems are lost update, dirty read, unrepeatable read and phantom.", "Conflicts need different transactions, the same item, and at least one write. A cycle in the precedence graph means not serializable.", "2PL guarantees serializability but not freedom from deadlock, and strict 2PL also prevents dirty reads."],
          v: RECAP(['A, D ← recovery · I ← concurrency control · C ← programs + constraints', 'lost update (w-w) · dirty read (w-r) · unrepeatable read (r-w) · phantom', 'conflict = different T + same item + ≥ 1 write · cycle ⇒ not serializable', '2PL ⇒ serializable, deadlock still possible · strict 2PL ⇒ no dirty reads'])
        }
      ]
    },

    /* ===================== 9. Security & recovery ===================== */
    {
      id: 'secrec', ch: 'secrec', title: 'Security and recovery', scenes: [
        {
          t: 'Security goals: CIA', say: [
            "Database security protects three things, often called CIA.",
            "Confidentiality: no unauthorized disclosure. A student cannot read another student's grades.",
            "Integrity: no unauthorized or improper changes.",
            "Availability: authorized users can reach the data when they need it."],
          v: row(card(1, 'Confidentiality', 'no unauthorized reading'), card(2, 'Integrity', 'no improper changes'), card(3, 'Availability', 'there when needed'))
        },
        {
          t: 'Authentication, authorization, least privilege', say: [
            "Authentication answers: who are you? With a password, an institutional login, or a certificate.",
            "Authorization answers: what may you do? In SQL, privileges are given with GRANT and taken away with REVOKE.",
            "Roles group privileges, so you grant one role to many users instead of repeating every privilege.",
            "Follow the principle of least privilege: give each user only what the job requires. A TA who only views grades gets SELECT, not UPDATE."],
          v: col(PRE(L('GRANT SELECT ON Grade TO ta1;', '1-1:hl'), L('GRANT SELECT, UPDATE ON Grade TO instructor1;', '1-1:hl'), L('REVOKE UPDATE ON Grade FROM instructor1;', '1-1:hl'), L(''), L('CREATE ROLE instructor;', '2-2:hl'), L('GRANT SELECT, UPDATE ON Grade TO instructor;', '2-2:hl'), L('GRANT instructor TO alice;', '2-2:hl')), note(3, 'least privilege: only what the job needs · GRANT / REVOKE = DCL', 'ok'))
        },
        {
          t: 'SQL injection', say: [
            "SQL injection happens when a program builds a query by pasting user input into the SQL text.",
            "The program expects a supplier number, but the user types S2, a quote, OR 1 equals 1, and two dashes.",
            "The quote closes the string, OR 1 equals 1 is always true, and the dashes comment out the rest. Every supplier is returned.",
            "The fix is a parameterized query: the input is bound as a value, and it can never become SQL."],
          v: col(PRE(L(`"SELECT sname FROM S WHERE sno = '" + input + "'"`, '0-0:hl')), A(1, PRE(L("input:   S2' OR 1=1 --"))), A(2, PRE(L("SELECT sname FROM S WHERE sno = 'S2' <b>OR 1=1</b> --'", '2:bad'))), note(3, '<code>… WHERE sno = $1</code> with the value bound separately', 'ok'))
        },
        {
          t: 'Kinds of failure', say: [
            "Recovery deals with three kinds of failure.",
            "A transaction failure, such as a constraint violation, an explicit ROLLBACK, or a deadlock victim, needs that one transaction undone.",
            "A system failure, such as a power cut or an operating system crash, loses memory, including the buffer. Committed work must be redone and uncommitted work undone.",
            "A media failure damages the disk itself. That needs a backup plus the archived log."],
          v: T({ cols: ['failure', 'example', 'needs'], rows: [['transaction', 'ROLLBACK, deadlock victim', 'UNDO that transaction'], ['system', 'power cut: memory lost', 'log: REDO committed, UNDO the rest'], ['media', 'disk damaged', 'backup + archived logs']], rat: [1, 2, 3] })
        },
        {
          t: 'The log and write-ahead logging', say: [
            "The DBMS records every change in a log.",
            "The log records look like: START T1; then T1, X, old value, new value; then COMMIT T1.",
            "The old value lets recovery UNDO a change. The new value lets it REDO the change.",
            "Write-ahead logging means the log record must reach the disk before the data page it describes. That way the log always has what recovery needs."],
          v: col(PRE(L('&lt;START T1&gt;', '1-1:hl'), L('&lt;T1, X, 20, 30&gt;        -- item, old value, new value', '1-2:hl'), L('&lt;COMMIT T1&gt;', '1-1:hl')), row(card(2, 'old value', 'used by UNDO'), card(2, 'new value', 'used by REDO')), note(3, 'WAL: log record on disk BEFORE the data page', 'ok'))
        },
        {
          t: 'UNDO and REDO after a crash', say: [
            "Here is the log at the moment the system crashes.",
            "T1 committed, so its change must survive. Recovery REDOes it with the new value: X becomes 30.",
            "T2 started but never committed, so recovery UNDOes it with the old value: Y goes back to 50.",
            "REDO scans forward, and UNDO scans backward. Afterwards, the database holds exactly the effects of the committed transactions."],
          v: row(PRE(L('&lt;START T1&gt;'), L('&lt;T1, X, 20, 30&gt;', '1:ok'), L('&lt;COMMIT T1&gt;', '1:ok'), L('&lt;START T2&gt;'), L('&lt;T2, Y, 50, 70&gt;', '2:bad'), L('—— crash ——')), col(card(1, 'T1 committed', 'REDO → X = 30', 'ok'), card(2, 'T2 never committed', 'UNDO → Y = 50', 'bad'), note(3, 'REDO forward · UNDO backward')))
        },
        {
          t: 'Checkpoints', say: [
            "Without help, recovery would have to read the entire log.",
            "At a checkpoint, the DBMS forces buffered changes to disk and writes a checkpoint record in the log.",
            "A transaction that committed before the last checkpoint is already safe on disk, so recovery ignores it.",
            "Committed after the checkpoint means REDO, and never committed means UNDO. Try different crash points in the recovery lab of this chapter."],
          v: col(PRE(L('&lt;START T1&gt; … &lt;COMMIT T1&gt;', '2-2:hl'), L('&lt;CHECKPOINT&gt;', '1-1:hl'), L('&lt;START T2&gt; … &lt;COMMIT T2&gt;', '3:ok'), L('&lt;START T3&gt; …', '3:bad'), L('—— crash ——')), row(card(2, 'T1', 'committed before the checkpoint → nothing'), card(3, 'T2', 'committed after → REDO', 'ok'), card(3, 'T3', 'never committed → UNDO', 'bad')))
        },
        {
          t: 'Quick check', say: ["Quick check. At the crash, the log shows: start T1, T1 changed A from 5 to 8, start T2, T2 changed B from 3 to 9, commit T2. What does recovery do?"],
          quiz: { q: 'Log at the crash: <code>&lt;START T1&gt; &lt;T1, A, 5, 8&gt; &lt;START T2&gt; &lt;T2, B, 3, 9&gt; &lt;COMMIT T2&gt;</code>. What does recovery do?', o: ['REDO T1, UNDO T2', 'UNDO T1 (A = 5) and REDO T2 (B = 9)', 'REDO both', 'Nothing: the log is enough'], a: 1, why: 'T2 committed, so it is redone with the new value (B = 9). T1 never committed, so it is undone with the old value (A = 5).' }
        },
        {
          t: 'Recap', say: ["To recap.", "CIA: confidentiality, integrity and availability. Authenticate, then authorize with GRANT and REVOKE, and follow least privilege.", "Parameterized queries stop SQL injection.", "With write-ahead logging, recovery REDOes committed work and UNDOes uncommitted work, starting from the last checkpoint.", "Recovery is not backup: only a backup and archived logs survive a lost disk."],
          v: RECAP(['CIA · authentication ≠ authorization · GRANT / REVOKE / roles · least privilege', 'injection → bound parameters', 'WAL · committed → REDO (new) · uncommitted → UNDO (old) · checkpoint limits the work', 'media failure → backup + archived logs'])
        }
      ]
    }
  ];

  /* search entries for every lesson */
  App.LESSONS.forEach(l => App.addIndex({ t: 'Video lesson: ' + l.title, sub: 'Video lessons', txt: (l.title + ' ' + l.scenes.map(s => s.t + ' ' + s.say.join(' ')).join(' ')).toLowerCase(), r: 'watch', el: 'ls-' + l.id }));
})();
