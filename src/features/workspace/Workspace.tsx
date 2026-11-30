import { useVirtualizer } from '@tanstack/react-virtual';
import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
} from 'react';
import { todayISO } from '../../domain/dates';
import { projectSummary } from '../../domain/summary';
import { effectiveSpans } from '../../domain/taskDates';
import { visibleTaskRows } from '../../domain/tree';
import { useProjectStore } from '../../store/projectStore';
import { useViewStore } from '../../store/viewStore';
import { useCriticalPath } from '../criticalPath/useCriticalPath';
import { TaskList } from '../tasks/TaskList';
import { TimelineBody } from '../timeline/TimelineBody';
import { TimelineHeader } from '../timeline/TimelineHeader';
import { TimelineToolbar } from '../timeline/TimelineToolbar';
import { dependencyArrows } from '../timeline/arrows';
import { milestoneMarks } from '../timeline/labels';
import {
  columnOfDate,
  createScale,
  dateAtX,
  dayRange,
  initialColumn,
  todayColumn,
  type TimelineScale,
} from '../timeline/scale';
import { MilestonesTool } from './MilestonesTool';
import { PanelDivider } from './PanelDivider';
import { ProjectTotals } from './ProjectTotals';
import { TaskNotice } from './TaskNotice';
import styles from './Workspace.module.css';
import { MIN_PANEL_WIDTH, PHONE_PANEL_WIDTH, clampPanelWidth, maxPanelWidth } from './panelWidth';

export const ROW_HEIGHT = 36;
export const HEADER_HEIGHT = 56;
const PHONE_QUERY = '(max-width: 720px)';
/** Assumed viewport until the scroll area is measured, so the first paint isn't empty. */
const INITIAL_RECT = { width: 1024, height: 768 };

function matches(query: string): boolean {
  return typeof window.matchMedia === 'function' && window.matchMedia(query).matches;
}

function useIsPhone(): boolean {
  const [isPhone, setIsPhone] = useState(() => matches(PHONE_QUERY));
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const query = window.matchMedia(PHONE_QUERY);
    const onChange = () => setIsPhone(query.matches);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);
  return isPhone;
}

function subscribeToResize(onChange: () => void) {
  window.addEventListener('resize', onChange);
  return () => window.removeEventListener('resize', onChange);
}

function useWindowWidth(): number {
  return useSyncExternalStore(subscribeToResize, () => window.innerWidth);
}

/**
 * The task list and the timeline in one scroll area: the list is pinned on the left and the date
 * header at the top (CSS sticky), so rows always line up and only one scroll position exists.
 * Rows and date columns are virtualized — only what's on screen is drawn.
 */
