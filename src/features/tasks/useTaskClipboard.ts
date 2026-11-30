import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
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
import {
  NOTHING_TO_PASTE,
  POINT_AT_A_TASK,
  copiedMessage,
  pastedMessage,
} from './clipboardMessages';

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
 * Copy and paste of tasks in the task panel: the right-click menu, Ctrl/Cmd+C and Ctrl/Cmd+V on
 * the row under the mouse (or on the focused row right after moving through the list with the
 * keyboard), the notice and the flash of pasted rows.
 *
 * The listeners sit on the window in the capture phase, so they run before anything on the page
 * (a browser extension's listener, for one) can stop the event.
 */
export function useTaskClipboard({ rows, listRef, revealRow }: Options) {
  const dispatch = useProjectStore((s) => s.dispatch);
  const [menu, setMenu] = useState<RowMenuState | null>(null);
  const [flash, setFlash] = useState<PasteFlash | null>(null);
  /** Where the pointer is (viewport px), or null when it's outside the window. */
  const pointer = useRef<{ x: number; y: number } | null>(null);
  /** The row last entered by the pointer: the fallback where hit-testing isn't available. */
  const hovered = useRef<RowTarget | null>(null);
  /** Whether the pointer moved after the last arrow / Tab / Home / End key in the list. */
  const lastUsed = useRef<'pointer' | 'list-keys'>('pointer');
  const afterPaste = useRef<{ id: string; focus: boolean } | null>(null);
  const flashCount = useRef(0);

  /**
   * The row an element belongs to. The task panel's empty space below the rows counts as the
   * "+" row ("the bottom area"): pasting there adds at the end.
   */
  const targetOf = (element: EventTarget | null): RowTarget | null => {
    const list = listRef.current;
    if (!(element instanceof Element) || !list) return null;
    const li = element.closest<HTMLElement>('[data-row-index]');
    if (li && list.contains(li)) {
      const row = rows[Number(li.dataset.rowIndex)];
      return row ? { kind: 'task', id: row.id } : { kind: 'end' };
    }
    const panel = list.parentElement;
    return panel?.contains(element) && !list.contains(element) ? { kind: 'end' } : null;
  };

  /**
   * The row under the pointer right now. Rows move under a still pointer (a row is added, a
   * dialog closes, the list scrolls) without any pointer event, so ask the browser at key time.
   */
  const pointedTarget = (): RowTarget | null => {
    const at = pointer.current;
    if (at && typeof document.elementFromPoint === 'function') {
      return targetOf(document.elementFromPoint(at.x, at.y));
    }
    return hovered.current;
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

  /** Opens the menu for `element`'s row, below the element (for the keyboard). */
  const openMenuBelow = (element: Element) => {
    const target = targetOf(element);
    if (!target) return false;
    const rect = element.getBoundingClientRect();
    setMenu({ target, x: rect.left, y: rect.bottom });
    return true;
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

  useEffect(() => {
    const onPointer = (event: PointerEvent) => {
      pointer.current = { x: event.clientX ?? 0, y: event.clientY ?? 0 };
      hovered.current = targetOf(event.target);
      lastUsed.current = 'pointer';
    };
    const onPointerOut = (event: PointerEvent) => {
      // Left the window: no row is under the pointer any more.
      if (!event.relatedTarget) {
        pointer.current = null;
        hovered.current = null;
      }
    };

    const onContextMenu = (event: MouseEvent) => {
      const target = targetOf(event.target);
      if (!target) return;
      event.preventDefault();
      // The Menu key fires this too, with no pointer position: open under the row instead.
      if (event.clientX === 0 && event.clientY === 0) openMenuBelow(event.target as Element);
      else setMenu({ target, x: event.clientX, y: event.clientY });
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (isNavigationKey(event)) {
        // The target can be the window itself (a key event dispatched on it), which isn't a Node.
        const { target } = event;
        if (target instanceof Node && listRef.current?.contains(target)) {
          lastUsed.current = 'list-keys';
        }
        return;
      }
      if (!(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey) return;
      const key = event.key.toLowerCase();
      if (key !== 'c' && key !== 'v') return;
      if (menu || isTextEntry(event.target) || document.querySelector('dialog[open]')) return;
      const focused = targetOf(document.activeElement);
      const pointed = pointedTarget();
      const byKeyboard = lastUsed.current === 'list-keys';
      const target = byKeyboard ? (focused ?? pointed) : (pointed ?? focused);
      if (!target) return;
      if (key === 'c') {
        if (hasTextSelection()) return;
        event.preventDefault();
        if (target.kind === 'task') copy(target.id);
        else useUiStore.getState().showNotice(POINT_AT_A_TASK);
      } else {
        event.preventDefault();
        paste(target, byKeyboard && target === focused);
      }
    };

    window.addEventListener('pointermove', onPointer, true);
    window.addEventListener('pointerover', onPointer, true);
    window.addEventListener('pointerdown', onPointer, true);
    window.addEventListener('pointerout', onPointerOut, true);
    window.addEventListener('contextmenu', onContextMenu, true);
    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      window.removeEventListener('pointermove', onPointer, true);
      window.removeEventListener('pointerover', onPointer, true);
      window.removeEventListener('pointerdown', onPointer, true);
      window.removeEventListener('pointerout', onPointerOut, true);
      window.removeEventListener('contextmenu', onContextMenu, true);
      window.removeEventListener('keydown', onKeyDown, true);
    };
  });

  /** Shift+F10 or the Menu key on a focused row; true when it opened the menu. */
  const onRowKeyDown = (event: ReactKeyboardEvent) => {
    const opens = (event.shiftKey && event.key === 'F10') || event.key === 'ContextMenu';
    if (!opens || !openMenuBelow(event.target as Element)) return false;
    event.preventDefault();
    return true;
  };

  return { menu, setMenu, flash, copy, paste, onRowKeyDown };
}
