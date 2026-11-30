---
name: gantt-rendering
description: How the task list and timeline are laid out and drawn — the shared sticky scroll area, row/column virtualization, the weekday-only daily/weekly scale, header labels, today highlight, bar geometry and styles, and the patterns for future drag interactions. Use when building or changing anything in src/features/workspace, src/features/timeline or src/features/tasks.
---

# Gantt rendering

Behaviour is specified in `docs/specs/task-list-and-timeline.md`. This skill is how it's built.

## Layout: one scroll area (`features/workspace/Workspace.tsx`)

```
┌ toolbar: [Milestones] n │ [Daily|Weekly][Today][Actual][Crit]   ┐
├ scroller (overflow: auto) ──────────────────────────────────────┤
│ grid: columns [--task-panel-width][--timeline-width]            │
│       rows    [--header-height][max(--rows-height, rest)]       │
│ ┌ corner (sticky top+left) ┐┌ TimelineHeader (sticky top) ────┐│
│ │ totals (ProjectTotals)   ││ month row                        ││
│ │ "Task Name"              ││ day-or-week row                  ││
│ ├ taskColumn (sticky left) ┤├ TimelineBody ───────────────────┤│
│ │ TaskList (<ul>)          ││ grid lines, today column, bars   ││
└─┴──────────────────────────┴┴──────────────────────────────────┴┘
```

- Rows line up because both sides are in the same scroll container. **Never** add a second
  scroller or sync scroll positions in JS.
- Sizes come from TS constants in `Workspace.tsx` (`ROW_HEIGHT` 36, `HEADER_HEIGHT` 56) and
  `panelWidth.ts` (task panel 320 px up to half the window, chosen with `PanelDivider` and
  remembered in `viewStore.taskPanelWidth`; a fixed 196 px at 720 px wide or less) and are passed
  down as CSS custom properties (`--task-panel-width`, which the toolbar row, the grid and the
  sticky month labels all use).
- Stacking: divider 5 › corner 4 › **taskColumn 3 › timelineHeader 2** › body 1. The task panel sits above
  the date header because a milestone's ◆ hangs 6 px below the header; once its day scrolls
  behind the panel, the panel must cover it (e2e-guarded).
- The corner is two halves level with the header's month and day rows: `ProjectTotals`
  ("5 tasks · Planned 45D · Actual 30D" — top-level tasks; hover: main / edge counts — from
  `domain/summary.ts`) on top, "Task Name" below.
  At phone width it drops the dots and line sample, shows "Plan" (the full word stays for screen
  readers, visually hidden) and wraps to two tight lines rather than clipping.
- Both toolbars wrap: at 375 px the timeline toolbar doesn't fit on one line.
- `scroll-padding-top` keeps focused rows clear of the pinned header. **Never add
  `scroll-padding-left`:** focus lands in the pinned task panel (e.g. when a dialog closes) and
  the browser would scroll the timeline sideways by the panel width each time (e2e-guarded).

## Virtualization (`@tanstack/react-virtual`)

- **Rows:** one vertical virtualizer, `count = rows + 1` (the "+" row), `scrollMargin` and
  `scrollPaddingStart` = header height. Its items are mapped to `{ index, top }` and passed to
  _both_ `TaskList` and `TimelineBody`. Rows are absolutely positioned with `translateY(top)`.
- **Columns:** one horizontal virtualizer over the scale's columns, `scrollMargin` = panel
  width; only the header renders per-column DOM. Call `measure()` when the scale changes.
- Body grid lines are CSS gradients sized by `--column-width` (no DOM per column); bars are
  only drawn for virtual rows.
- Position the scroller with `scrollTo()` (fires `scroll`, which the virtualizers listen to).
- Keyboard focus moves by row index: `scrollToIndex()` then focus once the row is drawn.

## Scale (`features/timeline/scale.ts`, pure, unit-tested)

- The x axis counts **weekdays only** via `weekdayIndex()` (`domain/workweek.ts`). Column 0 is a
  Monday ~10 years before today; the axis ends ~10 years after.
- Daily: column = 1 weekday, `DAY_WIDTH` 48 px. Weekly: column = Mon–Fri, `WEEK_WIDTH` 144 px,
  and `dayWidth` = 144 / 5, so bars keep exact days inside a week.
- `barGeometry(scale, span)`: `x = (weekdayIndex(start) − origin) × dayWidth`,
  `width = weekdays in span × dayWidth`; weekend ends are trimmed, weekend-only spans → width 0
  (CSS `min-width` draws a 4 px marker).
- `dayRange(scale, date)`: one weekday's slot (a whole column daily, a fifth of the week
  weekly) — used for today (light yellow) and milestones (light green); null on weekends.
- `todayColumn()`: the header cell whose label is emphasised (the day, or the week containing
  today). `initialColumn()`: today, or the next Monday on a weekend (daily).
- `monthColumns()`: a month's full column range, so month labels can be centred.
- Switching views keeps the date at the left edge (`dateAtX` → `columnOfDate`).

## Header labels (`features/timeline/labels.ts`)

Month row "November 2026", centred over the month and kept on screen with `position: sticky`
(left = task panel, right = edge). Daily cells "Mon 2"; weekly cells "28 Sep - 2 Oct". Mondays
get a stronger line in daily view; weekly columns get four thin day lines (CSS gradients). Draw
the day lines inside one week-wide tile at 20/40/60/80% — never a repeating 28.8 px tile, which
the browser rounds and drifts off the week lines (`tests/e2e/gridlines.spec.ts` checks pixels).
Today: `--color-today` slot behind the header cells and in the body. Milestones
(`milestoneMarks()`): `--color-milestone` slot plus a ◆ marker (`role="img"`, name in
`aria-label`/`title`) pinned to the header's bottom edge.

