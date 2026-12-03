# Project context & handover

**Read this at the start of every task. Update it in the same PR as any change that alters
what's below** (status, a decision, a lesson learned, the backlog). It is the memory of the
project between sessions; `CLAUDE.md` holds the always-on rules, this file holds the history
and the why. Last updated: 2026-12-03, PR #24 (parent rows in the spreadsheet table).

---

## 1. Snapshot

| What           | Where / value                                                                                                                                   |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| Repository     | `git@github.com:kurniecloud/gantt-chart.git` (public), default branch `main`                                                                    |
| Live site      | https://kurniecloud.github.io/gantt-chart/ (deployed by `.github/workflows/deploy.yml` on `main`)                                               |
| Product owner  | GitHub user **kurniecloud** — sets priorities, answers design questions, merges PRs                                                             |
| Stack          | Vite 8 · React 19 · TypeScript 6 (strict) · Zustand 5 + immer 11 · `@tanstack/react-virtual` 3 · `react-day-picker` 10 · `date-fns` 4 · `idb` 8 |
| Tests          | Vitest 5 + Testing Library (538 tests, 40 files) · Playwright 1.64 Chromium (42 e2e)                                                            |
| Runtime        | Node 26 LTS (`.nvmrc`), npm 11                                                                                                                  |
| Schema version | **5** (`src/domain/project.ts`, migrations in `src/persistence/migrations.ts`)                                                                  |
| Bundle         | ~426 KB JS / 134 KB gzipped (PR #22)                                                                                                            |

### History of merged work

| PR       | Branch                                 | What it delivered                                                                                                                                                                                                                                                                                                                                                      | Spec                                                                                      |
| -------- | -------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| #1       | `chore/initial-scaffold`               | Vite/React/TS scaffold, domain types + calendar maths, store with undo/redo, IndexedDB autosave, CI + Pages deploy, Claude Code setup                                                                                                                                                                                                                                  | —                                                                                         |
| #2       | `feat/task-list`                       | Title + description header, nested task list, add/edit/delete dialogs, weekday-only date pickers, priority, schema v2                                                                                                                                                                                                                                                  | [task-list-and-timeline](specs/task-list-and-timeline.md)                                 |
| #3       | `feat/timeline`                        | Daily/weekly weekday-only timeline, bars, today highlight, shared sticky scroll area, virtualization                                                                                                                                                                                                                                                                   | same                                                                                      |
| #4       | `feat/import-milestones-critical-path` | JSON import/export, milestones, dependencies, critical path toggle, "(nD)" labels, visual polish, scroll-jump fix, schema v3                                                                                                                                                                                                                                           | [import-export-milestones-critical-path](specs/import-export-milestones-critical-path.md) |
| #5       | `feat/dependency-arrows`               | Arrows (grey / amber when broken), "Is Blocked By" / "Is Blocking", driving-chain critical path, weekly gridline fix, new colours                                                                                                                                                                                                                                      | [dependency-arrows](specs/dependency-arrows.md)                                           |
| #6       | `feat/drag-and-actuals`                | Drag rows to reorder/nest (+ keyboard), drag/resize bars, planned vs actual dates + blue line, blocking critical-path refresh, schema v4                                                                                                                                                                                                                               | [drag-and-actuals](specs/drag-and-actuals.md)                                             |
| #7       | `docs/context-handover`                | This handover document                                                                                                                                                                                                                                                                                                                                                 | —                                                                                         |
| #8       | `feat/summaries-actual-toggle`         | Project totals above "Task Name", milestone count, "Actual Dates" toggle, milestone ◆ stacking fix                                                                                                                                                                                                                                                                     | [summaries-and-actual-toggle](specs/summaries-and-actual-toggle.md)                       |
| #9       | `fix/focus-ring-task-count`            | Focus ring only after real keyboard use (not Shift/⌘ after a click); totals count top-level tasks (hover: main / edge); Title Case labels                                                                                                                                                                                                                              | [summaries-and-actual-toggle](specs/summaries-and-actual-toggle.md)                       |
| #10      | `feat/end-date-needs-start`            | End Date disabled until its Start Date is set (Planned and Actual); clearing a start clears its end; every doc rewritten to current behaviour                                                                                                                                                                                                                          | [end-date-needs-start](specs/end-date-needs-start.md)                                     |
| #11      | `feat/task-remarks`                    | "Remarks" text box in the task dialog, below Priority; removed all mentions of other products from the docs; JSON made the only import/export format (CSV, XML and image/PDF export dropped from the roadmap)                                                                                                                                                          | [task-remarks](specs/task-remarks.md)                                                     |
| #12      | `docs/fix-pr-numbers`                  | Corrected the PR numbers in the docs                                                                                                                                                                                                                                                                                                                                   | —                                                                                         |
| #13      | `feat/new-project`                     | "New" button left of Import: offers to export, then empties the project (one undo); focus returns to the opener after every dialog                                                                                                                                                                                                                                     | [new-project](specs/new-project.md)                                                       |
| #14      | `feat/json-editor`                     | "JSON Editor" button right of Export: the whole project as the export file's text, with Validate / Cancel / Save, for when files are blocked                                                                                                                                                                                                                           | [json-editor](specs/json-editor.md)                                                       |
| #15      | `feat/task-owner`                      | "Owner" text box above "Is Blocked By" (suggests names already used), shown in the bar tooltip; schema 5                                                                                                                                                                                                                                                               | [task-owner](specs/task-owner.md)                                                         |
| #16      | `feat/resizable-task-panel`            | Draggable divider between the task panel and the timeline (320 px up to half the window, remembered per browser; keyboard and double-click reset; none on phones). Also: Milestones calendar days centred under their weekdays (as in the task dialog), calendar arrows and today in the theme accent, an open calendar no longer stretches the box beside it          | [resizable-task-panel](specs/resizable-task-panel.md)                                     |
| #17      | `ci/workflow-permissions`              | CI workflow limited to a read-only token (`permissions: contents: read`), closing the code-scanning alert                                                                                                                                                                                                                                                              | —                                                                                         |
| #18, #19 | `feat/milestone-auto-sort`             | Milestones dialog keeps its rows in date order as dates are picked or cleared (cleared → bottom, same day keeps its order, the moved row flashes and is scrolled into view); Save keeps that order. Every date field now keeps focus after a pick or Clear                                                                                                             | [milestone-auto-sort](specs/milestone-auto-sort.md)                                       |
| #20      | `feat/spreadsheet-copy`                | JSON Editor **Spreadsheet** button: the project as a read-only table (title, description, tasks with outline Ids 1 / 1.1 / 1.1.1, status, owner, links, milestones) and **Copy Table**, which copies a formatted table (text stays text, real dates, indents, multi-line remarks in one cell) plus tab-separated text. Dialog buttons wrap on phones                   | [spreadsheet-copy](specs/spreadsheet-copy.md)                                             |
| #21      | `feat/copy-paste-tasks`                | **Copy / paste tasks**: right-click a row (Copy, Paste as Subtask; Paste on the "+" row) or Ctrl/Cmd+C / V on the hovered (or focused) row; copies the task with all subtasks (name, planned dates, owner, priority); pastes as last subtask or at the end, one undo; message under the task panel, pasted rows flash                                                  | [copy-paste-tasks](specs/copy-paste-tasks.md)                                             |
| #22      | `fix/copy-paste-targets`               | Copy / paste fixes after the owner's test in Chrome (browser's own menu, shortcut did nothing): the empty space below "+" is the bottom area (menu + paste); shortcuts hit-test the row under the pointer at key time and use the focused row only after list navigation keys; "Point at a task to copy it." instead of silence; listeners on the window capture phase | [copy-paste-tasks](specs/copy-paste-tasks.md)                                             |
| #23      | `feat/spreadsheet-durations`           | Spreadsheet table: **Planned Duration** and **Actual Duration** columns after each end date — weekdays from start to end, both counted (the task list's "(nD)"), as "5D"; only when both dates are set                                                                                                                                                                 | [spreadsheet-copy](specs/spreadsheet-copy.md)                                             |
| #24      | `feat/spreadsheet-parent-rows`         | Spreadsheet table: a task with subtasks shows **only its Task Id and its name merged across the other columns**; its dates, durations, status, owner, links, priority and remarks are left out                                                                                                                                                                         | [spreadsheet-copy](specs/spreadsheet-copy.md)                                             |

### What the app does today (user's view)

- Project **title + description** edited in place; **New** (offers to export, then empties the
  project); **Import / Export** a `.gantt.json` file; **JSON Editor** (the same text edited in a
  dialog, for when files are blocked; **Spreadsheet** shows it as a table and **Copy Table** copies
  it for a spreadsheet); Undo / Redo (buttons and Cmd/Ctrl+Z, Shift+Cmd/Ctrl+Z, Ctrl+Y). Autosaves to the browser.
- **Totals** above "Task Name": "5 Tasks · Planned 45D · Actual 30D" — top-level tasks (hover:
  "5 Main Tasks, 10 Edge Tasks (Without Subtasks)"), and the project's length in weekdays
  (earliest start → latest finish; actual runs to today while in progress). Hover for the dates.
- **Task list** (left): **resizable** by dragging its right edge (320 px up to half the window,
  remembered per browser; fixed on phones); nested to any depth, collapse/expand, "(nD)" weekday count in the
  priority's text colour, ⊕ add subtask, ✕ delete (confirm, warns about subtasks), "+" row.
  Reorder/nest by dragging the ⋮⋮ grip or Alt+Shift+arrows. **Copy / paste** a task with its
  subtasks: right-click menu or Ctrl/Cmd+C / V on the hovered row (a message confirms it).
- **Task dialog**: name, **Planned** box and **Actual** box (weekday-only pickers; each End Date
  is disabled until its Start Date is set), **Owner** (one name, suggestions from names already
  used; also in the bar tooltip), "Is Blocked By" / "Is Blocking" links, priority
  (None / Urgent / High / Normal / Low), Remarks (plain text, seen only in the dialog).
- **Timeline** (right): Daily / Weekly, Today, ±10 years, weekends hidden; bars coloured by
  priority, parents as brackets; drag to move, edges to resize; grey link arrows (dashed amber
  when dates break a link); blue actual-dates line; light-yellow today; light-green milestones
  with ◆ markers; **Milestones** dialog (rows re-sort by date as dates are picked or cleared, a
  cleared one drops to the bottom, the moved row flashes) with "5 Milestones · 3 Upcoming" beside the button;
  **Actual Dates** toggle button (show/hide the blue lines, remembered per browser); **Critical
  Path** toggle (red line, live, input blocked while recalculating).

---

## 2. How we work (agreed with the product owner)

1. **Each request is a batch of features.** For every batch: _analyse → find gaps and
   conflicting requirements → ask the open questions → state the defaults you'll use → plan →
   build → verify → one PR._
2. **Questions** go through the question tool: at most 4 at a time, each with the recommended
   option first and labelled "(Recommended)", short descriptions of the consequences. Smaller
   points are not asked — list them as defaults the owner can override. The owner has picked
   the recommendation most of the time, but not always (e.g. parent bars _not_ draggable,
   weekend dates _not selectable_), so never assume.
3. **Spec first**: each batch gets `docs/specs/<slug>.md` with a dated **Decisions** table,
   behaviour, data-model changes and out-of-scope.
4. **Changed decisions are overwritten, not marked** (owner, 2026-11-04). When a decision
   changes an earlier one, rewrite every place that describes it — the older spec's Decisions
   row (with the new date) and its behaviour text, §1 and §3 here, `docs/PRODUCT.md`,
   `docs/ARCHITECTURE.md`, `README.md` and any skill or agent brief — so each doc states only
   what is true now. No strike-through or "supersedes" notes; git history keeps the old text.
5. **One branch and one signed PR per batch** (`feat/…`, `fix/…`, `docs/…`). The owner opens and
   merges it on GitHub (merge commits so far). Then: `git switch main && git pull --ff-only`,
   delete the local branch, branch again for the next batch. **Never push to `main`.**
6. **Verify before reporting**: typecheck, lint, format, unit tests in 3+ timezones, build,
   e2e, and look at the app (light/dark, daily/weekly, phone width). Report in plain language:
   what changed, how it was verified, what wasn't verified, and any trade-offs. Bugs found along
   the way are explained (cause → fix → regression test).
7. **The owner reviews by using the app** and sends screenshots of problems; reproduce them
   exactly (e.g. rebuild the plan from the screenshot as a test fixture) before fixing.
8. Close each turn by offering the natural next step (usually the next roadmap item).

---

## 3. Product decisions (newest first)

Details and rationale are in the linked specs. Each row is the **current** decision, dated when
it was last decided; a changed decision is overwritten here and in its spec (see §2.4).

| Date       | Area                 | Decision                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | Spec                                                                                      |
| ---------- | -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| 2026-12-03 | Spreadsheet copy     | **"Spreadsheet"** button right of Validate in the JSON Editor → **read-only table** of the editor's text + **Copy Table** (formatted table and tab-separated text) + Back to JSON. Columns: Task Id (**outline 1, 1.1, 1.1.1…**), Task Name, Planned Start/End, **Planned Duration**, Actual Start/End, **Actual Duration** (weekdays from start to end, both counted, as "5D"; only when both dates are set), **Status** (Not Started / In Progress = actual start only / Completed = both), **Owner**, Is Blocked By, Is Blocking, Priority, Remarks; plus **title, description and a milestones table** in the same copy. A task **with subtasks** shows **only its Id and its name merged across the other columns** (its own dates, durations, status, owner, links, priority and remarks are left out). | [spreadsheet-copy](specs/spreadsheet-copy.md)                                             |
| 2026-12-01 | Copy / paste tasks   | **Right-click a task row → Copy / Paste as Subtask; the "+" row or the empty space below it → Paste**; or **Ctrl/Cmd+C / V on the row under the mouse** (the focused row right after arrow-key moves in the list). Copies the task **with all subtasks**, only **name, planned start/end, owner, priority**. Paste on a task → **its last subtask**; on "+" or below it → **new task at the end**. Kept **inside the app** (this tab) until the next Copy. **Short message** at the bottom of the task panel (~3 s), **pasted rows flash**. **Task list only** (not bars); phones: **long-press where the browser allows** (not iPhone/iPad).                                                                                                                                                                 | [copy-paste-tasks](specs/copy-paste-tasks.md)                                             |
| 2026-11-28 | Positioning          | Docs, code comments **and UI labels** describe the app on its own terms and **name no other products** (hence "Spreadsheet", not a product name, in the JSON Editor). Scheduling questions the written rules don't cover go to the owner.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | —                                                                                         |
| 2026-11-26 | Milestone order      | The Milestones dialog **re-sorts by date as soon as a date is picked or cleared**; a **cleared** one goes to the **bottom**. Same-day milestones **keep their order** (the one just dated goes after the others); **Save keeps the dialog's order**. A moved row is **scrolled into view and flashes** the accent tint (~1.5 s).                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | [milestone-auto-sort](specs/milestone-auto-sort.md)                                       |
| 2026-11-19 | Task panel width     | **Draggable divider** between the task panel and the timeline: **320 px (the old fixed width) up to half the window**; names use the room and end in "…" only when they don't fit. **Remembered per browser.** **No divider on phones** (fixed 196 px).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | [resizable-task-panel](specs/resizable-task-panel.md)                                     |
| 2026-11-17 | Task owner           | **"Owner" text box directly above "Is Blocked By"**, every task and subtask. **One** free-text name, **suggestions** of names already used in the project. Shown in the **dialog and the bar tooltip** ("· Owner: Ana"), not on rows. Not inherited by subtasks. `Task.owner`, schema 5.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | [task-owner](specs/task-owner.md)                                                         |
| 2026-11-16 | JSON Editor          | **"JSON Editor" to the right of Export**: a big text box with exactly the export file's text. **Validate** runs everything Import checks and shows a message in the dialog (green / red with the reason, line and column for broken JSON). **Cancel** discards edits. **Save** straight away (no confirm), one undo; refuses invalid text and keeps the editor open.                                                                                                                                                                                                                                                                                                                                                                                                                                          | [json-editor](specs/json-editor.md)                                                       |
| 2026-11-09 | New button           | **"New" to the left of Import.** No task or milestone → nothing happens. Otherwise asks to export: **Yes** exports (same as Export) then clears at once, **No** asks to confirm clearing, **Cancel** stops. Clears **everything** (as a first launch); **one undo** restores it.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | [new-project](specs/new-project.md)                                                       |
| 2026-11-06 | Remarks              | **"Remarks" text box below Priority** in the task dialog, for every task and subtask; optional plain text, no limit; **dialog only** (not on rows or the timeline). Stored in the existing `Task.notes`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | [task-remarks](specs/task-remarks.md)                                                     |
| 2026-11-06 | Import / export      | Native `.gantt.json` is the **only** import and export format: no other file, image or PDF formats are planned. Import **replaces** title, description, tasks, links and milestones of the open project (keeps its id), asks first, one undo.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | [import-export-milestones-critical-path](specs/import-export-milestones-critical-path.md) |
| 2026-11-04 | End needs start      | In the task dialog **End Date is disabled until its Start Date is set**, in both boxes, with the hint "Pick a start date first"; **clearing a start clears its end**. No special handling for old end-only tasks.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | [end-date-needs-start](specs/end-date-needs-start.md)                                     |
| 2026-11-04 | Partial dates        | Start only → **one-day bar**; neither → no bar; an end date needs a start (above). End-only data from an old file still draws as a one-day bar.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | same                                                                                      |
| 2026-11-04 | Actual fills planned | An actual start fills an **empty** planned start; an actual end fills an **empty** planned end **only when the planned box has a start**.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | same                                                                                      |
| 2026-11-04 | Docs                 | **Changed decisions are overwritten** in every doc (no superseded text); see §2.4.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | —                                                                                         |
| 2026-11-02 | UI text              | **Title Case for all labels** (buttons, headings, field labels, placeholders, options, short counts); small words (a, to, of, by, for…) lowercase unless first/last; **sentences stay sentence case**. Rule in `CLAUDE.md` → Code style.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | [summaries-and-actual-toggle](specs/summaries-and-actual-toggle.md)                       |
| 2026-11-02 | Task count           | The totals count **top-level (main) tasks** ("5 Tasks"); hovering shows "5 Main Tasks, 10 Edge Tasks (Without Subtasks)".                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | same                                                                                      |
| 2026-11-02 | Focus ring           | The keyboard focus ring shows only after real keyboard use (Tab, arrows, Space, Enter), **not after Shift/⌘ or shortcuts** following a click.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | same                                                                                      |
| 2026-11-02 | Actual toggle        | **"Actual Dates" toggle button styled like Critical Path** (icon, `aria-pressed`, blue "on" tint), just left of it; on by default; remembered per browser; hides only the lines.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | same                                                                                      |
| 2026-11-01 | Totals               | Top line of the task panel header, level with the month row, "Task Name" below: task count · **Planned** and **Actual project length** in weekdays (earliest start → latest finish; actual runs to today while in progress).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | same                                                                                      |
| 2026-11-01 | Milestone count      | **Text beside the Milestones button**: "5 Milestones · 3 Upcoming" (today counts as upcoming); tooltip names the next one. Button and text left-aligned.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | same                                                                                      |
| 2026-11-01 | Reorder              | Drop zones: top ¼ above, bottom ¼ below (expanded parent → first child), middle → last child, "+" row → end. Moves into own subtree or clashing with links are **refused** with a reason.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | [drag-and-actuals](specs/drag-and-actuals.md)                                             |
| 2026-11-01 | Bar drag             | Body moves, edges resize, weekday snap, ≥ 1 day; **parent bars are not draggable**; changes planned dates only; linked tasks are not moved.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | same                                                                                      |
| 2026-11-01 | Actual dates         | Planned + Actual boxes in the dialog; parents' actuals span subtasks; blue 4 px line under the bar; **in progress runs to today**; "(nD)" and the critical path use planned dates.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | same                                                                                      |
| 2026-11-01 | Critical refresh     | Recalculate after every change while on; **always block input**; show "Recalculating Critical Path…" only if it takes > 0.2 s.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | same                                                                                      |
| 2026-11-01 | Critical path        | **Driving chain**: from the task(s) finishing last, follow "blocked by" links back through the latest-finishing blocker(s); spare days don't break the chain. Planned dates only; nothing is rescheduled.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | [dependency-arrows](specs/dependency-arrows.md)                                           |
| 2026-11-01 | Links                | Finish-to-start only, no lag, edited as **"Is Blocked By" / "Is Blocking"** (both editable); links to/from a parent apply to all its subtasks; loops refused (including through parents).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | same                                                                                      |
| 2026-11-01 | Arrows               | Grey; **dashed amber** when the blocked task starts on/before its blocker's finish day; parent links connect parent bars; collapsed tasks use the parent.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | same                                                                                      |
| 2026-11-01 | Colours              | Priority bars: Urgent `#fca5a5`, High `#fdba74`, **Normal teal `#5eead4`**, **Low light blue `#93c5fd`**, None slate; "(nD)" text uses darker shades.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | same                                                                                      |
| 2026-11-01 | Critical toggle      | A toggle that stays live while on; the toolbar shows the count of critical subtasks ("3 Critical Tasks").                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | [import-export-milestones-critical-path](specs/import-export-milestones-critical-path.md) |
| 2026-11-01 | Milestones           | Project-level `{ name, date }` list in a dialog table; weekday dates; green day + ◆ marker with tooltip. Today's yellow wins if both.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | same                                                                                      |
| 2026-11-01 | Timeline polish      | "Task Name" larger & centred; month labels centred (sticky); "(nD)" labels; 4 day lines per week; **today light yellow, own day only**.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | same                                                                                      |
| 2026-10-31 | Parent dates         | A parent with dated subtasks **spans them** (read-only in the dialog, "Calculated from Subtasks"); otherwise its own dates.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | [task-list-and-timeline](specs/task-list-and-timeline.md)                                 |
| 2026-10-31 | Weekends             | **Not selectable** in date pickers (calendar greys them out); the timeline has no weekend columns.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | same                                                                                      |
| 2026-10-31 | Timeline             | Daily (48 px/day) default, Weekly (144 px/week, labels "28 Sep - 2 Oct"), ±10 years, opens on today (next Monday on weekends), view remembered per browser.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | same                                                                                      |
| 2026-10-31 | First launch         | Empty "Untitled Project" (no sample data).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | same                                                                                      |

---

## 4. Where things live (beyond `CLAUDE.md`'s layout)

| Concern                   | Code                                                                                                                                                                                            |
| ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Weekday coordinate system | `domain/workweek.ts` (`weekdayIndex`), `features/timeline/scale.ts` (daily/weekly scale)                                                                                                        |
| Planned / actual spans    | `domain/taskDates.ts` — `effectiveSpans(project, 'planned' \| 'actual', today?)`, `shiftSpan`                                                                                                   |
| Hierarchy                 | `domain/tree.ts` (`visibleTaskRows`, `descendantIds`, insert positions)                                                                                                                         |
| Moves                     | `domain/move.ts` (`planMove`), command `moveTask`, UI `features/tasks/useRowDrag.ts`                                                                                                            |
| Links                     | `domain/dependencies.ts` (`linkCandidates`, `leafSuccessors`, `linkProblem`)                                                                                                                    |
| Critical path             | `domain/criticalPath.ts` (driving chain), `features/criticalPath/` (refresh + overlay)                                                                                                          |
| Arrows                    | `features/timeline/arrows.ts` (routing), `DependencyArrows.tsx` (SVG)                                                                                                                           |
| Bar drag                  | `features/timeline/useBarDrag.ts`, command `shiftTaskDates`                                                                                                                                     |
| Commands (undo)           | `store/commands/*` — `{ label, apply(draft) }`, immer patches                                                                                                                                   |
| UI-only state             | `store/uiStore.ts` (open dialog, copied tasks, notice), `store/viewStore.ts` (view mode, actual dates, critical, busy)                                                                          |
| Totals / milestone count  | `domain/summary.ts` (`projectSummary`, `milestoneSummary`), `features/workspace/ProjectTotals.tsx`, `MilestonesTool.tsx`, `summaryLabels.ts`                                                    |
| Focus-ring modality       | `utils/inputModality.ts` (installed in `main.tsx`) + the `data-input` rules in `styles/global.css`                                                                                              |
| Task panel width          | `features/workspace/panelWidth.ts` (limits, keys), `PanelDivider.tsx`, `viewStore.taskPanelWidth`                                                                                               |
| Milestone order           | `domain/milestones.ts` (`sortByDate`, `placeByDate`, `sameMilestones`), `features/dialogs/MilestonesDialog.tsx` (flash, scroll, announcement)                                                   |
| Owner suggestions         | `domain/owners.ts` (`ownerNames`), the `<datalist>` in `features/dialogs/TaskDialog.tsx`                                                                                                        |
| Copy / paste tasks        | `domain/taskCopy.ts` (`copyTasks`, `pastedTasks`), command `pasteTasks`, `features/tasks/useTaskClipboard.ts`, `RowMenu.tsx`, `clipboardMessages.ts`, `features/workspace/TaskNotice.tsx`       |
| Spreadsheet copy          | `domain/taskTable.ts` (`taskTable`, `taskStatus`), `io/spreadsheet.ts` (`projectSheet`, `sheetHtml`, `sheetText`), `io/clipboard.ts` (`copyFormatted`), `features/dialogs/SpreadsheetTable.tsx` |
| JSON Editor               | `features/dialogs/JsonEditorDialog.tsx`, `io/projectFile.ts` (`parseProjectFile`, `jsonErrorLocation`), command `saveProjectJson`                                                               |
| New button                | `features/header/FileActions.tsx`, `features/dialogs/NewProjectDialogs.tsx`, command `clearProject`                                                                                             |
| File format               | `io/projectFile.ts` (validation of untrusted files), `io/download.ts`                                                                                                                           |
| Test helpers              | `src/test/fixtures.ts` (`makeProject`), `src/test/setup.ts` (jsdom shims)                                                                                                                       |

---

## 5. Lessons learned (read before changing these areas)

**Layout & rendering**

- **Never add `scroll-padding-left`** to the workspace scroller: focus returning to the pinned
  task panel (e.g. when a dialog closes) makes the browser scroll the timeline sideways by the
  panel width each time. Guarded by `tests/e2e/timeline.spec.ts` ("does not move sideways").
- **Never draw repeating gridlines with a fractional tile** (e.g. 144/5 = 28.8 px): browsers
  round each tile and the lines drift. Draw them inside one whole-number tile. Guarded by the
  pixel test `tests/e2e/gridlines.spec.ts`.
- Position the scroller with `scrollTo()`, not `scrollLeft =`: the virtualizers listen for the
  `scroll` event (and the jsdom shim fires it only from `scrollTo`).
- Rows are virtualized: drag and keyboard code must not rely on a row staying mounted (use
  window listeners; focus by index after `scrollToIndex`).
- **Focus rings after a click**: Chrome turns on `:focus-visible` for the clicked button when
  _any_ key is pressed afterwards — even Shift or ⌘ alone (screenshot shortcuts, ⌘Z). The owner
  saw an "off" toggle with a blue ring that looked "on". `utils/inputModality.ts` ignores
  modifiers and shortcuts; a new focus style must respect `:root[data-input='pointer']` (see the
  Daily/Weekly and priority rules). The desktop app's browser pane sends Shift with `key: ""`,
  which is ignored too; verify keys with Playwright (real key events).
- **Stacking in the workspace**: divider 5 › corner 4 › task panel 3 › date header 2 › body 1. The task panel
  must sit above the header: a milestone's ◆ hangs below the header and showed over the first
  task row once its day scrolled behind the panel (fixed in PR #8, e2e-guarded).
- **Phone width (375 px)** is tight: the timeline toolbar only just fitted before PR #8 and now
  wraps. Check `document.documentElement.scrollWidth <= 375` after adding any control (the
  summaries e2e spec does). The header's four file buttons only fit as text, so their icons and
  the divider are hidden on phones and Undo / Redo wrap to a second line.
- Short labels on phones: keep the full word for screen readers (visually hidden) and mark the
  short one `aria-hidden`. jsdom ignores CSS, so its `textContent` has both — tests compare the
  text without `aria-hidden` parts (see `summaries.test.tsx`).
- Small text in the actual blue needs `--color-actual-text`; `--color-actual` is only ~3.4:1 on
  the light surface.
- **Chrome's scroll anchoring** can bring a re-sorted row into view by itself (a row jumping up
  past the visible ones), which hid a missing `scrollIntoView` in the first e2e test (PR #18). Test
  the direction anchoring can't help (a row dropping below the view) and check the test fails
  without the fix.
- Dialogs open scrolled to their `data-autofocus` element: with many milestones the Milestones
  dialog opens scrolled to the bottom ("Add Milestone").
- SVG boxes include stroke and markers; to check where a line really starts/ends, use
  `getPointAtLength()` + `getScreenCTM()` (see the arrow e2e test).

- **Nested tables**: the date picker's calendar is a `<table>`, so a descendant rule like
  `.table td` in a dialog also styles the calendar's cells (padding, lines, left-aligned
  headings — the Milestones calendar's days sat off-centre until PR #16). Style a table's own
  cells with child selectors (`.table > tbody > tr > td`).
- The calendar library sets its `--rdp-*` variables on `.rdp-root`, so overrides on a wrapper
  never apply: theme them on `.calendar :global(.rdp-root)`. Until PR #16 the arrows and today
  were the library's pure blue (≈ 1.8:1 in dark mode). Day cells use the library's 44 px.

**React / dialogs**

- React's `autoFocus` runs before `<dialog>.showModal()` (content hidden) → mark the target
  with `data-autofocus`; `Dialog` focuses it after opening.
- **Focus after a dialog**: React removes the `<dialog>` before the effect cleanup closes it, so
  the browser's own focus restore doesn't run and focus fell to `<body>`. `Dialog` refocuses its
  opener itself, with `preventScroll` so returning to the pinned task panel can't move the
  timeline. Going from one dialog straight to another keeps the original opener (e2e-guarded).
- **Removing the focused element drops focus to `<body>`** (a calendar day after a pick, the Clear
  button after clearing). `DatePicker` focuses its own field after either. React keeps focus on an
  element it moves while re-ordering a keyed list, so focus follows a re-sorted Milestones row.
- Don't compare data with `JSON.stringify`: it depends on key order (fixtures and imported files
  build objects in another order). The Milestones dialog's "nothing changed" check uses
  `sameMilestones` (PR #18).
- A `<dialog>`'s `close` event is async; with StrictMode remounts it can arrive after reopening →
  `Dialog` ignores `close` while still open.
- `eslint-plugin-react-hooks` v7 forbids `setState` directly in effects: remount with a `key`
  (see header fields) or set state from async callbacks (see `useCriticalPath`).
- `useVirtualizer` triggers `react-hooks/incompatible-library`; it's disabled with a comment
  (the project doesn't use the React Compiler).

- **Hover-based shortcuts must hit-test at key time** (PR #22). The owner's Chrome test failed:
  rows move under a still pointer (a task added from "+", a paste, scrolling) without any pointer
  event, so the remembered hovered row was stale; and "keyboard used last" also counted typing in
  a dialog, whose Enter returns focus to "+", so ⌘C targeted "+" and silently did nothing. Now:
  `elementFromPoint` at the last pointer position, the focused row only after navigation keys
  pressed in the list, and a message instead of silence. The first tests always moved the
  pointer onto a row right before the key, so they couldn't catch it — test the still pointer.
- **The task panel's empty space** below the "+" row is part of `.taskColumn`, not the list:
  right-clicks there showed the browser's menu until it was made the bottom area (PR #22).
- **An event's target can be `window`**, which isn't a `Node`: the drag tests press Esc on
  `window`, and `list.contains(event.target)` threw. Check `target instanceof Node` before
  `contains` (PR #22, caught by CI).
- **Listen on the window in the capture phase** for page-wide shortcuts and `contextmenu`:
  "allow right-click / copy" extensions stop these events at `document`, before React's root.

- **A dismissing click must not act**: closing the row menu with a click on a task row also
  opened that task's dialog until `RowMenu` swallowed the click that follows an outside press
  (PR #21). Any new popup over the task list needs the same.

- **`hidden` loses to a class that sets `display`**: the JSON text box (`display: block`) stayed
  visible under the table view until `.editor[hidden] { display: none }` was added (PR #20).
- **Writing HTML to the clipboard**: the spreadsheet copy sets both types in a `copy` event fired
  by `execCommand('copy')`, which needs no permission and keeps the HTML exactly as given. The
  async `navigator.clipboard.write` keeps inline styles in Chromium but rewraps the HTML, and the
  desktop app's browser pane refuses it ("Write permission denied"). A real click (not a JS
  `.click()`) is needed for the copy to be allowed. To see what landed on the Mac's clipboard:
  `osascript -e 'the clipboard as «class HTML»'` (hex; strip `«data HTML` and `»`, then
  `xxd -r -p`), and `pbpaste` for the text.

- `JSON.parse` errors are worded differently per browser: V8 gives "position N (line L column C)",
  Firefox "line L column C", Safari no location. `jsonErrorLocation()` handles all three; unit
  tests run on V8 (Node), so the other wordings are tested with sample messages.

**Dates & tests**

- Anything that depends on "today" must pin the clock: `vi.useFakeTimers({ toFake: ['Date'] })`
  - `vi.setSystemTime(...)` in Vitest, `page.clock.setFixedTime(...)` in Playwright. A test
    that assumed the current month failed in UTC on 31 Oct while passing in Tokyo.
- Vitest doesn't type-check: a wrong argument type in a test passes `vitest` and then breaks
  `npm run build`, which the e2e web server runs ("Process from config.webServer was not able to
  start. Exit code: 2"). Run `npm run typecheck` before e2e.
- E2E tests that reload must wait for the debounced autosave first (`waitForTimeout(800)`).
- **E2E tests must not depend on font metrics**: CI runs on Linux, whose fonts are wider than
  macOS's. A test that assumed a name fits at a fixed width passed locally and failed in CI
  (PR #16); it now measures the overflow (`scrollWidth - clientWidth`) and widens by that. To
  check locally, inject a wide font (e.g. Verdana with letter-spacing) with `addInitScript`.
- **Judge a test run by its exit code, not the "Tests … passed" line.** An exception thrown in
  an event listener doesn't fail any test, but Vitest reports it under "Unhandled Errors"
  ("Errors 2 errors") and exits 1, so CI fails. Filtering the output to the Tests line hid
  this locally in PR #22.
- Run unit tests in several timezones (CI does UTC-8 and UTC+9; locally also UTC, UTC+14).
- An `<input>` with a `list` (the Owner box's suggestions) has the **combobox** role, not
  textbox: query it as `getByRole('combobox', { name: 'Owner' })`.
- jsdom has no `matchMedia`: tests that need a phone-sized screen stub it with
  `vi.stubGlobal('matchMedia', …)` (see `PanelDivider.test.tsx`).
- jsdom has no `showModal`, layout, `scrollTo`, `scrollIntoView` or scroll events → shims in
  `src/test/setup.ts` (every element is 1024×768; `scrollTo` fires `scroll`; `scrollIntoView` does
  nothing, so tests can spy on it).
- Unit tests that open a **new** task's date pickers must pin the clock too: with no value the
  calendar opens on today's month, so day labels like "Wednesday, November 4th, 2026" only exist
  in that month (see the "End Date needs a Start Date" tests).
- Dates in jsdom tests: the task list sits at y = 0, rows are 36 px — pointer-event drag tests
  rely on that.

**Tooling**

- Prettier re-wraps files after edits: re-read before string-replacing, or use the Edit tool.
- A new Markdown table row goes **directly under the last row**: a blank line ends the table, and
  the rows after it show as plain text (history rows #14–#15 did, until PR #16).
- Writing ` ` through tools can produce a literal non-breaking space; keep explicit escapes
  and check with a byte dump.
- `tsc` type-checks `tests/`, and the e2e web server runs `npm run build` (which type-checks):
  throwaway Playwright scripts must start with `// @ts-nocheck` and be deleted afterwards.
- After installing a dependency, **restart the Vite dev server** (mixed pre-bundled React
  copies → "Invalid hook call").
- In the Claude desktop app the browser pane is often hidden: screenshots lag, smooth scrolling
  and CSS animations pause. Verify by reading DOM/state with JS, or take screenshots with a
  temporary Playwright script (visible headless browser). Pin the clock to a weekday to see
  today's highlight.

- **The browser pane's ref clicks scroll the workspace sideways**: clicking by `ref` calls
  `scrollIntoView({ inline: 'center' })` on the element first, so a pinned task-panel button
  drags the timeline to it. It looked like the right-click menu moved the timeline (PR #21).
  Click by coordinates (after a screenshot) when checking sideways movement; Playwright's own
  clicks scroll only when the element is off screen.

- **After a merge, check the live site before saying it's live**: the deploy takes ~1 minute
  after the merge, and GitHub Pages lets browsers cache `index.html` for 10 minutes
  (`max-age=600`) — an open tab keeps the old code until reloaded. To check what's served:
  `curl -s https://kurniecloud.github.io/gantt-chart/ | grep -o 'assets/index-[^"]*\.js'`, then
  grep that file for a new UI string.

- Playwright reuses a server already listening on port 4173 (`reuseExistingServer` locally), so
  a `preview` server left running from the browser pane makes e2e run against **that old
  build**. Stop it first — especially when checking that a new test fails without the fix.

**Git / GitHub**

- `main` ruleset: PR required, CodeQL results required, signed commits required. Commits are
  SSH-signed (`~/.ssh/id_ed25519`, repo-local config). `gh` CLI isn't installed — give the owner
  the compare URL `https://github.com/kurniecloud/gantt-chart/compare/main...<branch>?expand=1`.
- Verifying GitHub's own merge commits locally prints "cannot run gpg" (no gpg installed) —
  harmless.
- **Every workflow declares `permissions`** (code scanning raises "Workflow does not contain
  permissions" otherwise): `ci.yml` `contents: read`; `deploy.yml` `contents: read`, `pages:
write`, `id-token: write`. A new workflow or job starts from `contents: read` and adds only
  what it needs.

---

## 6. Environment (owner's Mac)

- macOS (Apple Silicon), Homebrew Node 26.13, npm 11. npm reports `fsevents` install script
  "not covered by allowScripts" — harmless (prebuilt binary loads).
- Git identity (repo-local): `kurniecloud <7161621+kurniecloud@users.noreply.github.com>`;
  SSH key `~/.ssh/id_ed25519` is registered on GitHub as both **authentication** and **signing**
  key (no passphrase).
- Playwright Chromium is installed (`npx playwright install chromium` if missing).
- No spreadsheet app is installed: pasting the spreadsheet copy can't be tried here, only the
  clipboard's contents (see §5).
- `.claude/launch.json`: `dev` (5173) and `preview` (4173, build first).

---

## 7. Backlog and open follow-ups

Roughly in the order they'd make sense; confirm with the owner before starting.

| Candidate                                                 | Notes                                                                                                                                                                                                |
| --------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Auto-scheduling** (blocked tasks follow their blockers) | Offered after PR #6. Today nothing moves automatically; broken links just turn amber. Needs a decision on manual vs auto tasks (roadmap 2.5) — see `scheduling-engine` skill.                        |
| Horizontal auto-scroll while dragging a bar               | Row drags auto-scroll vertically; bar drags don't scroll sideways yet.                                                                                                                               |
| Touch: drag a bar's body                                  | On phones the body scrolls the timeline; edge handles and row grips work by touch.                                                                                                                   |
| Drag-to-link between bars (1.9)                           | Links are edited in the dialog only.                                                                                                                                                                 |
| Copy / paste: iPhone and iPad, more                       | iOS Safari has no long-press menu for pages, so copy/paste isn't available there; a ⋯ row button would add it. Cut, copying several tasks, pasting into another tab and copying links were left out. |
| Project list / switch UI (0.4)                            | Storage supports several projects; the UI shows one, and New empties it.                                                                                                                             |
| Light/dark toggle (1.12)                                  | Follows the OS today.                                                                                                                                                                                |
| Milestones dialog opens at the bottom                     | With more rows than fit, focus on "Add Milestone" scrolls the dialog to the end. Focusing the first row, or the button above the table, would open at the top.                                       |
| Milestones date picker on phones                          | The date column is ~106 px at 375 px, so the calendar scrolls sideways (only ~3 weekdays show). Stacking each row (name above date) on phones would fit it.                                          |
| Resources (Phase 3) vs Owner                              | Owner is free text on each task. A people list / workload view should decide whether owners become resources.                                                                                        |
| Baselines (2.6) / variance                                | Overlaps with planned vs actual — decide how they relate before building.                                                                                                                            |
| Search / filter / group (4.2), PWA (4.6)                  | Phase 4.                                                                                                                                                                                             |

**Known technical debt**

- The Spreadsheet table's merged name cells (tasks with subtasks) block **sorting** the pasted
  table in a spreadsheet, and filters see only the first cell of a merged range — accepted by
  the owner (PR #24). `taskTable` still rolls parents' dates and status up from their subtasks;
  the table just doesn't show them, so showing them again is a change in `io/spreadsheet.ts`.

- Totals and milestone-count details (date ranges, next milestone) are `title` tooltips: not
  reachable by keyboard or touch. A popover would fix that if the owner wants them on phones.
- `TaskBar`'s `memo` is mostly ineffective (drag/edit callbacks aren't stable) — fine at
  current scale (only visible bars render).
- `Task.mode`, `percentComplete`, calendars, resources, baselines, custom fields exist in the
  model but have no UI yet.
- The JSON Editor's table view draws **every** row (no virtualization), so selecting it by hand
  copies all of it: ~0.35 s to open with 5,000 tasks (production build). The formatted copy
  repeats its styles on every cell: ~1.2 KB per task (6 MB at 5,000 tasks), so a very large
  project pastes slowly. Shorter styles or a stylesheet would help if that matters.
- The `scheduling-engine` skill describes the future auto-scheduler;
  today's critical path deliberately uses the driving-chain rule.
