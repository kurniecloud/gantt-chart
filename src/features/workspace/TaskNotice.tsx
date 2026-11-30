import { useEffect } from 'react';
import { useUiStore } from '../../store/uiStore';
import styles from './Workspace.module.css';

/** How long a notice stays on screen. */
export const NOTICE_MS = 3000;

/**
 * A short message at the bottom of the task panel ("Copied “Test” and 4 subtasks."). The live
 * region is always there, so screen readers announce each new message.
 */
export function TaskNotice() {
  const notice = useUiStore((s) => s.notice);
  const hideNotice = useUiStore((s) => s.hideNotice);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => hideNotice(notice.id), NOTICE_MS);
    return () => clearTimeout(timer);
  }, [notice, hideNotice]);

  return (
    <div role="status" className={styles.notice}>
      {/* A new element per message, so the same text twice is announced twice. */}
      {notice && <span key={notice.id}>{notice.text}</span>}
    </div>
  );
}
