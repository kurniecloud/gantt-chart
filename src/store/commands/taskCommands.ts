import type { Draft } from 'immer';
import { newId } from '../../domain/ids';
import { planMove, type DropPlacement } from '../../domain/move';
import { createTask, type TaskFields } from '../../domain/project';
import { pastedTasks, type CopiedTasks } from '../../domain/taskCopy';
import { ownSpan, shiftSpan, type DragMode } from '../../domain/taskDates';
import { childrenByParent, descendantIds, insertionIndexForChild } from '../../domain/tree';
import type { Project } from '../../domain/types';
import { fromWeekdayIndex, weekdayIndex } from '../../domain/workweek';
import type { Command } from './types';

/** A task's blocking links: tasks it is blocked by, and tasks it is blocking. */
export type TaskLinks = { blockedBy?: string[]; blocking?: string[] };

/**
 * Makes `taskId`'s links on one side exactly `ids` (finish-to-start), keeping links that stay.
 * `side` 'blockedBy' = links into the task, 'blocking' = links out of it.
 */
function setLinks(project: Draft<Project>, taskId: string, side: keyof TaskLinks, ids: string[]) {
  const wanted = new Set(ids.filter((id) => id !== taskId && project.tasks[id]));
  for (const [depId, dep] of Object.entries(project.dependencies)) {
    const [self, other] =
      side === 'blockedBy'
        ? [dep.successorId, dep.predecessorId]
        : [dep.predecessorId, dep.successorId];
    if (self !== taskId) continue;
    if (wanted.has(other)) wanted.delete(other);
    else delete project.dependencies[depId];
  }
  for (const other of wanted) {
    const id = newId();
    const [predecessorId, successorId] = side === 'blockedBy' ? [other, taskId] : [taskId, other];
    project.dependencies[id] = { id, predecessorId, successorId, type: 'FS', lagDays: 0 };
  }
}

function applyLinks(project: Draft<Project>, taskId: string, links: TaskLinks) {
  if (links.blockedBy) setLinks(project, taskId, 'blockedBy', links.blockedBy);
  if (links.blocking) setLinks(project, taskId, 'blocking', links.blocking);
}

/**
 * Adds a task at the end of the list, or — with `parentId` — as the last subtask of that task,
 * expanding the parent so the new subtask is visible. Pass `id` to know the new task's id.
 */
export function addTask(
  fields: TaskFields,
  parentId: string | null = null,
  id = newId(),
  links: TaskLinks = {},
): Command {
  return {
    label: parentId ? 'Add Subtask' : 'Add Task',
    apply: (project) => {
      if (parentId !== null && !project.tasks[parentId]) return;
      const index = insertionIndexForChild(project, parentId);
      project.tasks[id] = createTask(fields, parentId, id);
      project.taskOrder.splice(index, 0, id);
      if (parentId !== null) delete project.tasks[parentId]!.collapsed;
      applyLinks(project, id, links);
    },
  };
}

/**
 * Replaces the task's name, dates, priority and remarks (absent optional fields are cleared) and
 * the sides of its links that are given (an omitted side is left alone).
 */
export function updateTask(id: string, fields: TaskFields, links: TaskLinks = {}): Command {
  return {
    label: 'Edit Task',
    apply: (project) => {
      const task = project.tasks[id];
      if (!task) return;
      applyLinks(project, id, links);
      task.name = fields.name;
      if (fields.start) task.start = fields.start;
      else delete task.start;
      if (fields.finish) task.finish = fields.finish;
      else delete task.finish;
      if (fields.actualStart) task.actualStart = fields.actualStart;
      else delete task.actualStart;
      if (fields.actualFinish) task.actualFinish = fields.actualFinish;
      else delete task.actualFinish;
      if (fields.priority) task.priority = fields.priority;
      else delete task.priority;
      if (fields.notes) task.notes = fields.notes;
      else delete task.notes;
      if (fields.owner) task.owner = fields.owner;
      else delete task.owner;
    },
  };
}

/**
 * Pastes copied tasks as new tasks: at the end of the list, or — with `parentId` — as that task's
 * last subtask, expanding it. `ids` (one per copied task) lets the caller find the new tasks.
 */
export function pasteTasks(
  copied: CopiedTasks,
  parentId: string | null,
  ids: readonly string[] = copied.map(() => newId()),
): Command {
  return {
    label: 'Paste Task',
    apply: (project) => {
      if (copied.length === 0 || (parentId !== null && !project.tasks[parentId])) return;
      const tasks = pastedTasks(copied, parentId, ids);
      const index = insertionIndexForChild(project, parentId);
      for (const task of tasks) project.tasks[task.id] = task;
      project.taskOrder.splice(index, 0, ...tasks.map((task) => task.id));
      if (parentId !== null) delete project.tasks[parentId]!.collapsed;
    },
  };
}

/** Deletes the task, all of its subtasks, and any links or assignments that point at them. */
export function deleteTask(id: string): Command {
  return {
    label: 'Delete Task',
    apply: (project) => {
      if (!project.tasks[id]) return;
      const doomed = new Set([id, ...descendantIds(project, id)]);
      for (const taskId of doomed) delete project.tasks[taskId];
      project.taskOrder = project.taskOrder.filter((taskId) => !doomed.has(taskId));
      for (const [depId, dep] of Object.entries(project.dependencies)) {
        if (doomed.has(dep.predecessorId) || doomed.has(dep.successorId)) {
          delete project.dependencies[depId];
        }
      }
      for (const [assignmentId, assignment] of Object.entries(project.assignments)) {
        if (doomed.has(assignment.taskId)) delete project.assignments[assignmentId];
      }
    },
  };
}

/**
 * Moves a task (with its subtasks) to a new place in the list — see `planMove`. Refused moves do
 * nothing. The new parent is expanded so the task stays visible.
 */
export function moveTask(taskId: string, placement: DropPlacement): Command {
  return {
    label: 'Move Task',
    apply: (project) => {
      const plan = planMove(project, taskId, placement);
      if (!plan.ok) return;
      project.tasks[taskId]!.parentId = plan.parentId;
      if (plan.taskOrder.some((id, i) => project.taskOrder[i] !== id)) {
        project.taskOrder = plan.taskOrder;
      }
      if (plan.parentId) delete project.tasks[plan.parentId]!.collapsed;
    },
  };
}

/**
 * Applies a bar drag to a task's planned dates: `move` shifts the dates it has by `delta`
 * weekdays, `start`/`end` resize (never below one day). Tasks with subtasks are left alone —
 * their dates come from the subtasks.
 */
export function shiftTaskDates(id: string, mode: DragMode, delta: number): Command {
  return {
    label: mode === 'move' ? 'Move Task Dates' : 'Change Task Dates',
    apply: (project) => {
      const task = project.tasks[id];
      const span = task && ownSpan(task);
      if (!task || !span || delta === 0 || childrenByParent(project).has(id)) return;
      if (mode === 'move') {
        const shift = (date: string) => fromWeekdayIndex(weekdayIndex(date) + delta);
        if (task.start) task.start = shift(task.start);
        if (task.finish) task.finish = shift(task.finish);
      } else {
        const next = shiftSpan(span, mode, delta);
        task.start = next.start;
        task.finish = next.finish;
      }
    },
  };
}
