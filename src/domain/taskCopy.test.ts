import { describe, expect, it } from 'vitest';
import { makeProject } from '../test/fixtures';
import { copyTasks, pastedTasks } from './taskCopy';

const project = () =>
  makeProject({
    tasks: [
      { id: 'T', name: 'Test', start: '2026-11-02', finish: '2026-11-03', priority: 'urgent' },
      { id: 'S1', name: 'sub test 1', parent: 'T', collapsed: true },
      {
        id: 'SS',
        name: 'sub sub test',
        parent: 'S1',
        start: '2026-11-04',
        finish: '2026-11-06',
        actualStart: '2026-11-04',
        actualFinish: '2026-11-05',
        owner: 'Ana',
        priority: 'high',
        notes: 'Not copied',
      },
      { id: 'S2', name: 'sub test 2', parent: 'T', start: '2026-11-09', deps: [{ from: 'SS' }] },
      { id: 'B', name: 'Build' },
    ],
  });

describe('copyTasks', () => {
  it('copies the task and all its subtasks, with only name, planned dates, owner and priority', () => {
    expect(copyTasks(project(), 'T')).toEqual([
      { name: 'Test', start: '2026-11-02', finish: '2026-11-03', priority: 'urgent', parent: null },
      { name: 'sub test 1', parent: 0 },
      {
        name: 'sub sub test',
        start: '2026-11-04',
        finish: '2026-11-06',
        owner: 'Ana',
        priority: 'high',
        parent: 1,
      },
      { name: 'sub test 2', start: '2026-11-09', parent: 0 },
    ]);
  });

  it('copies a task without subtasks on its own', () => {
    expect(copyTasks(project(), 'B')).toEqual([{ name: 'Build', parent: null }]);
  });

  it('returns null for a task that does not exist', () => {
    expect(copyTasks(project(), 'missing')).toBeNull();
  });
});

describe('pastedTasks', () => {
  it('rebuilds the copy under a new parent with the given ids, nesting kept', () => {
    const copied = copyTasks(project(), 'T')!;
    const tasks = pastedTasks(copied, 'B', ['n1', 'n2', 'n3', 'n4']);
    expect(tasks.map(({ id, parentId, name }) => ({ id, parentId, name }))).toEqual([
      { id: 'n1', parentId: 'B', name: 'Test' },
      { id: 'n2', parentId: 'n1', name: 'sub test 1' },
      { id: 'n3', parentId: 'n2', name: 'sub sub test' },
      { id: 'n4', parentId: 'n1', name: 'sub test 2' },
    ]);
    expect(tasks[2]).toEqual({
      id: 'n3',
      parentId: 'n2',
      name: 'sub sub test',
      mode: 'manual',
      percentComplete: 0,
      start: '2026-11-04',
      finish: '2026-11-06',
      owner: 'Ana',
      priority: 'high',
    });
  });

  it('pastes at the top level with a null parent', () => {
    const [task] = pastedTasks(copyTasks(project(), 'B')!, null, ['n1']);
    expect(task).toMatchObject({ id: 'n1', parentId: null, name: 'Build' });
    expect(task).not.toHaveProperty('collapsed');
  });
});
