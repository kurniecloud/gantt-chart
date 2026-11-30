import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../../App';
import { useProjectStore } from '../../store/projectStore';
import { useUiStore } from '../../store/uiStore';
import { makeProject } from '../../test/fixtures';

// Test
// └─ sub test 1
//    └─ sub sub test
// Build
// └─ Design UI
function setup() {
  useProjectStore.getState().loadProject(
    makeProject({
      tasks: [
        { id: 'T', name: 'Test', priority: 'urgent' },
        { id: 'S', name: 'sub test 1', parent: 'T', collapsed: true },
        {
          id: 'SS',
          name: 'sub sub test',
          parent: 'S',
          start: '2026-11-02',
          finish: '2026-11-06',
          actualStart: '2026-11-02',
          owner: 'Ana',
          notes: 'Not copied',
          deps: [{ from: 'D' }],
        },
        { id: 'B', name: 'Build' },
        { id: 'D', name: 'Design UI', parent: 'B' },
      ],
    }),
  );
  useUiStore.setState({ dialog: null, copiedTasks: null, notice: null });
  const user = userEvent.setup();
  render(<App storageAvailable />);
  return user;
}

const project = () => useProjectStore.getState().project;
const nameButton = (name: string) => screen.getByRole('button', { name });
const rowOf = (name: string) => nameButton(name).closest('li')!;
const addRow = () => screen.getByRole('button', { name: 'Add Task' }).closest('li')!;
const notice = () => screen.getAllByRole('status').find((el) => el.closest('[class*=notice]'))!;
/** Every task in list order, as "name@level" (subtasks of collapsed tasks included). */
const outline = () =>
  project().taskOrder.map((id) => {
    let level = 1;
    for (let p = project().tasks[id]!.parentId; p; p = project().tasks[p]!.parentId) level++;
    return `${project().tasks[id]!.name}@${level}`;
  });

function rightClick(element: Element) {
  fireEvent.contextMenu(element, { clientX: 40, clientY: 50 });
  return screen.getByRole('menu');
}

const press = (key: string) => fireEvent.keyDown(document.body, { key, ctrlKey: true });

