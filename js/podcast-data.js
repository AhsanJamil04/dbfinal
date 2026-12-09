/* podcast-data: the Bedtime Databases scripts. Plain strings are read by the host; {q, a} is a recall question
   (read by the co-host), a pause to answer in your head, then the answer. tools/make-podcast.js records them. */
App.PODCAST = [
  {
    id: 'wed', night: 'Wednesday night', date: '2026-12-09', title: 'Tables, algebra and queries',
    blurb: 'The relational model, keys and integrity, relational algebra, and how SQL queries really run, NULLs and grouping included.',
    segs: [
      { t: 'Welcome', lines: [
        "Hi, and welcome to Bedtime Databases, a short series to help you get ready for the CIS 3530 final exam on Sunday morning.",
        "There are four episodes, one for each night before the exam. Tonight, Wednesday, we cover the relational model, relational algebra and SQL queries. Thursday is database design: ER modelling and normalization. Friday is constraints, triggers, transactions, security and recovery. And Saturday is a short, calm recap of everything, the night before the exam.",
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
        "That's plenty for tonight. Tomorrow night, we'll design databases: ER diagrams and normalization. For now, let it all settle. Good night."] }
    ]
  },
  {
    id: 'thu', night: 'Thursday night', date: '2026-12-10', title: 'Designing a database',
    blurb: 'ER diagrams in Chen notation, the seven mapping steps, functional dependencies and closures, and normal forms from first to fourth.',
    segs: [
      { t: 'Welcome back', lines: [
        "Welcome back to Bedtime Databases. This is the Thursday episode, all about design: drawing ER diagrams, turning them into tables, and normalizing those tables.",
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
      { t: 'Winding down', lines: [
        "Let's slow down. Here is the exam method for normalization, nice and slow.",
        "One: find the candidate keys with closures. Two: label each dependency as full, partial or transitive. Three: name the highest normal form. A partial dependency stops you at first, a transitive one stops you at second, and a determinant that isn't a candidate key stops you at third. Four: decompose, and say why it is non-loss.",
        "And for ER: rectangles, ovals and diamonds. Doubles mean weak, multivalued or total. Foreign keys go on the N side, and M to N gets its own table.",
        "Tomorrow night: constraints, triggers, transactions, security and recovery. That's enough for tonight. Sleep well."] }
    ]
  },
  {
    id: 'fri', night: 'Friday night', date: '2026-12-11', title: 'Keeping data correct and safe',
    blurb: 'Constraints and triggers, transactions and ACID, serializability and two-phase locking, security, and crash recovery.',
    segs: [
      { t: 'Welcome', lines: [
        "Welcome to the Friday episode of Bedtime Databases. Tonight is about keeping data correct and safe: constraints and triggers, transactions and locking, security, and recovery after a crash.",
        "A warm-up from last night: in a one to N relationship, the foreign key goes on the N side. Good. Let's begin."] },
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
      { t: 'Winding down', lines: [
        "Let's slow right down.",
        "A primary key is unique and not null. Foreign keys protect references, and deleting a referenced parent is rejected by default.",
        "Triggers are event, condition, action. NEW for insert and update, OLD for update and delete.",
        "ACID. A conflict needs different transactions, the same item, and a write. No cycle means serializable. Two-phase locking means serializable, strict means no dirty reads, and deadlock can still happen.",
        "Committed means redo, never committed means undo, and anything committed before the checkpoint can be left alone.",
        "That's the whole course covered. Tomorrow night is the short final episode: just the most important reminders. Good night."] }
    ]
  },
  {
    id: 'sat', night: 'Saturday night', date: '2026-12-12', title: 'The night before',
    blurb: 'A short, calm recap: exam logistics, the ten traps that cost the most marks, and what to do if you get stuck.',
    segs: [
      { t: 'The night before', lines: [
        "Hi. This is the last episode of Bedtime Databases, the night before the exam. It's short and gentle. Nothing new tonight, just the reminders that earn marks.",
        "First, the practical bits. The exam is tomorrow, Sunday, from eight thirty to ten thirty in the morning, in Rozanski Hall, room 101. Set two alarms, have your student card ready, and plan to arrive ten minutes early.",
        "The paper has a multiple choice section, then four or five short answers, which carry more of the marks. Read the whole paper first. In multiple choice, read every option, and never leave a blank. In the short answers, show your method, because the steps earn marks even when the final answer slips."] },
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
  }
];
