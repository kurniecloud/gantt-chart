import { createTask } from './project';
import { descendantIds } from './tree';
import type { ISODate, Priority, Project, Task } from './types';

/** One copied task: only the fields a paste carries over. */
export type CopiedTask = {
  name: string;
  start?: ISODate;
  finish?: ISODate;
  owner?: string;
  priority?: Priority;
  /** Position of its parent in the copy; `null` for the copied task itself. */
  parent: number | null;
};

/** A snapshot of a task and its subtasks: the copied task first, then the rest in list order. */
export type CopiedTasks = CopiedTask[];

/**
 * Copies a task with all its subtasks — name, planned dates as saved, owner and priority only —
 * or returns `null` when the task doesn't exist.
 */
export function copyTasks(project: Project, taskId: string): CopiedTasks | null {
  if (!project.tasks[taskId]) return null;
  const ids = [taskId, ...descendantIds(project, taskId)];
  const position = new Map(ids.map((id, i) => [id, i]));
  return ids.map((id, i) => {
    const task = project.tasks[id]!;
    const copy: CopiedTask = {
      name: task.name,
      parent: i === 0 ? null : (position.get(task.parentId ?? '') ?? 0),
    };
    if (task.start) copy.start = task.start;
    if (task.finish) copy.finish = task.finish;
    if (task.owner) copy.owner = task.owner;
    if (task.priority) copy.priority = task.priority;
    return copy;
  });
}

/**
 * The new tasks a paste creates under `parentId` (`null` = top level), in list order, using
 * `ids` (one per copied task) as their ids.
 */
export function pastedTasks(
  copied: CopiedTasks,
  parentId: string | null,
  ids: readonly string[],
): Task[] {
  return copied.map((copy, i) => {
    const { parent, ...fields } = copy;
    return createTask(fields, parent === null ? parentId : ids[parent]!, ids[i]!);
  });
}
