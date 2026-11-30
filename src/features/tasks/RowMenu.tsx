import { useEffect, useLayoutEffect, useRef, type KeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import styles from './RowMenu.module.css';

export type RowMenuItem = {
  label: string;
  /** Shown beside the label, e.g. "⌘C". */
  shortcut: string;
  /** For `aria-keyshortcuts`, e.g. "Meta+C". */
  keyshortcuts: string;
  disabled: boolean;
  /** `viaKeyboard`: chosen with Enter or Space rather than a click. */
  onSelect: (viaKeyboard: boolean) => void;
};

type RowMenuProps = {
  label: string;
  /** Where it opens (viewport px): at the pointer, or under the row when opened by keyboard. */
  x: number;
  y: number;
  items: RowMenuItem[];
  /** `refocus`: put focus back on the row (Esc, Tab, a choice), not on a click elsewhere. */
  onClose: (refocus: boolean) => void;
};

const MARGIN = 4;

/** Cancels the click that follows this pointer press (and only that one). */
function swallowNextClick() {
  const swallow = (event: MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
  };
  window.addEventListener('click', swallow, { capture: true, once: true });
  // No click follows when the pointer is dragged away: stop waiting after the release.
  window.addEventListener(
    'pointerup',
    () => setTimeout(() => window.removeEventListener('click', swallow, { capture: true })),
    { capture: true, once: true },
  );
}

/** A task row's right-click menu. Drawn in `<body>` so the rows' transforms can't clip it. */
export function RowMenu({ label, x, y, items, onClose }: RowMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const menu = menuRef.current;
    if (!menu) return;
    // Keep it on screen: shift left at the right edge, open upwards at the bottom.
    const { width, height } = menu.getBoundingClientRect();
    const left = Math.max(MARGIN, Math.min(x, window.innerWidth - width - MARGIN));
    const top = y + height > window.innerHeight - MARGIN ? Math.max(MARGIN, y - height) : y;
    menu.style.left = `${left}px`;
    menu.style.top = `${top}px`;
    menu.querySelector<HTMLElement>('[role="menuitem"]')?.focus({ preventScroll: true });
  }, [x, y]);

  useEffect(() => {
    const onPointerDown = (event: PointerEvent) => {
      const { target } = event;
      if (target instanceof Node && menuRef.current?.contains(target)) return;
      onClose(false);
      // Like the system's own menus, a click elsewhere only closes the menu: it doesn't also
      // open the task row (or press the button) it lands on.
      if (event.button === 0) swallowNextClick();
    };
    const close = () => onClose(false);
    document.addEventListener('pointerdown', onPointerDown, true);
    window.addEventListener('resize', close);
    // Capture: the workspace scrolls inside its own element, not the window.
    window.addEventListener('scroll', close, true);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true);
      window.removeEventListener('resize', close);
      window.removeEventListener('scroll', close, true);
    };
  }, [onClose]);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const buttons = [
      ...(menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []),
    ];
    const at = buttons.indexOf(document.activeElement as HTMLElement);
    const focusAt = (i: number) => buttons[(i + buttons.length) % buttons.length]?.focus();
    switch (event.key) {
      case 'ArrowDown':
        focusAt(at + 1);
        break;
      case 'ArrowUp':
        focusAt(at - 1);
        break;
      case 'Home':
        focusAt(0);
        break;
      case 'End':
        focusAt(buttons.length - 1);
        break;
      case 'Escape':
      case 'Tab':
        onClose(true);
        break;
      default:
        return;
    }
    event.preventDefault();
    event.stopPropagation();
  };

  return createPortal(
    <div
      ref={menuRef}
      role="menu"
      aria-label={label}
      className={styles.menu}
      style={{ left: x, top: y }}
      onKeyDown={onKeyDown}
      onContextMenu={(event) => event.preventDefault()}
    >
      {items.map((item) => (
        <button
          key={item.label}
          type="button"
          role="menuitem"
          tabIndex={-1}
          className={styles.item}
          aria-disabled={item.disabled || undefined}
          aria-keyshortcuts={item.keyshortcuts}
          onClick={(event) => {
            if (item.disabled) return;
            onClose(true);
            // A click from Enter or Space has no pointer position: `detail` is 0.
            item.onSelect(event.detail === 0);
          }}
        >
          <span>{item.label}</span>
          <span className={styles.shortcut} aria-hidden="true">
            {item.shortcut}
          </span>
        </button>
      ))}
    </div>,
    document.body,
  );
}
