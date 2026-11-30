import { create } from 'zustand';
import type { CopiedTasks } from '../domain/taskCopy';
import type { Project } from '../domain/types';

/** Which modal is open. Lives outside the project so it is never saved or undone. */
export type OpenDialog =
  | { kind: 'add-task'; parentId: string | null }
  | { kind: 'edit-task'; taskId: string }
  | { kind: 'delete-task'; taskId: string }
  | { kind: 'milestones' }
  /** A file that passed validation, waiting for the user to confirm the overwrite. */
  | { kind: 'import-confirm'; fileName: string; project: Project }
  | { kind: 'import-error'; fileName: string; message: string }
  /** New was clicked on a project with entries: offer to export it first. */
  | { kind: 'new-project-export' }
  /** The user declined to export: confirm clearing the project anyway. */
  | { kind: 'new-project-clear' }
  | { kind: 'json-editor' }
  | null;

/** A short message shown at the bottom of the task panel; a new `id` restarts its timer. */
export type Notice = { id: number; text: string };

type UiState = {
  dialog: OpenDialog;
  openDialog: (dialog: Exclude<OpenDialog, null>) => void;
  closeDialog: () => void;
  /** What Copy took, waiting to be pasted: kept until the next Copy, never saved or undone. */
  copiedTasks: CopiedTasks | null;
  setCopiedTasks: (copied: CopiedTasks) => void;
  notice: Notice | null;
  showNotice: (text: string) => void;
  /** Hides the notice, unless a newer one has replaced it. */
  hideNotice: (id: number) => void;
};

let noticeCount = 0;

export const useUiStore = create<UiState>()((set) => ({
  dialog: null,
  openDialog: (dialog) => set({ dialog }),
  closeDialog: () => set({ dialog: null }),
  copiedTasks: null,
  setCopiedTasks: (copiedTasks) => set({ copiedTasks }),
  notice: null,
  showNotice: (text) => set({ notice: { id: ++noticeCount, text } }),
  hideNotice: (id) => set((state) => (state.notice?.id === id ? { notice: null } : {})),
}));