export function Workspace() {
  const project = useProjectStore((s) => s.project);
  const mode = useViewStore((s) => s.mode);
  const showActualDates = useViewStore((s) => s.showActualDates);
  const showCriticalPath = useViewStore((s) => s.showCriticalPath);
  const [today] = useState(todayISO);
  const isPhone = useIsPhone();
  const windowWidth = useWindowWidth();
  const chosenWidth = useViewStore((s) => s.taskPanelWidth);
  const setChosenWidth = useViewStore((s) => s.setTaskPanelWidth);
  // While dragging, the width follows the pointer; it's remembered when the drag ends.
  const [dragWidth, setDragWidth] = useState<number | null>(null);
  const maxWidth = maxPanelWidth(windowWidth);
  const resizable = !isPhone && maxWidth > MIN_PANEL_WIDTH;
  const panelWidth = isPhone
    ? PHONE_PANEL_WIDTH
    : clampPanelWidth(dragWidth ?? chosenWidth ?? MIN_PANEL_WIDTH, maxWidth);
  const scrollerRef = useRef<HTMLDivElement>(null);

  const rows = useMemo(() => visibleTaskRows(project), [project]);
  const spans = useMemo(() => effectiveSpans(project), [project]);
  const actualSpans = useMemo(() => effectiveSpans(project, 'actual', today), [project, today]);
  const summary = useMemo(
    () => projectSummary(project, spans, actualSpans),
    [project, spans, actualSpans],
  );
  const scale = useMemo(() => createScale(mode, today), [mode, today]);
  const highlighted = todayColumn(scale, today);
  const todaySlot = dayRange(scale, today);
  const milestones = useMemo(
    () => milestoneMarks(scale, project.milestones),
    [scale, project.milestones],
  );
  // Recalculated after every change while the toggle is on (input blocked meanwhile).
  const critical = useCriticalPath(project, showCriticalPath);
  const criticalCount = critical ? critical.leafIds.size : null;
  const arrows = useMemo(
    () => dependencyArrows(project, rows, spans, scale, ROW_HEIGHT),
    [project, rows, spans, scale],
  );
  const rowsHeight = (rows.length + 1) * ROW_HEIGHT; // + the "+" row

  // The project doesn't use the React Compiler, so this hook not being memoizable doesn't matter.
  // eslint-disable-next-line react-hooks/incompatible-library
  const rowVirtualizer = useVirtualizer({
    count: rows.length + 1,
    getScrollElement: () => scrollerRef.current,
    estimateSize: () => ROW_HEIGHT,
    overscan: 8,
    scrollMargin: HEADER_HEIGHT,
    scrollPaddingStart: HEADER_HEIGHT,
    initialRect: INITIAL_RECT,
  });
  const columnVirtualizer = useVirtualizer({
    horizontal: true,
    count: scale.columnCount,
    getScrollElement: () => scrollerRef.current,
    estimateSize: () => scale.columnWidth,
    overscan: 3,
    scrollMargin: panelWidth,
    initialRect: INITIAL_RECT,
  });

  // Column widths change with the view; drop the virtualizer's cached sizes.
  useLayoutEffect(() => {
    columnVirtualizer.measure();
  }, [columnVirtualizer, scale]);

  // Open on today; when switching views, keep the same dates in view.
  const previousScale = useRef<TimelineScale | null>(null);
  useLayoutEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    const previous = previousScale.current;
    const column =
      previous && previous !== scale
        ? columnOfDate(scale, dateAtX(previous, scroller.scrollLeft))
        : initialColumn(scale, today);
    scroller.scrollTo({ left: column * scale.columnWidth });
    previousScale.current = scale;
  }, [scale, today]);

  const scrollToToday = () => {
    scrollerRef.current?.scrollTo({
      left: initialColumn(scale, today) * scale.columnWidth,
      behavior: matches('(prefers-reduced-motion: reduce)') ? 'auto' : 'smooth',
    });
  };

  const virtualRows = rowVirtualizer
    .getVirtualItems()
    .map((item) => ({ index: item.index, top: item.start - HEADER_HEIGHT }));
  const columns = columnVirtualizer.getVirtualItems().map((item) => item.index);

  return (
    <div
      className={styles.workspace}
      style={
        {
          '--task-panel-width': `${panelWidth}px`,
          '--timeline-width': `${scale.totalWidth}px`,
          '--header-height': `${HEADER_HEIGHT}px`,
          '--row-height': `${ROW_HEIGHT}px`,
          '--rows-height': `${rowsHeight}px`,
        } as CSSProperties
      }
    >
      <div className={styles.toolbarRow}>
        <div className={styles.panelTools}>
          <MilestonesTool today={today} />
        </div>
        <TimelineToolbar onToday={scrollToToday} criticalCount={criticalCount} />
      </div>
      <div ref={scrollerRef} className={styles.scroller} data-testid="workspace-scroller">
        <div className={styles.grid}>
          <div className={styles.corner}>
            <ProjectTotals summary={summary} />
            {/* The list has its own accessible name; this is the visible column heading. */}
            <div className={styles.cornerTitle} aria-hidden="true">
              Task Name
            </div>
          </div>
          <div className={styles.timelineHeader}>
            <TimelineHeader
              scale={scale}
              columns={columns}
              todayColumn={highlighted}
              todaySlot={todaySlot}
              milestones={milestones}
            />
          </div>
          <div className={styles.taskColumn}>
            <TaskList
              rows={rows}
              spans={spans}
              virtualRows={virtualRows}
              totalHeight={rowsHeight}
              scrollToRow={(index) => rowVirtualizer.scrollToIndex(index)}
              rowHeight={ROW_HEIGHT}
              headerHeight={HEADER_HEIGHT}
            />
          </div>
          <div className={styles.timelineBody}>
            <TimelineBody
              scale={scale}
              rows={rows}
              tasks={project.tasks}
              spans={spans}
              actualSpans={showActualDates ? actualSpans : null}
              virtualRows={virtualRows}
              rowsHeight={rowsHeight}
              todaySlot={todaySlot}
              milestones={milestones}
              criticalIds={critical?.criticalIds ?? null}
              arrows={arrows}
              rowHeight={ROW_HEIGHT}
            />
          </div>
        </div>
      </div>
      <TaskNotice />
      {resizable && (
        <PanelDivider
          width={panelWidth}
          max={maxWidth}
          onDrag={setDragWidth}
          onChange={(width) => {
            setChosenWidth(width);
            setDragWidth(null);
          }}
        />
      )}
    </div>
  );
}
