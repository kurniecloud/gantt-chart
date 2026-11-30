import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
} from 'react';
import { newId } from '../../domain/ids';
import { copyTasks } from '../../domain/taskCopy';
import type { TaskRow } from '../../domain/tree';
import { pasteTasks } from '../../store/commands/taskCommands';
import { useProjectStore } from '../../store/projectStore';
import { useUiStore } from '../../store/uiStore';
import { isNavigationKey } from '../../utils/inputModality';
import { hasTextSelection, isTextEntry } from '../../utils/keyboard';
import { NOTHING_TO_PASTE, copiedMessage, pastedMessage } from './clipboardMessages';

/** A row that copy and paste can act on: a task, or the "+" row at the end of the list. */
export type RowTarget = { kind: 'task'; id: string } | { kind: 'end' };

export type RowMenuState = { target: RowTarget; x: number; y: number };

/** Rows that were just pasted, tinted for a moment; `count` alternates the animation. */
export type PasteFlash = { ids: ReadonlySet<string>; count: number };

const FLASH_MS = 1600;

type Options = {
  rows: TaskRow[];
  listRef: RefObject<HTMLUListElement | null>;
  /** Scrolls the row at `index` into view and, with `focus`, focuses it. */
  revealRow: (index: number, focus: boolean) => void;
};

/**
 * Copy and paste of tasks in the task list: the right-click menu, Ctrl/Cmd+C and Ctrl/Cmd+V on
 * the row under the mouse (or the focused row, when the keyboard was used last), the notice and
 * the flash of pasted rows.
 */
export function useTaskClipboard({ rows, listRef, revealRow }: Options) {
  const dispatch = useProjectStore((s) => s.dispatch);
  const [menu, setMenu] = useState<RowMenuState | null>(null);
  const [flash, setFlash] = useState<PasteFlash | null>(null);
  const hovered = useRef<RowTarget | null>(null);
  const lastInput = useRef<'pointer' | 'keyboard'>('pointer');
  const afterPaste = useRef<{ id: string; focus: boolean } | null>(null);
  const flashCount = useRef(0);

  /** The row an element belongs to, if it's one of this list's rows. */
  const targetOf = (element: EventTarget | null): RowTarget | null => {
    if (!(element instanceof Element)) return null;
    const li = element.closest<HTMLElement>('[data-row-index]');
    if (!li || !listRef.current?.contains(li)) return null;
    const row = rows[Number(li.dataset.rowIndex)];
    return row ? { kind: 'task', id: row.id } : { kind: 'end' };
  };

  const copy = (taskId: string) => {
    const copied = copyTasks(useProjectStore.getState().project, taskId);
    if (!copied) return;
    const ui = useUiStore.getState();
    ui.setCopiedTasks(copied);
    ui.showNotice(copiedMessage(copied));
  };

  const paste = (target: RowTarget, focus: boolean) => {
    const ui = useUiStore.getState();
    const copied = ui.copiedTasks;
    if (!copied) {
      ui.showNotice(NOTHING_TO_PASTE);
      return;
    }
    const { project } = useProjectStore.getState();
    const parentId = target.kind === 'task' ? target.id : null;
    const parent = parentId === null ? null : project.tasks[parentId];
    if (parent === undefined) return;
    const ids = copied.map(() => newId());
    afterPaste.current = { id: ids[0]!, focus };
    dispatch(pasteTasks(copied, parentId, ids));
    const count = ++flashCount.current;
    setFlash({ ids: new Set(ids), count });
    setTimeout(() => setFlash((current) => (current?.count === count ? null : current)), FLASH_MS);
    ui.showNotice(pastedMessage(copied, parent?.name ?? null));
  };

  // Once the pasted rows are in the list, bring the pasted task into view.
  useEffect(() => {
    const pending = afterPaste.current;
    if (!pending) return;
    const index = rows.findIndex((row) => row.id === pending.id);
    if (index < 0) return;
    afterPaste.current = null;
    revealRow(index, pending.focus);
    // revealRow is recreated each render; only new rows should trigger this.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows]);

  // Shortcuts work wherever focus is, so they're on the window, like Undo.
  useEffect(() => {
    const onPointerMove = () => {
      lastInput.current = 'pointer';
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (isNavigationKey(event)) {
        lastInput.current = 'keyboard';
        return;
      }
      if (!(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey) return;
      const key = event.key.toLowerCase();
      if (key !== 'c' && key !== 'v') return;
      if (menu || isTextEntry(event.target) || document.querySelector('dialog[open]')) return;
      const byKeyboard = lastInput.current === 'keyboard';
      const target = byKeyboard ? targetOf(document.activeElement) : hovered.current;
      if (!target) return;
      if (key === 'c') {
        if (target.kind !== 'task' || hasTextSelection()) return;
        event.preventDefault();
        copy(target.id);
      } else {
        event.preventDefault();
        paste(target, byKeyboard);
      }
    };
    window.addEventListener('pointermove', onPointerMove, true);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('pointermove', onPointerMove, true);
      window.removeEventListener('keydown', onKeyDown);
    };
  });

  /** Opens the menu for `element`'s row, below the row's name (for the keyboard). */
  const openMenuBelow = (element: Element) => {
    const target = targetOf(element);
    if (!target) return false;
    const rect = element.getBoundingClientRect();
    setMenu({ target, x: rect.left, y: rect.bottom });
    return true;
  };

  const listHandlers = {
    onPointerOver: (event: ReactPointerEvent) => {
      hovered.current = targetOf(event.target);
    },
    onPointerLeave: () => {
      hovered.current = null;
    },
    onContextMenu: (event: ReactMouseEvent) => {
      const target = targetOf(event.target);
      if (!target) return;
      event.preventDefault();
      // The Menu key fires this too, with no pointer position: open under the row instead.
      if (event.clientX === 0 && event.clientY === 0) openMenuBelow(event.target as Element);
      else setMenu({ target, x: event.clientX, y: event.clientY });
    },
  };

  /** Shift+F10 or the Menu key on a focused row; true when it opened the menu. */
  const onRowKeyDown = (event: ReactKeyboardEvent) => {
    const opens = (event.shiftKey && event.key === 'F10') || event.key === 'ContextMenu';
    if (!opens || !openMenuBelow(event.target as Element)) return false;
    event.preventDefault();
    return true;
  };

  return { menu, setMenu, flash, copy, paste, listHandlers, onRowKeyDown };
}
