import { describe, expect, it } from 'vitest';
import type { CopiedTasks } from '../../domain/taskCopy';
import { copiedMessage, pastedMessage } from './clipboardMessages';

const copy = (subtasks: number): CopiedTasks => [
  { name: 'Test', parent: null },
  ...Array.from({ length: subtasks }, () => ({ name: 'Sub', parent: 0 })),
];

describe('clipboard messages', () => {
  it('names the copied task and counts its subtasks', () => {
    expect(copiedMessage(copy(0))).toBe('Copied “Test”.');
    expect(copiedMessage(copy(1))).toBe('Copied “Test” and 1 subtask.');
    expect(copiedMessage(copy(4))).toBe('Copied “Test” and 4 subtasks.');
  });

  it('says where the paste went', () => {
    expect(pastedMessage(copy(4), 'Build')).toBe('Pasted “Test” and 4 subtasks under “Build”.');
    expect(pastedMessage(copy(0), null)).toBe('Pasted “Test” at the end of the list.');
  });
});
