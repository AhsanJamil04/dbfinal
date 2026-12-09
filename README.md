# dbfinal: CIS*3530 Database Systems exam route

An interactive study site for the CIS*3530 (Fall 2026) final exam. It is plain HTML, CSS and JavaScript, with no build step.

## What's inside

- **Nine chapters**, one per syllabus topic: relational model, relational algebra, SQL, ER modelling, normalization, DDL and constraints, triggers and functions, transactions, and security and recovery.
- **Live labs that run in the browser:**
  - a SQL playground (sql.js with PostgreSQL rules emulated)
  - a relational algebra evaluator
  - an ER diagram builder
  - a normalization workbench
  - a schedule and precedence-graph analyzer
  - a two-phase-locking simulator
  - a recovery log lab
- **Worked examples** with Next, Previous, Reset and Show solution controls.
- **Class quizzes 1–6 and 8–10** with their data, the original options, the answer key and explanations.
- **Study tools:** a searchable cheat sheet and glossary, Leitner flashcards, a practice question bank, a timed mock exam, last-minute revision mode, bookmarks and progress tracking. Progress is saved in `localStorage`.
- Light and dark themes, and a responsive layout.

## Run it

Serve the folder with any static server, then open the address it prints:

```bash
python3 -m http.server 8000
```

The SQL engine (`sql.js` 1.10.3) loads from cdnjs, so the SQL labs need an internet connection.

## Layout

| Path | Contents |
| --- | --- |
| `index.html` | Page shell and script order |
| `css/app.css` | All styles |
| `js/core.js` | Storage, router, search and shared widgets |
| `js/ra.js` | Relational algebra lab |
| `js/sqlplay.js` | SQL lab |
| `js/norm.js` | Normalization lab |
| `js/txn.js` | Transaction and locking labs |
| `js/er.js` | ER lab |
| `js/datasets.js` | Course datasets |
| `js/ch-*.js` | Chapter content |
| `js/bank.js` | Flashcards and the practice question bank |
| `js/tools.js` | Home, cheat sheet, flashcards, practice, mock exam, revision and bookmarks |
| `js/quizzes.js` | Class quizzes |
| `js/boot.js` | Search index, theme and start-up |
