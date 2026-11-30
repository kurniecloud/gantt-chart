import type { CopiedTasks } from '../../domain/taskCopy';

export const NOTHING_TO_PASTE = 'Nothing to paste: copy a task first.';

/** Ctrl/Cmd+C on the "+" row or the empty space below it. */
export const POINT_AT_A_TASK = 'Point at a task to copy it.';

/** "“Test” and 4 subtasks", "“Test” and 1 subtask" or just "“Test”". */
function what(copied: CopiedTasks): string {
  const subtasks = copied.length - 1;
  const name = `“${copied[0]?.name ?? ''}”`;
  if (subtasks === 0) return name;
  return `${name} and ${subtasks} ${subtasks === 1 ? 'subtask' : 'subtasks'}`;
}

export function copiedMessage(copied: CopiedTasks): string {
  return `Copied ${what(copied)}.`;
}

/** `parentName` is the task pasted into, or null for the end of the list. */
export function pastedMessage(copied: CopiedTasks, parentName: string | null): string {
  return parentName === null
    ? `Pasted ${what(copied)} at the end of the list.`
    : `Pasted ${what(copied)} under “${parentName}”.`;
}