## Bars (`TaskBar.tsx`, `TimelineBody.tsx`)

- Span = `effectiveSpans(project)` (`domain/taskDates.ts`): a parent spans its dated subtasks.
- Leaf bar: 20 px, rounded, `background: var(--bar-color)` where `--bar-color` is
  `var(--color-priority-<level|none>)`. Parent (has children): 14 px bracket via `clip-path`.
- `aria-label`/`title` = `barLabel()` ("Design: Mon 2 Nov 2026 – Fri 6 Nov 2026 · High
  Priority"), so colour is never the only signal. Bars are `tabIndex={-1}` buttons — the task
  list is the keyboard path; clicking a bar opens the edit dialog.
- Critical path (toolbar toggle, `domain/criticalPath.ts`, recomputed while on): `data-critical`
  adds a `--color-critical-line` stripe via `::after`, 20 % of the bar's height, centred (in the
  bracket's solid band for parents); the label gains "· Critical".
- Keep `TaskBar` memoized with primitive props.

## Performance (5,000 tasks, production build)

Measured: ~2 ms per vertical scroll step, ~1 ms horizontal, ~6 ms view switch, ~20–35 ms to
collapse/expand. `src/features/workspace/performance.test.tsx` guards that only on-screen rows
are drawn. Never read layout inside scroll handlers; derive everything from the scale.

## Dependency arrows (`arrows.ts`, `DependencyArrows.tsx`)

- `dependencyArrows()` (memoized in `Workspace`) maps each link to visible rows (a task hidden
  in a collapsed parent uses the parent's row), skips same-row links, merges duplicates, and
  flags **broken** links (blocked task starts on/before its blocker's finish day).
- `arrowPath()`: from the blocking bar's end to the blocked bar's start. With room: out 8 px,
  vertical, in. Without: out 8 px, vertical to the row boundary **next to the target**, back
  past the target's start, in — keeps long verticals beside the source bar.
- One SVG sized to the arrows touching the drawn rows (never the full 250k px width), under the
  bars; grey `--color-arrow`, dashed amber `--color-arrow-broken`; each arrow has a 10 px
  invisible hit stroke with a `<title>` tooltip ("Build → Test").

## Dragging

- **Rows** (`tasks/useRowDrag.ts`): grip → window pointer listeners (rows are virtualized, so
  never rely on the grip staying mounted). Zones: top ¼ before, bottom ¼ after (expanded parent:
  first child), middle last child, "+" row end. Every hovered placement is checked with
  `planMove()` (`domain/move.ts`: own-subtree and link clashes) and shown red with the reason.
  Auto-scroll near the scroller's top/bottom; Esc cancels; drop dispatches **one** `moveTask`.
  Keyboard equivalent: Alt+Shift+arrows on a task name.
- **Bars** (`timeline/useBarDrag.ts`): body = move, 6 px edge handles = resize; tasks with
  subtasks aren't draggable. Delta = round(dx / `scale.dayWidth`) weekdays; the preview uses
  `shiftSpan()` and a floating date label; pointer-up dispatches **one** `shiftTaskDates`; the
  following click is suppressed (`wasDrag()`); Esc cancels. Planned dates only.

## Copy and paste (task list)

`tasks/useTaskClipboard.ts` (spec `docs/specs/copy-paste-tasks.md`): right-click (or Shift+F10 /
the Menu key, or a long-press where the browser fires `contextmenu`) on a row, the "+" row or the
task panel's empty space below it opens `RowMenu` — drawn in `<body>` with a portal, because the
rows' `transform` would clip a fixed element. All listeners are on the **window, capture phase**
(extensions that block right-click/copy stop events at `document`). Ctrl/Cmd+C / V **hit-test
the last pointer position at key time** (`document.elementFromPoint`; rows move under a still
pointer) and use the focused row only right after navigation keys pressed in the list. The copy (`domain/taskCopy.ts`, a snapshot of name, planned dates, owner and
priority) lives in `uiStore.copiedTasks`; `pasteTasks` inserts the whole subtree as one command;
pasted rows flash (`flashA`/`flashB`) and `TaskNotice` shows the message. A click that dismisses
the menu is swallowed, so it can't also open the task it lands on.

## Actual dates line

`effectiveSpans(project, 'actual', today)` (in-progress tasks run to today); drawn as a 4 px
`--color-actual` line 2 px under the bar, with a "Actual: …" label. The Actual Dates toggle
button (`viewStore.showActualDates`, remembered in `localStorage`) hides the lines: `Workspace` passes
`actualSpans={null}` to `TimelineBody`. Toolbar view toggles are
`Button`s with an icon, `aria-pressed` and an "on" class (`actualOn`, `criticalOn`) — not
checkboxes. Text in the actual blue uses `--color-actual-text`
(`--color-actual` is too light for small text on the light theme).

## Critical-path refresh

`criticalPath/useCriticalPath.ts` recalculates in a `setTimeout` after every project change
while the toggle is on, setting `viewStore.recalculating` meanwhile; `BusyOverlay` blocks clicks
and keys and only becomes visible after 0.2 s (CSS animation delay).
