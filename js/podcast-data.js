/* podcast-data: the Bedtime Databases scripts. Plain strings are read by the host; {q, a} is a recall question
   (read by the co-host), a pause to answer in your head, then the answer. tools/make-podcast.js records them. */
App.PODCAST = [
  {
    id: 'thu', night: 'Thursday night', date: '2026-12-10', title: 'Tables, algebra and queries',
    blurb: 'The relational model, keys and integrity, relational algebra, and how SQL queries really run, NULLs and grouping included.',
    segs: [
      { t: 'Welcome', lines: [
        "Hi, and welcome to Bedtime Databases, a short series to help you get ready for the CIS 3530 final exam on Sunday morning.",
        "There are three episodes, one for each night before the exam. Tonight, Thursday, we cover the relational model, relational algebra and SQL queries. Friday is database design, ER modelling and normalization, followed by transactions. And Saturday, the night before the exam, is constraints, triggers, security and recovery, then a calm recap of the reminders that earn marks.",
        "You don't need to take notes. Just get comfortable, let the ideas wash over you, and answer the little questions in your head when my co-host asks them. If you drift off, that's completely fine. Sleep is part of studying: your brain sorts out what you learned while you sleep.",
        "Let's begin."] },
      { t: 'The relational model', lines: [
        "Everything in a relational database lives in relations. A relation is what you would draw as a table.",
        "Each column is an attribute, and each attribute takes its values from a domain, which is the set of values it is allowed to hold. The domain of city might be all city names.",
        "Each row is a tuple, and a tuple states one fact. In the suppliers database from class, the relation S has one tuple per supplier: Smith in London, Jones in Paris, Blake in Paris, and so on.",
        "Two words for counting. The degree of a relation is the number of attributes, the columns. The cardinality is the number of tuples, the rows. S with four attributes and five suppliers has degree four and cardinality five.",
        "Because a relation is a mathematical set, three things follow. There are no duplicate tuples. The order of the rows doesn't matter, and neither does the order of the columns. And every cell holds a single atomic value, never a list. That last rule is first normal form.",
        "Keep schema and instance apart. The schema is the shape: the relation's name and its attributes. The instance is the set of tuples stored right now. Every insert or delete makes a new instance, while the schema stays the same."] },
      { t: 'Keys and integrity', lines: [
        "A superkey is any set of attributes that is unique for every tuple, in every legal instance. A candidate key is a minimal superkey: take away any attribute, and it stops being unique.",
        "So the supplier number is a candidate key. Supplier number together with city is still unique, so it is a superkey, but it isn't minimal, so it is not a candidate key.",
        "The designer picks one candidate key to be the primary key. The others become alternate keys. A foreign key is a set of attributes that refers to the primary key of another relation, or of the same one. In SP, the shipments relation, the supplier number refers to S, and the part number refers to P.",
        "Here is an exam favourite. Looking at one instance, you can prove that something is not a key, by finding two rows that share the value. But you can never prove from data that something is a key. Keys are rules about every possible instance, and they come from the meaning of the data.",
        "There are four integrity constraints. Domain constraints: values are atomic and come from the domain. Key constraints: no two tuples share a key value. Entity integrity: a primary key is never null. And referential integrity: a foreign key value must match an existing primary key value, or be null.",
        "An insert can break any of the four, and so can an update. But a delete can only break referential integrity, by removing a parent row that other rows still point to. When that happens, the database can reject the delete, cascade it to the child rows, or set their foreign keys to null.",
        { q: "Quick question. Which constraint can a delete violate?", a: "Only referential integrity. Deleting a parent that is still referenced would leave the children pointing nowhere." }] },
      { t: 'Relational algebra', lines: [
        "Relational algebra is a small set of operators. Each one takes relations and gives back a relation, so you can nest them, like arithmetic.",
        "Selection, the Greek letter sigma, keeps the rows that satisfy a condition. It keeps every column, so the degree stays the same, and the cardinality can only shrink.",
        "Projection, the letter pi, keeps only the columns you list. Since the answer is a set, duplicates disappear. Projecting the city column of S gives London, Paris and Athens: three rows, not five. In SQL, by contrast, SELECT keeps duplicates unless you write DISTINCT.",
        "The Cartesian product pairs every row of one relation with every row of the other. The degrees add, and the cardinalities multiply: two rows times three rows gives six.",
        "A natural join matches rows that agree on every attribute with the same name, and keeps one copy of those attributes. Suppliers with no shipments simply vanish when you join S with SP. Underneath, a natural join is a product, then a selection on the common attributes, then a projection that removes the duplicate column.",
        "Watch out: S and P both have a city attribute. Joining S, SP and P with natural joins would quietly require the supplier and the part to be in the same city.",
        "Outer joins keep the rows that found no partner, and fill the missing side with nulls. A left outer join keeps all of the left relation, a right one keeps all of the right, and a full one keeps both.",
        "Union, intersection and difference need union compatible inputs: the same number of attributes, with matching domains. Difference is how you say not, or never. All supplier numbers, minus the supplier numbers that appear in SP, gives the suppliers who ship nothing.",
        "Rename, the letter rho, gives a relation a new name, so you can join a relation with itself. To find pairs of suppliers in the same city, rename S to X and to Y, and keep the pairs where the cities match and X's number is less than Y's. The less than stops a supplier pairing with itself, and keeps each pair only once.",
        "Division answers questions with the word all. Which suppliers supply all the parts in a list? A supplier qualifies only if it is paired with every part in the list. Extra parts don't hurt.",
        { q: "Quick question. R has degree three and four tuples. S has degree two and five tuples. What are the degree and the cardinality of R times S?", a: "Degree five, because degrees add. Cardinality twenty, because cardinalities multiply." }] },
      { t: 'How an SQL query runs', lines: [
        "You write SELECT first, but the database works through the clauses in a different order. Picture it as a pipeline.",
        "First, FROM builds the working table. Then WHERE filters single rows. Then GROUP BY forms groups, and HAVING filters whole groups. Only then does SELECT compute the output columns, and finally ORDER BY sorts them.",
        "That order explains two classic errors. You can't use an aggregate like COUNT in WHERE, because the groups don't exist yet. And in Postgres you can't use a column alias from SELECT inside WHERE, because SELECT hasn't run yet. ORDER BY comes last, so it can use the alias.",
        "A comma between tables in FROM is a Cartesian product. Adding WHERE S dot sno equals SP dot sno turns it into a join. JOIN with ON says the same thing more clearly. And if a column name like sno exists in both tables, you must say which one you mean, or Postgres reports that the column is ambiguous."] },
      { t: 'NULL and three-valued logic', lines: [
        "Null means unknown, or missing. And any comparison with null is neither true nor false. It is unknown.",
        "Imagine asking for movies where the director is not Steven Spielberg. A movie with no director recorded gives unknown, and WHERE keeps only rows that are true. So that movie disappears, even though nobody said Spielberg directed it.",
        "That's why you test for nulls with IS NULL and IS NOT NULL. Writing equals null never matches anything.",
        "With AND, false wins: false and unknown is false. With OR, true wins: true or unknown is true. Otherwise, the answer stays unknown. And not unknown is still unknown.",
        { q: "Quick question. If x is null, what is: x equals five, OR true?", a: "True. Unknown or true is true, because with OR, true wins." }] },
      { t: 'Aggregates and grouping', lines: [
        "Aggregates summarise a column. All of them ignore nulls, except COUNT star, which counts rows.",
        "Picture a column holding one, null, one and three. COUNT star is four. COUNT of the column is three. COUNT DISTINCT is two. The sum is five, and the average is five divided by three, not by four, because the null is ignored.",
        "Over zero rows, COUNT gives zero, but SUM, AVG, MIN and MAX give null.",
        "GROUP BY gathers rows into groups, and each group becomes exactly one output row. So SELECT can list only the grouping columns and aggregates. If you group shipments by supplier and also select the part number, Postgres refuses, because one group holds many part numbers.",
        "WHERE and HAVING both filter, but at different moments. WHERE filters rows, before grouping. HAVING filters groups, after grouping, and it is the only place an aggregate condition can go.",
        "One more trap. To count shipments per supplier, including suppliers with none, use a left join, and count a column from the right side, like SP dot pno. COUNT star would count the padded row, and report one shipment for a supplier who has zero."] },
      { t: 'Subqueries, NOT IN and division', lines: [
        "A subquery is a query inside another query. With IN, it returns a set of values. With equals, it must return at most one row, or Postgres raises an error when it runs.",
        "EXISTS is true when the subquery returns at least one row. When the inner query mentions the outer table, it is correlated, and it is evaluated again for every outer row.",
        "Now the famous trap. NOT IN, against a subquery that contains a null, returns no rows at all. Ask whether S2 is not in the set S1 and null. S2 is not S1: that's true. But S2 compared with null is unknown. True and unknown is unknown, so the row is never kept. NOT EXISTS doesn't have this problem.",
        "SQL has no division operator. To find suppliers who supply every part, turn the sentence around: a supplier qualifies when there is no part that the supplier does not supply. That becomes two nested NOT EXISTS. In the class data, only Adams supplies all six parts.",
        "Finally, UNION, INTERSECT and EXCEPT combine query results that have the same columns, and they remove duplicates unless you add ALL. UPDATE and DELETE affect every row that matches WHERE. Forget the WHERE, and they affect every row in the table.",
        { q: "Quick question. Why does WHERE COUNT star greater than one fail?", a: "Because WHERE runs before grouping. Conditions on aggregates belong in HAVING." }] },
      { t: 'Winding down', lines: [
        "Let's slow down, and gather tonight's ideas.",
        "A relation is a set: no duplicates, no order, single values. Degree counts columns, and cardinality counts rows.",
        "A candidate key is a minimal superkey. Data can rule a key out, but never prove one.",
        "Sigma keeps rows. Pi keeps columns and removes duplicates. Product multiplies. Natural join matches attributes with the same name. Difference means never, and division means all.",
        "SQL runs FROM, WHERE, GROUP BY, HAVING, SELECT, ORDER BY. Comparisons with null are unknown, and WHERE keeps only true. Aggregates skip nulls, except COUNT star. And NOT IN with a null returns nothing.",
        "That's plenty for tonight. Tomorrow night, we'll design databases, with ER diagrams and normalization, and then look at transactions. For now, let it all settle. Good night."] }
    ]
  },
  {
    id: 'fri', night: 'Friday night', date: '2026-12-11', title: 'Design and transactions',
    blurb: 'Today\'s work: ER diagrams in Chen notation, the seven mapping steps, functional dependencies and the normal forms, then transactions, ACID, conflicts, serializability and two-phase locking.',
    segs: [
      { t: 'Welcome back', lines: [
        "Welcome back to Bedtime Databases. This is the Friday episode, going over today's work. First, design: drawing ER diagrams, turning them into tables, and normalizing those tables. Then transactions: what goes wrong when they run at the same time, and how locking keeps them safe.",
        "A tiny warm-up from last night. A candidate key is a minimal superkey. Keep that in mind, because keys are at the heart of everything tonight.",
        "Get comfortable. Here we go."] },
      { t: 'ER building blocks', lines: [
        "An ER diagram describes the data before any table exists. In Chen notation, which this course uses, an entity type is a rectangle. Employee, Department and Project are entity types, and each individual employee is an entity.",
        "Attributes are ovals attached to their entity. A key attribute, unique for each entity, is underlined.",
        "Some attributes are special. A composite attribute is made of parts, like a name made of a first name and a last name. A multivalued attribute can hold several values, like the locations of a department, and it is drawn as a double oval. A derived attribute is computed from another one, like age from birth date, and it is drawn as a dashed oval.",
        "Relationships are diamonds connecting entity types. Works For connects Employee and Department. The degree of a relationship is how many entity types take part: two is binary, three is ternary. A relationship can have attributes of its own too, like the hours an employee works on a project."] },
      { t: 'Ratios and participation', lines: [
        "The cardinality ratio says how many entities on the other side one entity can be linked to.",
        "One to one: an employee manages at most one department, and a department has one manager. One to N: each employee works for one department, and a department has many employees. M to N: an employee works on many projects, and a project has many employees.",
        "To read a ratio, read across the diamond. The number written next to Department says how many departments one employee is linked to.",
        "Participation says whether every entity must take part. Every department must have a manager, so Department participates totally in Manages, drawn with a double line. Most employees manage nothing, so their participation is partial: a single line.",
        "In the requirements, words like each, one and many give you the ratio. Words like must, every and at least one give you total participation.",
        { q: "Quick question. What does a double line between an entity and a relationship mean?", a: "Total participation. Every entity of that type must take part in the relationship." }] },
      { t: 'Weak entities', lines: [
        "Some entities can't be identified on their own. A dependent of an employee, say a child listed for insurance, is only identified together with that employee.",
        "Dependent is a weak entity type, drawn as a double rectangle. Its identifying relationship is a double diamond. Its partial key, the dependent's name, has a dashed underline, because a name is only unique among one employee's dependents.",
        "The full key of a dependent is the owner's key plus the partial key: the employee's SSN, and the dependent's name. A weak entity always participates totally in its identifying relationship."] },
      { t: 'From requirements to a diagram', lines: [
        "On the exam you may get a paragraph of requirements and be asked to draw the diagram.",
        "Read it slowly. Nouns that have data of their own become entity types. Nouns that describe something become attributes. Verbs become relationships. Then look for the words that give ratios and participation.",
        "And write down every assumption you make. If the text is unclear, a sensible assumption, clearly stated, earns credit.",
        "You may also be asked to go the other way, from tables back to a diagram. A table whose primary key is made of two foreign keys was an M to N relationship. A table whose key is a foreign key plus its own attribute was a weak entity. And a foreign key outside the key was a one to N relationship, or one to one if it is also unique."] },
      { t: 'Mapping ER to tables', lines: [
        "Turning a diagram into tables follows seven steps.",
        "Step one: each strong entity becomes a table with its simple attributes. A composite attribute contributes only its parts, and the key becomes the primary key.",
        "Step two: each weak entity becomes a table that includes the owner's key as a foreign key. Its primary key is the owner's key plus the partial key.",
        "Step three, one to one: add a foreign key to one side, preferably the side with total participation. Department gets the manager's number.",
        "Step four, one to N: the foreign key goes on the N side. Each employee works for one department, so Employee gets the department number.",
        "Step five, M to N: create a new table holding both primary keys as foreign keys. Together they form its primary key, and the relationship's own attributes, like hours, go there too.",
        "Step six: a multivalued attribute gets its own table, with the owner's key and the value, which together form the key. Step seven: a relationship with three or more participants gets its own table, holding all of their keys.",
        { q: "Quick question. In a one to N relationship, which table gets the foreign key?", a: "The table on the N side. Each employee records its one department." }] },
      { t: 'Why normalize', lines: [
        "Now, normalization. Picture the relation FIRST from class: supplier number, status, city, part number and quantity, with the key supplier number plus part number.",
        "Supplier one's city is repeated in every one of its shipments, and that redundancy causes three anomalies.",
        "An update anomaly: moving supplier one to another city means changing many rows, and missing one leaves the data inconsistent. An insertion anomaly: a new supplier with no shipments can't be stored, because the part number is part of the key, and can't be null. A deletion anomaly: deleting supplier three's only shipment also deletes the fact that supplier three is in Guelph."] },
      { t: 'Functional dependencies and closure', lines: [
        "A functional dependency, X determines Y, means: whenever two tuples agree on X, they agree on Y.",
        "Supplier number determines city: every row for supplier one says London. But city doesn't determine supplier number, because London has two suppliers.",
        "Like keys, dependencies are rules about all legal instances. Data can show that a dependency fails, but it can never prove that one holds.",
        "The closure of a set of attributes, written X plus, is everything that X determines. Start with X, and keep adding the right side of any dependency whose left side you already have, until nothing changes.",
        "If the closure contains every attribute, X is a superkey. If no smaller part of X manages that, X is a candidate key. A handy shortcut: an attribute that never appears on the right side of any dependency must be part of every key.",
        { q: "Quick question. If X plus contains every attribute, what is X?", a: "A superkey. And if no smaller subset does the same, it is a candidate key." }] },
      { t: 'The normal forms', lines: [
        "Three kinds of dependency drive the normal forms. Full: an attribute depends on the whole key, and not on any part of it. Partial: it depends on just part of the key. Transitive: it depends on the key through another non-key attribute.",
        "Second normal form means no partial dependencies. In FIRST, city depends on supplier number alone, which is part of the key. So FIRST is only in first normal form. The fix moves that dependency into its own table: SECOND, with supplier number, status and city, and SP, with supplier number, part number and quantity. A table whose key is a single attribute is automatically in second normal form.",
        "Third normal form also forbids transitive dependencies. In SECOND, supplier number determines city, and city determines status. Split on city: one table for supplier and city, another for city and status. Now each city's status is stored once. A good way to remember it: every non-key attribute depends on the key, the whole key, and nothing but the key.",
        "BCNF is stricter still: every determinant must be a candidate key. The classic example is TEACH, with student, course and instructor. Each instructor teaches one course, so instructor determines course. That's allowed in third normal form, because course is part of a key. But instructor is a determinant that isn't a candidate key, so TEACH is not in BCNF.",
        "Splitting TEACH into student with instructor, and instructor with course, reaches BCNF. But now the dependency, student and course determine instructor, can't be checked inside one table. BCNF doesn't always preserve every dependency.",
        "And remember that this course judges second and third normal form against the primary key."] },
      { t: 'Decomposition and fourth normal form', lines: [
        "A decomposition is non-loss when joining the pieces gives back exactly the original table: no more rows, and no fewer.",
        "If you split on an attribute that isn't a key of either piece, joining back creates spurious rows that never existed. Rissanen's rule keeps you safe: the shared attributes should be a candidate key of at least one piece, and every dependency should still be checkable inside one piece.",
        "One last idea: multivalued dependencies. Imagine a table of students, their courses and their hobbies, where courses and hobbies have nothing to do with each other. To stay consistent, every course must be paired with every hobby. Student multi-determines course, independently of hobby.",
        "That table can be all key, and so already in BCNF, yet adding one hobby means adding a row for every course. Fourth normal form removes the multivalued dependency: split it into student with course, and student with hobby.",
        { q: "Quick question. A relation has the primary key X Y, and Y determines Z. What is its highest normal form?", a: "First normal form. Z depends on Y, which is only part of the key. That partial dependency breaks second normal form." }] },
      { t: 'Transactions and ACID', lines: [
        "A transaction is a logical unit of work: a sequence of reads and writes that must happen completely, or not at all. It ends with COMMIT, which makes the changes permanent, or ROLLBACK, which undoes them.",
        "Writing a value puts it in a buffer in memory. The change reaches the disk later, and until commit, it isn't permanent.",
        "Transactions should have four properties, ACID. Atomicity: all or nothing; if a transfer fails halfway, the money taken out is put back. Consistency: a correct transaction moves the database from one valid state to another. Isolation: transactions running at the same time don't interfere; the result is as if they ran one after another. Durability: once committed, a change survives any later crash.",
        "Who provides them? Recovery, with undo and redo, gives atomicity and durability. Concurrency control, such as two-phase locking, gives isolation. And consistency is up to correct programs and integrity constraints."] },
      { t: 'What goes wrong without control', lines: [
        "Without control, interleaving goes wrong in four classic ways.",
        "The lost update. X is one hundred. T2 reads one hundred, then T1 reads one hundred too. T2 adds one hundred and twenty, and writes two hundred and twenty. Then T1 subtracts fifty from its stale copy, and writes fifty. T2's update is lost. Any serial order would give one hundred and seventy.",
        "The dirty read: a transaction reads a value written by another transaction that later rolls back. It has used a value that never officially existed.",
        "The unrepeatable read: a transaction reads the same item twice and gets two different values, because someone changed it in between. And the phantom: the same query returns a new row the second time, because someone inserted it."] },
      { t: 'Serializability', lines: [
        "A schedule is an interleaving of the operations of several transactions. A serial schedule runs them one at a time: always correct, but slow. A serializable schedule interleaves them, yet gives the same result as some serial order. That's the goal.",
        "We test it with conflicts. Two operations conflict when three things hold: they belong to different transactions, they touch the same data item, and at least one of them is a write. Two reads never conflict.",
        "Then draw the precedence graph: one node per transaction, and, for each conflicting pair, an arrow from the transaction whose operation came first.",
        "If the graph has no cycle, the schedule is conflict serializable, and any order that follows the arrows is an equivalent serial schedule. In the Quiz 10 schedule, the arrows were T1 to T2, and T3 to T2. So T1, T3, T2 works, and so does T3, T1, T2.",
        "If there is a cycle, like T1 to T2 and T2 back to T1, no serial order can respect both arrows, and the schedule is not conflict serializable.",
        { q: "Quick question. Do two reads of the same item, by different transactions, conflict?", a: "No. A conflict needs at least one write." }] },
      { t: 'Locks and two-phase locking', lines: [
        "Databases usually prevent these problems with locks. A shared lock lets many transactions read an item together. An exclusive lock is needed to write, and only one transaction can hold it. Shared with shared is fine; anything involving exclusive must wait.",
        "Locks alone aren't enough. Each transaction must also follow two-phase locking. In the growing phase it acquires locks and releases none. In the shrinking phase it releases locks and acquires none. Simply put: every lock comes before the first unlock.",
        "If every transaction follows two-phase locking, every schedule is conflict serializable.",
        "Strict two-phase locking also holds every exclusive lock until the transaction commits or aborts. Then no one reads uncommitted data, so there are no dirty reads and no cascading rollbacks. Most systems use it.",
        "Two-phase locking does not prevent deadlock. If T1 holds X and wants Y, while T2 holds Y and wants X, each waits for the other forever. That is a cycle in the wait-for graph. The system detects it, and aborts one transaction, the victim, so the other can finish.",
        { q: "Quick question. Does two-phase locking prevent deadlock?", a: "No. It guarantees serializability, but deadlocks can still happen, and the system must detect them." }] },
      { t: 'Winding down', lines: [
        "Let's slow down. Here is the exam method for normalization, nice and slow.",
        "One: find the candidate keys with closures. Two: label each dependency as full, partial or transitive. Three: name the highest normal form. A partial dependency stops you at first, a transitive one stops you at second, and a determinant that isn't a candidate key stops you at third. Four: decompose, and say why it is non-loss.",
        "And for ER: rectangles, ovals and diamonds. Doubles mean weak, multivalued or total. Foreign keys go on the N side, and M to N gets its own table.",
        "And for transactions: ACID. A conflict needs different transactions, the same item, and a write. No cycle in the precedence graph means serializable. Two-phase locking means serializable, strict means no dirty reads, and deadlock can still happen.",
        "Tomorrow night is the last episode: constraints, triggers, security and recovery, then the reminders that earn marks. That's enough for tonight. Sleep well."] }
    ]
  },
  {
    id: 'sat', night: 'Saturday night', date: '2026-12-12', title: 'The night before',
    blurb: 'This morning\'s topics, constraints, triggers, security and recovery, then exam logistics, the ten traps that cost the most marks, and what to do if you get stuck.',
    segs: [
      { t: 'The night before', lines: [
        "Hi. This is the last episode of Bedtime Databases, the night before the exam. It's calm and gentle. First, a slow pass over this morning's topics: constraints, triggers, security and recovery. Then the reminders that earn marks.",
        "First, the practical bits. The exam is tomorrow, Sunday, from eight thirty to ten thirty in the morning, in Rozanski Hall, room 101. Set two alarms, have your student card ready, and plan to arrive ten minutes early.",
        "The paper has a multiple choice section, then four or five short answers, which carry more of the marks. Read the whole paper first. In multiple choice, read every option, and never leave a blank. In the short answers, show your method, because the steps earn marks even when the final answer slips."] },
      { t: 'DDL and constraints', lines: [
        "The data definition language creates and changes structure: CREATE TABLE, ALTER, DROP and TRUNCATE. The review said this part is conceptual on the exam, so focus on what each statement and constraint does, not on exact syntax.",
        "Primary key means unique and not null. Unique declares an alternate key, and unlike a primary key it allows nulls. Not null makes a value required. Check tests a condition on each row. And a foreign key, written with REFERENCES, enforces referential integrity.",
        "What if someone deletes a parent row that child rows still reference? By default, Postgres rejects the delete. With ON DELETE CASCADE, the child rows are deleted too. With ON DELETE SET NULL, the child rows stay, and their foreign key becomes null.",
        "CREATE TABLE AS copies the columns and rows of a query, but none of the constraints, not even the primary key. ALTER TABLE adds or drops columns and constraints, and a new column starts out null. DROP TABLE removes the table, and Postgres refuses if a foreign key depends on it, unless you add CASCADE. TRUNCATE empties the table, but keeps it.",
        { q: "Quick question. Does CREATE TABLE AS copy the primary key?", a: "No. It copies the columns and rows, but no constraints at all." }] },
      { t: 'Triggers', lines: [
        "Some rules can't be written as a constraint, because they involve other rows or other tables. For example: a club's president must be one of its members. Rules like that need a trigger.",
        "A trigger runs automatically when an event happens on a table. It has an event, which is an insert, update or delete; an optional condition; and an action, which runs a function.",
        "A before trigger can check or change the new row before it is written. An after trigger reacts once the change has succeeded, which suits logging. For each row fires once per affected row. For each statement fires once per statement, even if no rows are affected.",
        "Inside a row trigger, NEW is the row after the change, and OLD is the row before. An insert has only NEW. A delete has only OLD. An update has both.",
        "In Postgres a trigger takes two steps. First, write a function that returns trigger. Then create the trigger, naming the table, the timing, the event and the function. In a before trigger, return NEW to let the change go ahead, raise an exception to reject it, or return null to quietly skip the row.",
        { q: "Quick question. A row trigger fires on delete. Can it use NEW?", a: "No. A deleted row only has OLD, the row as it was before." }] },
      { t: 'Security', lines: [
        "Security protects three things, often called C I A. Confidentiality: no unauthorized reading. Integrity: no improper changes. Availability: the data is there when it's needed.",
        "Authentication asks who you are. Authorization asks what you may do. In SQL, GRANT gives privileges and REVOKE takes them away. Roles bundle privileges, so you can grant one role to many users. And the principle of least privilege says: give each user only what the job needs.",
        "SQL injection happens when a program pastes user input into the text of a query. Typing a quote, then OR one equals one, then two dashes, closes the string, makes the condition always true, and comments out the rest. The fix is a parameterized query, where the input is bound as a value, and can never become part of the SQL."] },
      { t: 'Recovery', lines: [
        "Recovery handles failures. A transaction failure needs that one transaction undone. A system crash loses memory, so committed work must be redone, and unfinished work undone. A disk failure needs a backup, plus the archived log.",
        "The log records each change with the transaction, the item, the old value and the new value. The old value lets recovery undo. The new value lets it redo.",
        "Write-ahead logging means the log record reaches the disk before the data page it describes, so the log always has what recovery needs.",
        "After a crash, a transaction that committed is redone with its new values, scanning forward. A transaction that never committed is undone with its old values, scanning backward.",
        "Checkpoints limit the work. At a checkpoint, changes are forced to disk. So a transaction that committed before the last checkpoint needs nothing at all. Committed after it means redo, and never committed means undo.",
        { q: "Quick question. The log shows that T1 changed A from five to eight, and never committed. T2 changed B from three to nine, and committed. What does recovery do?", a: "Undo T1, so A goes back to five. And redo T2, so B is nine." }] },
      { t: 'Ten things to remember', lines: [
        "Now, ten things to remember. Just let them settle.",
        "One. Data can prove that something is not a key, or that a dependency fails. It can never prove that one holds.",
        "Two. Projection removes duplicates. SQL SELECT doesn't, unless you write DISTINCT.",
        "Three. A natural join matches every attribute with the same name, and S and P both have a city.",
        "Four. Comparisons with null are unknown, and WHERE keeps only true. Test for null with IS NULL.",
        "Five. Aggregate conditions go in HAVING, never in WHERE. COUNT star counts rows; COUNT of a column skips nulls.",
        "Six. NOT IN with a null in the list returns nothing, and NOT EXISTS is safe. For all, use double NOT EXISTS, or division.",
        "Seven. In ER mapping, the foreign key goes on the N side, M to N gets its own table, and a weak entity's key is the owner's key plus the partial key.",
        "Eight. A partial dependency breaks second normal form, a transitive one breaks third, and a determinant that isn't a candidate key breaks BCNF.",
        "Nine. A conflict needs different transactions, the same item, and at least one write. A cycle means not serializable. Two-phase locking guarantees serializability, but not freedom from deadlock.",
        "Ten. Committed means redo, never committed means undo, and anything committed before the checkpoint needs nothing."] },
      { t: 'If you get stuck', lines: [
        "If you get stuck tomorrow, fall back on a method.",
        "For SQL: find the tables and the join path, pick a pattern for each condition word, then write FROM first and SELECT last.",
        "For normalization: closure, keys, label the dependencies, name the normal form, then decompose.",
        "For a schedule: number the operations, list the conflicts, draw the arrows, and look for a cycle.",
        "For recovery: find the checkpoint, then sort each transaction into nothing, redo, or undo."] },
      { t: 'Good night', lines: [
        "You've worked through the relational model, algebra, SQL, ER design, normalization, constraints, triggers, transactions, security and recovery. That's the whole course. You're ready.",
        "Now the most useful thing you can do is sleep. Your memory gets stronger overnight. Breathe in slowly, and out. Let the tables and the arrows fade.",
        "Good luck tomorrow. Good night."] }
    ]
  },
  {
    id: 'er', night: 'Bonus', tag: 'slow, for sleep', title: 'The ER model, slowly',
    pace: { speed: 0.92, gap: { line: 1.5, title: 1.0, think: 8, seg: 2.4 } }, // read slower, with longer pauses, than the nightly episodes
    blurb: 'A slower, calmer episode on one topic, for any night: Chen notation, the kinds of attribute, relationships, ratios and participation, weak entities, reading and drawing diagrams, the seven mapping steps, and going back from tables to a diagram. All in the university staff example from the slides.',
    segs: [
      { t: 'Settling in', lines: [
        "Hello, and welcome to a bonus episode of Bedtime Databases. This one is different from the others. It covers just one topic, the entity relationship model, and it goes slowly, on purpose.",
        "There's nothing to keep up with. The ideas come round more than once, in the same calm order, so if your mind wanders, it will find its way back. And if you fall asleep before the end, that's a good outcome. Your brain keeps sorting these ideas while you rest.",
        "Let your shoulders drop. Let your breathing slow down a little. When my co-host asks a question, answer it quietly in your head, or just let it pass. Either is fine.",
        "Let's begin with a small world."] },
      { t: 'A small world on paper', lines: [
        "Before a database has any tables, someone has to describe what it will hold. That description is the ER model: a picture of a small piece of the world, drawn before anyone decides on tables.",
        "The picture is an ER diagram, and this course draws it in Chen notation. Rectangles, ovals, diamonds and lines. Just four shapes, and a few ways of doubling them or dashing them.",
        "Tonight we'll stay in one small world, the university staff example from the slides. There are departments. There are employees, who work in those departments. There are activities, which departments run and employees volunteer for. And there are dependents, the family members of employees.",
        "Picture that world gently. A few departments, each with a name and a number. Some people working in them. A handful of activities. That's all we need."] },
      { t: 'Entities', lines: [
        "An entity is a thing in that world with its own independent existence. One particular employee is an entity. So is one particular department.",
        "Entities with the same attributes are grouped into an entity type. Employee is an entity type. Department is an entity type. In Chen notation, an entity type is a rectangle, with its name inside.",
        "The entity set is all the entities of one type at a given moment: every employee the university has right now.",
        "Our world has four entity types. Department. Employee. Activity. And Dependent. Four rectangles.",
        "Notice what isn't on that list. Manager is not an entity type, and neither is supervisor. A manager is simply an employee playing a role in a relationship. We'll meet those roles soon."] },
      { t: 'Attributes, one oval at a time', lines: [
        "Attributes describe an entity. Each one is drawn as an oval, joined to its rectangle by a line.",
        "Most attributes are simple. Salary is simple. Gender is simple. One value, one oval.",
        "A composite attribute is made of parts. An employee's name is made of a first name and a last name. It's drawn as an oval with smaller ovals hanging from it, one for each part.",
        "A multivalued attribute can hold several values for the same entity. A department may have several locations, so location is multivalued. It's drawn as a double oval, an oval inside an oval.",
        "Keep composite and multivalued apart. An address split into street, city and postal code is composite: one address, made of parts. Several phone numbers is multivalued: many values of the same kind.",
        "A derived attribute can be worked out from other data. Age can be worked out from birth date. The number of employees in a department can be found by counting them. A derived attribute is drawn as a dashed oval.",
        "And a key attribute has a value that is unique for each entity. Its name is underlined. An employee's SIN is a key. An activity's number is a key. A department actually has two keys, because its number and its name are both unique.",
        { q: "A gentle question. A student may have several hobbies, like swimming and reading. What kind of attribute is hobbies?", a: "Multivalued. Several values for one student, so it's drawn as a double oval." }] },
      { t: 'Relationships', lines: [
        "Entities don't sit alone. They're connected by relationships. A relationship type is drawn as a diamond, with lines to the rectangles it connects, and it usually comes from a verb.",
        "Our world has six. An employee manages a department. An employee works for a department. A department runs activities. An employee volunteers for activities. An employee supervises other employees. And a dependent belongs to an employee.",
        "The degree of a relationship is how many entity types take part. Most are binary: two entity types. A ternary relationship has three. And a relationship can even connect an entity type to itself.",
        "That last kind is called recursive, or unary. Supervision is recursive: it connects Employee to Employee. To keep it clear, each side gets a role name. One employee is the supervisor. The other is the supervisee.",
        "A relationship can have attributes of its own, describing the connection rather than either side. When an employee volunteers for an activity, we track hours per week. Those hours don't belong to the employee alone, or to the activity alone. They belong to the pair. So hours is an attribute of Volunteers.",
        "In the same way, a manager's start date belongs to Manages, the relationship, and not to the employee."] },
      { t: 'How many on each side', lines: [
        "The cardinality ratio says how many entities one entity can be linked to through a relationship. There are three ratios: one to one, one to N, and M to N.",
        "Manages is one to one. A department has one manager, and an employee manages at most one department.",
        "Works for is N to one. Many employees work in a department, but each employee is assigned to just one department.",
        "Runs is one to N. A department runs a number of activities, and each activity is run by a single department.",
        "Volunteers is M to N. An employee may volunteer for several activities, and an activity has many volunteers.",
        "Supervision is one to N. One supervisor, many supervisees. And an employee can have many dependents, while each dependent belongs to one employee, so that's one to N as well.",
        "A few more from the quiz, to feel the rhythm. A user on Twitter and their tweets: one to N. A course and its prerequisites: M to N, and recursive, because a prerequisite is also a course. Users following other users: M to N, and recursive again.",
        { q: "A gentle question. Each tweet has one author, and an author writes many tweets. What's the cardinality ratio?", a: "One to N. One user, many tweets." }] },
      { t: 'Total and partial participation', lines: [
        "The ratio tells us the most an entity can take part in. Participation tells us whether it has to take part at all.",
        "Total participation means every entity of that type must take part. It's drawn as a double line between the rectangle and the diamond. Partial participation means some may not, and that's a single line.",
        "Every department must have a manager, so Department's line to Manages is double. But most employees manage nothing, so Employee's line to Manages is single.",
        "Every employee is assigned to a department: a double line. Every activity is run by a department: a double line. Every dependent belongs to an employee: a double line. But an employee may volunteer for nothing, and may have no dependents. Those lines are single.",
        "Total participation has another name: existence dependency. The entity can't exist without being related.",
        "Together, the cardinality ratio and participation are called the structural constraints.",
        "When you read requirements, listen for the small words. Each, must, every, and is assigned point to total participation. May, can, and zero or more point to partial.",
        { q: "A gentle question. Existence dependency is another name for what?", a: "Total participation. Drawn as a double line." }] },
      { t: 'Weak entities', lines: [
        "Now, the dependents. A dependent is recorded only by first name, gender, birth date and relationship. Two different employees could each have a dependent named Alex. So a first name alone can't identify a dependent.",
        "Dependent is a weak entity type. It can only be identified together with the employee it belongs to, which is called its owner.",
        "A weak entity type is drawn as a double rectangle. The relationship that connects it to its owner, the identifying relationship, is a double diamond. And its partial key, the first name, is underlined with a dashed line, because it's only unique among one employee's dependents.",
        "The full key of a dependent is the owner's SIN plus the dependent's first name. And a weak entity always participates totally in its identifying relationship. There's no dependent without an employee.",
        "So a weak entity meets two conditions. It's existence dependent on its owner. And its key comes, at least partly, from the owner's key.",
        "That second condition matters. A section of a course must belong to a course, so it's existence dependent. But if each section has its own class code as its key, it doesn't need the course's key to be identified, so it is not weak. Total participation alone never makes an entity weak. Weakness is about the key.",
        { q: "A gentle question. A section must belong to a course, but it has its own unique class code. Is section a weak entity?", a: "No. It's existence dependent, but its key doesn't come from the course." }] },
      { t: 'Reading a diagram', lines: [
        "One exam skill is reading a diagram and answering true, false or maybe. The rule for maybe is simple: answer maybe when the diagram doesn't show a statement to be true, but doesn't prove it false either.",
        "Let's try a few against our university world, slowly.",
        "Every department must have a manager. Look at the line from Department to Manages. It's double. So, true.",
        "An activity can be run by two different departments. Runs is one to N, with Activity on the N side, so each activity is run by exactly one department. So, false.",
        "An employee may volunteer for no activity at all. The line from Employee to Volunteers is single, which means partial. So, true.",
        "Every employee is supervised by someone. In the diagram, the supervisee side has a single line, so the person at the very top can have no supervisor. False, from the diagram. If the requirements say each employee has a supervisor, you could argue for a double line instead. Whatever you choose, write down your assumption."] },
      { t: 'From words to a diagram', lines: [
        "On the exam you may be given a paragraph of requirements and asked to draw the diagram. Here's a calm way to do it.",
        "First, the entities and relationships. Nouns that have data of their own become entity types. Verbs between them become relationships. Nouns like manager or supervisor are usually roles, not new entity types.",
        "Then the ratios and participation, from words like one, several, each, must and may.",
        "Then the attributes, and what kind each one is. Then the keys. If something can't be identified on its own, it's a weak entity.",
        "And through all of it, write down your assumptions. If the text is unclear, a sensible assumption, clearly stated, earns credit.",
        "Here's a worksheet example to picture. A social network user has a user ID, a name, an email and a phone number. Users can be friends with other users. Users post messages, and they can like other users' messages.",
        "That gives two entity types, User and Message. Friend of is a recursive M to N relationship on User. Posts is one to N from User to Message, and every message must have an author, so Message participates totally. And Likes is M to N between User and Message, partial on both sides."] },
      { t: 'Mapping: the entities', lines: [
        "Now we turn the diagram into tables. There are seven steps, always in the same order. Let's walk through them slowly, building the university's tables as we go.",
        "Step one: each strong entity type becomes a table. It keeps its simple attributes. A composite attribute contributes only its parts, so name becomes first name and last name. And the key becomes the primary key.",
        "So we get Department, with its number and its name. Employee, with SIN, first name, last name, address, salary, gender and birth date. And Activity, with its number, its name and its location.",
        "Step two: each weak entity type becomes a table, and it takes its owner's primary key as a foreign key. Its primary key is the owner's key plus the partial key.",
        "So Dependent gets the employee's SIN, then the dependent's first name, gender, birth date and relationship. Its primary key is the SIN and the first name, together."] },
      { t: 'Mapping: one to one, and one to N', lines: [
        "Step three is for one to one relationships. Put a foreign key on one side, preferably the side with total participation. Every department has a manager, so Department gets the manager's SIN, along with the relationship's attribute, the start date.",
        "Step four is for one to N relationships. The foreign key goes on the N side. Each employee works for one department, so Employee gets the department number. Each activity is run by one department, so Activity gets the department number too.",
        "Supervision is one to N as well, and recursive. Each supervisee has one supervisor, so Employee gets one more column: its supervisor's SIN, renamed so the role is clear.",
        "Why the N side? Because each row on the N side points to exactly one row on the one side, and a single value fits in a single column. On the one side you would need a list, and a list in a cell breaks first normal form.",
        "So a one to N relationship never gets a table of its own.",
        { q: "A gentle question. Works for is one to N. Which table gets the foreign key?", a: "Employee, the N side. Each employee stores its one department number." }] },
      { t: 'Mapping: the new tables', lines: [
        "Step five is for M to N relationships, and these get a new table. It holds the primary keys of both sides as foreign keys, and together they form its primary key. The relationship's own attributes go there too.",
        "So Volunteers becomes a table called Volunteer, with the employee's SIN, the activity number, and the hours. Its key is the SIN and the activity number together.",
        "Step six is for multivalued attributes. Each one gets its own table, holding the owner's key and the value, which together form the key. So the department locations become a table called Dep Location, with the department number and one location per row.",
        "Step seven is for relationships with three or more participants. They get their own table, holding the keys of all of them. In the textbook, Supply connects a supplier, a project and a part, with a quantity. Its table holds all three keys, and the quantity.",
        "And that's the whole university, in six tables. Department. Employee. Activity. Dependent. Dep Location. And Volunteer.",
        "Marks are usually lost in three places: forgetting the table for the multivalued locations, putting hours into Employee, or giving a one to N relationship a table it doesn't need.",
        { q: "A gentle question. Where do the volunteer hours go?", a: "In the Volunteer table, beside the employee's SIN and the activity number. Never in Employee." }] },
      { t: 'Going backwards', lines: [
        "Sometimes the exam goes the other way: here are the tables, now draw the ER diagram. No worksheet covered this, so here are the clues, one at a time.",
        "A table whose key contains no foreign key was a strong entity.",
        "A table whose key is an owner's key plus something extra was a weak entity, and the extra part is its partial key.",
        "A table whose key is made of two foreign keys was an M to N relationship, and any other columns were the relationship's attributes. Three or more foreign keys in the key means a relationship with that many participants.",
        "A table holding only an owner's key and one value was a multivalued attribute.",
        "And a foreign key outside the key was a one to N relationship, with that table on the N side. If the foreign key is not null, that side participates totally. If it's unique, the relationship is one to one. And if it points back to its own table, the relationship is recursive.",
        "Tables can't show everything a diagram can. Whether every course must have a section, for example, isn't visible in the tables. So once again, state your assumptions."] },
      { t: 'One last slow walk', lines: [
        "Let's take one last slow walk through the shapes. You don't have to do anything. Just let them go by.",
        "A rectangle is an entity type. A double rectangle is a weak entity type.",
        "A diamond is a relationship. A double diamond is the identifying relationship of a weak entity.",
        "An oval is an attribute. Underlined, it's a key. Underlined with dashes, a partial key. A double oval is multivalued. A dashed oval is derived. And an oval with little ovals hanging from it is composite.",
        "A single line is partial participation. A double line is total. And the one, the N and the M beside the diamond give the cardinality ratio.",
        "And the seven steps. Strong entities become tables. Weak entities take their owner's key. One to one: a foreign key on the total side. One to N: a foreign key on the N side. M to N: a new table. Multivalued: a new table. Three or more participants: a new table.",
        "Rectangles, ovals, diamonds and lines. That's all it is."] },
      { t: 'Good night', lines: [
        "That's the end of this bonus episode. You already know more of this than you think, and you'll know it a little better when you wake up.",
        "Let the diagram fade. Let the shapes go soft. There's nothing more to do tonight.",
        "Good night, and good luck on Sunday."] }
    ]
  }
];
