/* plan-data: the study plan from Wednesday night (Dec 9) to the exam. Task: [id, text, route|anchor or null, minutes, must-do] */
App.PLAN = [
  {
    id: 'wed', date: '2026-12-09', name: 'Wednesday night', theme: 'The relational model and relational algebra', pod: 'wed', blocks: [
      { from: '22:15', to: '23:05', t: 'The relational model', tasks: [
        ['w1', 'Watch the video lesson: the relational model', 'watch|ls-model', 5, 1],
        ['w2', 'Read the chapter: terms, keys, integrity constraints. Mark each section understood', 'model', 35, 1],
        ['w3', 'Class Quiz 1 from scratch, then read why each answer is right', 'quizzes|qz-q1', 15, 1],
        ['w4', 'Drill: possible keys from an instance (do 5)', 'drills|dr-keysinst', 10, 0]] },
      { from: '23:05', to: '23:45', t: 'Start relational algebra', tasks: [
        ['w5', 'Watch the video lesson: relational algebra', 'watch|ls-ra', 5, 1],
        ['w6', 'Read σ select, π project and the joins', 'ra|ra-sp', 30, 1]] },
      { from: '23:45', t: 'Bed', bed: 1, tasks: [['w12', '', 'podcast|pod-wed', 13, 0]] }
    ]
  },
  {
    id: 'thu', date: '2026-12-10', name: 'Thursday', theme: 'The longest day: finish algebra, then SQL, ER modelling and normalization part 1', pod: 'thu', blocks: [
      { from: '09:00', to: '10:30', t: 'Finish relational algebra', tasks: [
        ['t0a', 'Rename ρ, self-joins and the set operators ∪ ∩ −', 'ra|ra-rename', 15, 1],
        ['w7', 'Division (÷) for "all / every" questions, with the worked example', 'ra|ra-division', 20, 1],
        ['w8', 'Run three or four expressions in the RA lab', 'ra|ra-lab', 15, 0],
        ['w9', 'Class Quiz 2', 'quizzes|qz-q2', 15, 1],
        ['w10', 'Drill: predict the result size (do 5)', 'drills|dr-ra', 10, 0],
        ['w11', 'Playbook: how to answer a relational algebra question', 'playbook|pb-ra', 10, 1]] },
      { from: '10:45', to: '14:30', t: 'SQL queries (take two 10-minute breaks)', tasks: [
        ['t1', 'Watch the video lesson: SQL queries', 'watch|ls-sql', 8, 1],
        ['t2', 'Order of a SELECT, WHERE, ORDER BY and joins', 'sql|sql-order', 40, 1],
        ['t3', 'Subqueries, set operators, GROUP BY and HAVING', 'sql|sql-subq', 50, 1],
        ['t4', 'Division in SQL (double NOT EXISTS), then INSERT, UPDATE, DELETE', 'sql|sql-division', 25, 1],
        ['t5', 'Auto-checked SQL exercises: the hot ones first', 'sql|sql-ex', 45, 1],
        ['t6', 'Class Quizzes 3 and 4', 'quizzes|qz-q3', 30, 1],
        ['t7', 'Drills: NULL traps and three-valued logic', 'drills|dr-sql', 15, 0],
        ['t8', 'Playbook: how to answer a write-the-SQL question', 'playbook|pb-sql', 10, 1]] },
      { from: '15:15', to: '18:00', t: 'ER modelling', tasks: [
        ['t9', 'Watch the video lesson: ER modelling', 'watch|ls-er', 7, 1],
        ['t10', 'Chen notation, relationships, participation, weak entities, reading a diagram', 'er|er-notation', 40, 1],
        ['t11', 'Worked example: from requirements to an ER model', 'er|er-design', 25, 1],
        ['t12', 'ER → relational in 7 steps, and the reverse', 'er|er-map', 35, 1],
        ['t13', 'Class Quiz 5', 'quizzes|qz-q5', 15, 1],
        ['t14', 'Drill: ER → relational mapping (do 5)', 'drills|dr-ermap', 15, 0],
        ['t15', 'Playbook: ER questions', 'playbook|pb-er', 15, 1]] },
      { from: '19:15', to: '21:30', t: 'Normalization, part 1', tasks: [
        ['t16', 'Watch the video lesson: normalization', 'watch|ls-norm', 7, 1],
        ['t17', 'Update anomalies, 1NF, FDs; full, partial and transitive dependencies', 'norm|norm-why', 40, 1],
        ['t18', '2NF, 3NF, BCNF, and the worked example FIRST → 3NF', 'norm|norm-nf', 35, 1],
        ['t19', 'Drills: attribute closure, then candidate keys', 'drills|dr-closure', 20, 1],
        ['t20', 'Flashcards for everything so far (optional)', 'cards', 20, 0]] },
      { from: '22:30', t: 'Bed', bed: 1, tasks: [['t21', '', 'podcast|pod-thu', 12, 0]] }
    ]
  },
  {
    id: 'fri', date: '2026-12-11', name: 'Friday', theme: 'Finish normalization; transactions; constraints, triggers, security and recovery', pod: 'fri', blocks: [
      { from: '09:00', to: '10:45', t: 'Normalization, part 2', tasks: [
        ['f1', 'Non-loss decomposition, Rissanen\'s rules, MVDs and 4NF', 'norm|norm-decomp', 35, 1],
        ['f2', 'Normalization workbench: run two course examples', 'norm|norm-lab', 15, 0],
        ['f3', 'Class Quiz 6', 'quizzes|qz-q6', 15, 1],
        ['f4', 'Drills: highest normal form, does the FD hold', 'drills|dr-nf', 20, 1],
        ['f5', 'Playbook: normalization questions', 'playbook|pb-norm', 15, 1]] },
      { from: '11:00', to: '13:45', t: 'Transactions (the review called them "very important")', tasks: [
        ['f6', 'Watch the video lesson: transactions', 'watch|ls-txn', 8, 1],
        ['f7', 'What a transaction is, ACID, the concurrency problems', 'txn|txn-basics', 35, 1],
        ['f8', 'Schedules, conflict serializability, locking and 2PL', 'txn|txn-serial', 45, 1],
        ['f9', 'Class Quizzes 9 and 10', 'quizzes|qz-q9', 30, 1],
        ['f10', 'Drills: ACID, conflicts, serializability, 2PL', 'drills|dr-txn', 30, 1],
        ['f11', 'Playbook: transaction questions', 'playbook|pb-txn', 15, 1]] },
      { from: '14:30', to: '17:15', t: 'Constraints, triggers, security and recovery', tasks: [
        ['f12', 'Watch the video lessons: DDL, then triggers and functions', 'watch|ls-ddl', 10, 1],
        ['f13', 'DDL and constraints: the concepts only, no syntax to memorise', 'ddl|ddl-create', 25, 1],
        ['f14', 'Triggers and functions (the Assignment 2 ideas)', 'trig|trig-what', 35, 1],
        ['f15', 'Class Quiz 8', 'quizzes|qz-q8', 15, 1],
        ['f16', 'Drills: foreign key actions, trigger behaviour', 'drills|dr-fk', 15, 0],
        ['f17', 'Playbook: constraints and triggers', 'playbook|pb-trig', 10, 0],
        ['f18', 'Watch the video lesson: security and recovery', 'watch|ls-secrec', 5, 1],
        ['f19', 'Read: GRANT / REVOKE, SQL injection, WAL, UNDO / REDO, checkpoints', 'secrec|secrec-dbms', 30, 1],
        ['f20', 'Drill: crash recovery, UNDO / REDO', 'drills|dr-recovery', 10, 1],
        ['f21', 'Playbook: recovery questions', 'playbook|pb-rec', 10, 0]] },
      { from: '19:30', to: '20:30', t: 'Pull it together', tasks: [
        ['f22', 'Flashcards: one full pass', 'cards', 30, 1],
        ['f23', 'Mock exam in sprint mode (15 minutes)', 'exam', 15, 1],
        ['f24', 'Practice: redo everything you got wrong', 'practice', 15, 0]] },
      { from: '22:30', t: 'Bed', bed: 1, tasks: [['f25', '', 'podcast|pod-fri', 12, 0]] }
    ]
  },
  {
    id: 'sat', date: '2026-12-12', name: 'Saturday', theme: 'A full exam rehearsal, then fix your weak spots', pod: 'sat', blocks: [
      { from: '09:00', to: '11:45', t: 'Exam rehearsal', tasks: [
        ['s1', 'Full mock exam: 2 hours, timed, no notes', 'exam', 120, 1],
        ['s2', 'Mark it: read every explanation, self-mark the short answers against the model answers', 'exam', 40, 1]] },
      { from: '13:00', to: '16:00', t: 'Fix weak spots', tasks: [
        ['s3', 'Practice: "Missed last time" until it is empty', 'practice', 40, 1],
        ['s4', 'Drills in the chapter you scored lowest on', 'drills', 30, 1],
        ['s5', 'Catch up: any ★ task from earlier days that is still unticked', 'plan|plan-left', 45, 1],
        ['s6', 'Playbook: the time plan and the "explain" answer type; write two model answers from memory', 'playbook|pb-explain', 45, 1]] },
      { from: '16:30', to: '17:30', t: 'Read it all once', tasks: [
        ['s7', 'Cheat sheet, top to bottom', 'cheat', 45, 1],
        ['s8', 'Possible bonus: know your instructor\'s name and the Head of the School of Computer Science (check the SoCS website)', null, 5, 0]] },
      { from: '20:00', to: '21:00', t: 'Light evening, nothing new', tasks: [
        ['s9', 'Flashcards: only the ones you don\'t know yet', 'cards', 30, 0],
        ['s10', 'Pack: student card, pens, pencils, eraser, water. Set two alarms', null, 5, 1]] },
      { from: '22:00', t: 'Bed (asleep by 10:30)', bed: 1, tasks: [['s11', '', 'podcast|pod-sat', 4, 0]] }
    ]
  },
  {
    id: 'sun', date: '2026-12-13', name: 'Sunday: exam day', theme: 'Exam 8:30–10:30am in ROZH 101 (Rozanski)', blocks: [
      { from: '06:45', to: '07:45', t: 'Before you leave', tasks: [
        ['u1', 'Breakfast. No new topics today', null, 15, 0],
        ['u2', 'Last-minute revision mode', 'revise', 35, 1]] },
      { from: '07:50', to: '08:30', t: 'Go', tasks: [
        ['u3', 'Leave for ROZH 101 and be seated by 8:15', null, 0, 1]] }
    ]
  }
];