describe('copy and paste tasks', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 10, 9, 10));
  });

  afterEach(() => vi.useRealTimers());

  it('right-click shows Copy and a greyed-out Paste until something is copied', async () => {
    const user = setup();
    const menu = rightClick(rowOf('Test'));
    expect(menu).toHaveAccessibleName('Test');
    const items = within(menu).getAllByRole('menuitem');
    expect(items.map((item) => item.textContent)).toEqual(['CopyCtrl+C', 'Paste as SubtaskCtrl+V']);
    expect(items[0]).toHaveAccessibleName('Copy');
    expect(items[0]).toHaveAttribute('aria-keyshortcuts', 'Control+C');
    expect(items[0]).toHaveFocus();
    expect(items[1]).toHaveAttribute('aria-disabled', 'true');

    await user.click(items[1]!);
    expect(screen.getByRole('menu')).toBeInTheDocument();

    await user.click(items[0]!);
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(notice()).toHaveTextContent('Copied “Test” and 2 subtasks.');
    expect(within(rightClick(rowOf('Build'))).getAllByRole('menuitem')[1]).not.toHaveAttribute(
      'aria-disabled',
    );
  });

  it('Paste as Subtask adds the copy under the row with only the copied fields, in one undo', async () => {
    const user = setup();
    const before = structuredClone(project());
    await user.click(within(rightClick(rowOf('Test'))).getByRole('menuitem', { name: 'Copy' }));
    await user.click(
      within(rightClick(rowOf('Design UI'))).getByRole('menuitem', { name: 'Paste as Subtask' }),
    );

    expect(outline()).toEqual([
      'Test@1',
      'sub test 1@2',
      'sub sub test@3',
      'Build@1',
      'Design UI@2',
      'Test@3',
      'sub test 1@4',
      'sub sub test@5',
    ]);
    const [, , pasted] = project()
      .taskOrder.slice(5)
      .map((id) => project().tasks[id]!);
    expect(pasted).toEqual({
      id: pasted!.id,
      parentId: project().taskOrder[6],
      name: 'sub sub test',
      mode: 'manual',
      percentComplete: 0,
      start: '2026-11-02',
      finish: '2026-11-06',
      owner: 'Ana',
    });
    expect(Object.keys(project().dependencies)).toHaveLength(1);
    expect(notice()).toHaveTextContent('Pasted “Test” and 2 subtasks under “Design UI”.');
    // Pasted rows open expanded and flash.
    const pastedRows = screen.getAllByRole('button', { name: 'sub sub test' });
    expect(pastedRows).toHaveLength(1); // the original sits in a collapsed task
    expect(pastedRows[0]!.closest('li')!.className).toMatch(/flash/);

    expect(useProjectStore.getState().past.at(-1)?.label).toBe('Paste Task');
    await user.click(screen.getByRole('button', { name: 'Undo' }));
    expect(project()).toEqual(before);
  });

  it('the "+" row offers only Paste, which adds the copy at the end of the list', async () => {
    const user = setup();
    await user.click(within(rightClick(rowOf('Build'))).getByRole('menuitem', { name: 'Copy' }));
    const menu = rightClick(addRow());
    expect(menu).toHaveAccessibleName('Add Task');
    expect(
      within(menu)
        .getAllByRole('menuitem')
        .map((item) => item.textContent),
    ).toEqual(['PasteCtrl+V']);
    await user.click(within(menu).getByRole('menuitem', { name: 'Paste' }));
    expect(outline().slice(-2)).toEqual(['Build@1', 'Design UI@2']);
    expect(outline()).toHaveLength(7);
    expect(notice()).toHaveTextContent('Pasted “Build” and 1 subtask at the end of the list.');
  });

  it('Ctrl/Cmd+C and Ctrl/Cmd+V act on the row under the mouse', () => {
    setup();
    fireEvent.pointerOver(nameButton('Design UI'));
    press('c');
    expect(notice()).toHaveTextContent('Copied “Design UI”.');

    fireEvent.pointerOver(rowOf('Test'));
    fireEvent.keyDown(document.body, { key: 'v', metaKey: true });
    expect(outline().slice(0, 4)).toEqual([
      'Test@1',
      'sub test 1@2',
      'sub sub test@3',
      'Design UI@2',
    ]);

    fireEvent.pointerOver(addRow());
    press('v');
    expect(outline().at(-1)).toBe('Design UI@1');

    // Away from the rows, the shortcuts do nothing.
    fireEvent.pointerLeave(screen.getByRole('list', { name: 'Tasks' }));
    press('v');
    expect(outline()).toHaveLength(7);
  });

  it('after keyboard use they act on the focused row, and focus moves to the pasted task', async () => {
    setup();
    nameButton('Build').focus();
    fireEvent.keyDown(nameButton('Build'), { key: 'Tab' }); // the keyboard was used last
    press('c');
    expect(notice()).toHaveTextContent('Copied “Build” and 1 subtask.');

    screen.getByRole('button', { name: 'Add Task' }).focus();
    fireEvent.keyDown(document.activeElement!, { key: 'v', ctrlKey: true });
    const builds = screen.getAllByRole('button', { name: 'Build' });
    await waitFor(() => expect(builds[1]).toHaveFocus());
  });

  it('Shift+F10 opens the menu on the focused row; Esc closes it and refocuses the row', async () => {
    const user = setup();
    nameButton('Build').focus();
    await user.keyboard('{Shift>}{F10}{/Shift}');
    const menu = screen.getByRole('menu', { name: 'Build' });
    expect(within(menu).getByRole('menuitem', { name: 'Copy' })).toHaveFocus();
    await user.keyboard('{ArrowDown}');
    expect(within(menu).getByRole('menuitem', { name: 'Paste as Subtask' })).toHaveFocus();
    await user.keyboard('{ArrowDown}');
    expect(within(menu).getByRole('menuitem', { name: 'Copy' })).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(notice()).toHaveTextContent('Copied “Build” and 1 subtask.');
    expect(nameButton('Build')).toHaveFocus();

    await user.keyboard('{Shift>}{F10}{/Shift}');
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(nameButton('Build')).toHaveFocus();
  });

  it('a click elsewhere only closes the menu, without opening the task it lands on', async () => {
    const user = setup();
    rightClick(rowOf('Test'));
    await user.click(nameButton('Build'));
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await user.click(nameButton('Build'));
    expect(screen.getByRole('dialog', { name: 'Edit Task' })).toBeInTheDocument();
  });

  it('says so when there is nothing to paste', () => {
    setup();
    fireEvent.pointerOver(rowOf('Test'));
    press('v');
    expect(notice()).toHaveTextContent('Nothing to paste: copy a task first.');
    expect(outline()).toHaveLength(5);
  });

  it('leaves the shortcuts alone while typing, in a dialog, or with text selected', async () => {
    const user = setup();
    fireEvent.pointerOver(rowOf('Test'));
    fireEvent.keyDown(screen.getByRole('textbox', { name: 'Project Title' }), {
      key: 'c',
      ctrlKey: true,
    });
    expect(useUiStore.getState().copiedTasks).toBeNull();

    const range = document.createRange();
    range.selectNodeContents(nameButton('Build'));
    // addRange is ignored while a selection exists (earlier clicks leave one).
    document.getSelection()!.removeAllRanges();
    document.getSelection()!.addRange(range);
    press('c');
    expect(useUiStore.getState().copiedTasks).toBeNull();
    document.getSelection()!.removeAllRanges();

    await user.click(screen.getByRole('button', { name: 'Milestones' }));
    fireEvent.pointerOver(rowOf('Test'));
    press('c');
    expect(useUiStore.getState().copiedTasks).toBeNull();
  });

  it('hides the message after about 3 seconds', () => {
    vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] });
    setup();
    fireEvent.pointerOver(rowOf('Test'));
    press('c');
    expect(notice()).toHaveTextContent('Copied “Test” and 2 subtasks.');
    act(() => vi.advanceTimersByTime(2900));
    expect(notice()).toHaveTextContent('Copied');
    act(() => vi.advanceTimersByTime(200));
    expect(notice()).toHaveTextContent('');
  });

  describe('as reported in Chrome (browser menu, shortcut did nothing)', () => {
    afterEach(() => {
      Reflect.deleteProperty(document, 'elementFromPoint');
    });

    /** Real browsers can say what is under a point; jsdom can't, so stand in for it. */
    const pointerOverElement = (element: Element) =>
      Object.defineProperty(document, 'elementFromPoint', {
        value: () => element,
        configurable: true,
      });

    it('treats the empty space below the "+" row as the "+" row', async () => {
      const user = setup();
      fireEvent.pointerOver(rowOf('Build'));
      press('c');
      const panelSpace = screen.getByRole('list', { name: 'Tasks' }).parentElement!;

      const menu = rightClick(panelSpace);
      expect(menu).toHaveAccessibleName('Add Task');
      await user.click(within(menu).getByRole('menuitem', { name: 'Paste' }));
      expect(outline().slice(-2)).toEqual(['Build@1', 'Design UI@2']);

      fireEvent.pointerOver(panelSpace);
      press('v');
      expect(outline()).toHaveLength(9);
      expect(outline().slice(-2)).toEqual(['Build@1', 'Design UI@2']);
    });

    it('acts on the row under a still pointer after rows moved, not on the focused "+" button', async () => {
      const user = setup();
      // Add a task with the dialog: typing in it, then Enter, returns focus to "+".
      await user.click(screen.getByRole('button', { name: 'Add Task' }));
      await user.keyboard('Deploy{Enter}');
      expect(screen.getByRole('button', { name: 'Add Task' })).toHaveFocus();
      // The pointer last entered the "+" row, but "Deploy" now sits under it.
      pointerOverElement(nameButton('Deploy'));
      press('c');
      expect(notice()).toHaveTextContent('Copied “Deploy”.');
    });

    it('says what to do when Ctrl/Cmd+C is pressed over the "+" row', () => {
      setup();
      fireEvent.pointerOver(addRow());
      press('c');
      expect(notice()).toHaveTextContent('Point at a task to copy it.');
      expect(useUiStore.getState().copiedTasks).toBeNull();
    });

    it('still works when something on the page stops the events before the app sees them', async () => {
      const user = setup();
      // What "allow right-click / copy" extensions do.
      const stop = (event: Event) => event.stopPropagation();
      document.addEventListener('contextmenu', stop, true);
      document.addEventListener('keydown', stop, true);
      try {
        const menu = rightClick(rowOf('Test'));
        await user.click(within(menu).getByRole('menuitem', { name: 'Copy' }));
        expect(notice()).toHaveTextContent('Copied “Test” and 2 subtasks.');
        fireEvent.pointerOver(rowOf('Build'));
        press('v');
        expect(notice()).toHaveTextContent('Pasted “Test” and 2 subtasks under “Build”.');
      } finally {
        document.removeEventListener('contextmenu', stop, true);
        document.removeEventListener('keydown', stop, true);
      }
    });
  });

  it('ignores key events dispatched on the window itself (not a page element)', () => {
    setup();
    // An exception in a listener doesn't reach fireEvent's caller: jsdom reports it on window.
    const errors: unknown[] = [];
    const onError = (event: ErrorEvent) => errors.push(event.error);
    window.addEventListener('error', onError);
    try {
      fireEvent.keyDown(window, { key: 'Escape' });
      fireEvent.keyDown(window, { key: 'c', ctrlKey: true });
    } finally {
      window.removeEventListener('error', onError);
    }
    expect(errors).toEqual([]);
  });
});
