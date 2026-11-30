# Spec: Copy and paste tasks

Status: done (PR #21; fixes in PR #22).

A task can be copied with all its subtasks and pasted as a new task at the end of the list, or as
a new subtask of any task — from a right-click menu or with the usual shortcuts.

## Decisions (agreed with the product owner)

| Date       | Topic     | Decision                                                                                                                                                                                                 |
| ---------- | --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-11-30 | Copy      | Right-click a task row → **Copy**, or hover it and press **Ctrl+C / ⌘C**: copies the task **with all its subtasks**.                                                                                     |
| 2026-12-01 | Paste     | Right-click → **Paste**, or hover and press **Ctrl+V / ⌘V**. On the **"+" row or the empty space below it** (the bottom area): a new top-level task at the end. On a **task**: added **as its subtask**. |
| 2026-11-30 | Fields    | **Only Task Name, Planned Start Date, Planned End Date, Owner and Priority** are copied.                                                                                                                 |
| 2026-11-30 | Clipboard | Kept **inside the app** (this browser tab) until the next Copy — still there after New or Import, gone after a reload. Copying text elsewhere doesn't replace it.                                        |
| 2026-11-30 | Feedback  | A **short message** at the bottom of the task panel for about 3 seconds ("Copied “Test” and 4 subtasks."), read out by screen readers; **pasted rows flash**.                                            |
| 2026-11-30 | Phones    | The menu opens on **long-press where the browser allows it** (Android). iPhone and iPad Safari offer no long-press menu for web pages, so copy and paste aren't available there for now.                 |
| 2026-12-01 | Where     | **The task panel only**: task rows, the "+" row and the empty space below it; timeline bars keep just their drag and click behaviour.                                                                    |

## Behaviour

### Menu

- Right-click a task row (anywhere on it) → a small menu at the pointer: **Copy** (⌘C) and
  **Paste as Subtask** (⌘V). Right-click the "+" row or the empty space below it → **Paste** (⌘V)
  only. Elsewhere (the timeline, the header) the browser's own menu stays. On Windows and
  Linux the hints read Ctrl+C / Ctrl+V.
- Paste is greyed out (and does nothing) until something has been copied.
- Keyboard: Shift+F10 or the Menu key opens the menu on the focused row; ↑/↓, Home/End move
  between items, Enter or Space chooses, Esc or Tab closes it. Focus goes back to the row.
- The menu closes on a click elsewhere — which then does nothing else, as with the system's own
  menus (it doesn't open the task it lands on) — on scrolling and on resizing the window.

### Shortcuts

- ⌘C / ⌘V on a Mac, Ctrl+C / Ctrl+V elsewhere (either works, as with Undo).
- They act on the row **under the mouse** at the moment the key is pressed (also when a row has
  just moved under a mouse that stayed still, e.g. after adding a task from the "+" row). Right
  after moving through the list with the keyboard (arrows, Tab, Home, End), they act on the
  **focused row** instead. With the mouse away from the task panel, the focused row is used.
- ⌘C over the "+" row or the empty space below it shows "Point at a task to copy it."
- The right-click and the shortcuts are handled before anything else on the page sees them, so a
  browser extension that blocks right-click or copy on web pages can't stop them.
- They keep their normal meaning while typing in a field, while a dialog is open, and (for
  copy) when text on the page is selected.
- ⌘V with nothing copied shows "Nothing to paste: copy a task first."

### What is copied

- The task and every subtask below it, keeping their nesting and order (collapsed subtasks
  included). Name, planned start and end **as saved**, owner and priority.
- Not copied: actual dates, remarks, links (also links between the copied tasks) and the
  collapsed state.
- The copy is a **snapshot**: editing or deleting the original afterwards doesn't change it. It
  can be pasted any number of times, also into the copied task itself or its subtasks.

### Paste

- On the "+" row: the copy becomes a new top-level task after the last one.
- On a task: the copy becomes its **last subtask** (as ⊕ Add Subtask does) and the task expands.
  A task that had its own dates now shows the span of its dated subtasks, as when a subtask is
  added by hand.
- Names and dates are unchanged (no "Copy" suffix). Every pasted task opens expanded.
- One paste is **one undo step** ("Paste Task").
- The pasted task is scrolled into view and every pasted row flashes the accent tint (~1.5 s);
  after a keyboard paste, focus moves to the pasted task.

### Messages

Shown for about 3 seconds at the bottom of the task panel, and announced to screen readers:

- "Copied “Test” and 4 subtasks." / "Copied “Design”." (1 subtask: "and 1 subtask")
- "Pasted “Test” and 4 subtasks under “Build”." / "Pasted “Test” at the end of the list."
- "Nothing to paste: copy a task first."
- "Point at a task to copy it."

## Data model

No change to the saved data. The copy lives in memory only (UI state, never saved or undone).

## Out of scope

Cut, copying several tasks at once, copying links or actual dates, pasting into another browser
tab or another app, copy and paste on timeline bars, and copy and paste on iPhone and iPad.
