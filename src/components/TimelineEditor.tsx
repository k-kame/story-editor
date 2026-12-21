import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  Plus,
  Trash2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useStoryStore } from '../store/useStoryStore';
import { TimelineEvent, TimelineResolution } from '../types/story';
import {
  TIMELINE_RESOLUTIONS,
  formatTimelinePoint,
  generateTimelineTicks,
  minutesToPoint,
  moveEventPreservingSubUnits,
  pointToMinutes,
  snapPointToResolution,
} from '../utils/timelineMath';
import { TimelineEventModal, getEventColorClasses } from './TimelineEventModal';

const TRACK_HEADER_WIDTH = 224; // w-56
const TIMELINE_CANVAS_WIDTH = 3600;

export const TimelineEditor: React.FC = () => {
  const {
    project,
    updateTimelineSettings,
    shiftTimelineYears,
    addTimelineTrack,
    updateTimelineTrack,
    moveTimelineTrack,
    deleteTimelineTrack,
    addTimelineEvent,
    updateTimelineEvent,
    deleteTimelineEvent,
  } = useStoryStore();

  const { eraLabel, baseYear, tracks, events } = project.timeline;

  const [resolutionIdx, setResolutionIdx] = useState<number>(2); // Default '1y'
  const [viewStartMinutes, setViewStartMinutes] = useState<number>(() => {
    const baseMin = pointToMinutes({ year: baseYear, month: 1, day: 1, hour: 0, minute: 0 });
    const initMeta = TIMELINE_RESOLUTIONS[2];
    const initPxPerMin = initMeta.tickWidthPx / initMeta.approxMinutesPerTick;
    return baseMin - (TIMELINE_CANVAS_WIDTH / 2) / initPxPerMin;
  });
  const [editingEvent, setEditingEvent] = useState<
    (Omit<TimelineEvent, 'id'> & { id?: string }) | null
  >(null);
  const [editingTickYear, setEditingTickYear] = useState<{
    idx: number;
    originalYear: number;
    draft: string;
  } | null>(null);
  const [dragOverTrackId, setDragOverTrackId] = useState<string | null>(null);

  const canvasRef = useRef<HTMLDivElement | null>(null);
  const didInitScrollRef = useRef(false);

  const resolution = TIMELINE_RESOLUTIONS[resolutionIdx];
  const pxPerMinute = resolution.tickWidthPx / resolution.approxMinutesPerTick;

  const commitTickYearEdit = () => {
    if (!editingTickYear) return;
    const parsed = Number.parseInt(editingTickYear.draft, 10);
    const { originalYear } = editingTickYear;
    setEditingTickYear(null);
    if (Number.isNaN(parsed) || parsed === originalYear) return;

    const delta = parsed - originalYear;
    shiftTimelineYears(delta);
    // Keep viewport centered on the newly shifted year
    const currentStartPt = minutesToPoint(viewStartMinutes);
    const shiftedStartMin = pointToMinutes({
      ...currentStartPt,
      year: currentStartPt.year + delta,
    });
    setViewStartMinutes(shiftedStartMin);
  };

  // Center initial scroll near baseYear once mounted
  React.useEffect(() => {
    if (!didInitScrollRef.current && canvasRef.current) {
      didInitScrollRef.current = true;
      canvasRef.current.scrollLeft = Math.max(0, TIMELINE_CANVAS_WIDTH / 2 - 160);
    }
  }, []);

  const visibleMinutesSpan = TIMELINE_CANVAS_WIDTH / pxPerMinute;
  const viewEndMinutes = viewStartMinutes + visibleMinutesSpan;

  const ticks = useMemo(
    () => generateTimelineTicks(viewStartMinutes, viewEndMinutes, resolution.id, eraLabel),
    [viewStartMinutes, viewEndMinutes, resolution.id, eraLabel],
  );

  const zoomAt = (nextIdx: number, pivotMinutes: number, cursorInViewport: number) => {
    const clampedIdx = Math.max(0, Math.min(TIMELINE_RESOLUTIONS.length - 1, nextIdx));
    if (clampedIdx === resolutionIdx) return;
    const nextMeta = TIMELINE_RESOLUTIONS[clampedIdx];
    const nextPxPerMinute = nextMeta.tickWidthPx / nextMeta.approxMinutesPerTick;
    const nextStart = pivotMinutes - (TIMELINE_CANVAS_WIDTH / 2) / nextPxPerMinute;
    setResolutionIdx(clampedIdx);
    setViewStartMinutes(nextStart);
    requestAnimationFrame(() => {
      if (canvasRef.current) {
        canvasRef.current.scrollLeft = Math.max(0, TIMELINE_CANVAS_WIDTH / 2 - cursorInViewport);
      }
    });
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (!canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const cursorInViewport = Math.max(0, e.clientX - rect.left - TRACK_HEADER_WIDTH);
    const xInCanvas = canvasRef.current.scrollLeft + cursorInViewport;

    // Shift+Wheel or horizontal trackpad swipe pans horizontally
    if (e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
      const deltaPx = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      canvasRef.current.scrollLeft += deltaPx;
      return;
    }

    if (e.deltaY === 0) return;
    e.preventDefault();
    const pivotMinutes = viewStartMinutes + xInCanvas / pxPerMinute;
    const direction = e.deltaY < 0 ? 1 : -1; // Wheel up = zoom in (finer resolution)
    zoomAt(resolutionIdx + direction, pivotMinutes, cursorInViewport);
  };

  const handlePan = (tickSteps: number) => {
    const el = canvasRef.current;
    const deltaPx = tickSteps * resolution.tickWidthPx;
    if (!el) {
      setViewStartMinutes((prev) => prev + tickSteps * resolution.approxMinutesPerTick);
      return;
    }
    const maxScroll = el.scrollWidth - el.clientWidth;
    if (
      (deltaPx < 0 && el.scrollLeft <= 2) ||
      (deltaPx > 0 && el.scrollLeft >= maxScroll - 2)
    ) {
      setViewStartMinutes((prev) => prev + tickSteps * resolution.approxMinutesPerTick);
    } else {
      el.scrollBy({ left: deltaPx, behavior: 'smooth' });
    }
  };

  const handleJumpToBaseYear = () => {
    const baseMin = pointToMinutes({ year: baseYear, month: 1, day: 1, hour: 0, minute: 0 });
    setViewStartMinutes(baseMin - (TIMELINE_CANVAS_WIDTH / 2) / pxPerMinute);
    requestAnimationFrame(() => {
      if (canvasRef.current) {
        canvasRef.current.scrollLeft = Math.max(0, TIMELINE_CANVAS_WIDTH / 2 - 160);
      }
    });
  };

  const handleTrackDoubleClick = (e: React.MouseEvent<HTMLDivElement>, trackId: string) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(0, e.clientX - rect.left);
    const y = e.clientY - rect.top;
    const laneRow: 0 | 1 = y >= rect.height / 2 ? 1 : 0;
    const clickedMinutes = viewStartMinutes + x / pxPerMinute;
    const pt = snapPointToResolution(minutesToPoint(clickedMinutes), resolution.id);
    setEditingEvent({
      trackId,
      laneRow,
      title: '',
      description: '',
      start: pt,
      color: 'indigo',
    });
  };

  return (
    <div className="flex flex-1 flex-col overflow-hidden bg-slate-100">
      {/* Timeline Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-300 bg-white px-4 py-2">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5">
            <label className="text-xs font-semibold text-slate-600">暦:</label>
            <input
              type="text"
              value={eraLabel}
              onChange={(e) => updateTimelineSettings({ eraLabel: e.target.value })}
              className="w-20 rounded border border-slate-300 px-2 py-1 text-xs font-medium"
            />
          </div>
          <div className="flex items-center gap-1.5">
            <label className="text-xs font-semibold text-slate-600">基準年:</label>
            <input
              type="number"
              value={baseYear}
              onChange={(e) => {
                const parsed = Number.parseInt(e.target.value, 10);
                if (!Number.isNaN(parsed)) {
                  updateTimelineSettings({ baseYear: parsed });
                }
              }}
              className="w-20 rounded border border-slate-300 px-2 py-1 text-xs font-medium"
            />
            <button
              type="button"
              onClick={handleJumpToBaseYear}
              className="rounded border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
            >
              基準年へ
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Pan Controls */}
          <div className="flex items-center rounded-md border border-slate-200 bg-white">
            <button
              type="button"
              onClick={() => handlePan(-3)}
              title="過去へ移動"
              className="p-1.5 text-slate-600 hover:bg-slate-100"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="border-x border-slate-200 px-2 text-[11px] font-medium text-slate-500">
              移動
            </span>
            <button
              type="button"
              onClick={() => handlePan(3)}
              title="未来へ移動"
              className="p-1.5 text-slate-600 hover:bg-slate-100"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {/* Zoom / Resolution Controls */}
          <div className="flex items-center gap-1 rounded-md border border-slate-200 bg-white px-1.5 py-1">
            <button
              type="button"
              disabled={resolutionIdx === 0}
              onClick={() => {
                const scrollLeft = canvasRef.current?.scrollLeft ?? 0;
                zoomAt(resolutionIdx - 1, viewStartMinutes + (scrollLeft + 300) / pxPerMinute, 300);
              }}
              title="縮小（広い期間を表示）"
              className="rounded p-1 text-slate-600 hover:bg-slate-100 disabled:opacity-30"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <select
              value={resolution.id}
              onChange={(e) => {
                const nextIdx = TIMELINE_RESOLUTIONS.findIndex(
                  (r) => r.id === (e.target.value as TimelineResolution),
                );
                if (nextIdx !== -1) {
                  const scrollLeft = canvasRef.current?.scrollLeft ?? 0;
                  zoomAt(nextIdx, viewStartMinutes + (scrollLeft + 300) / pxPerMinute, 300);
                }
              }}
              aria-label="時間解像度"
              className="bg-transparent px-1 text-xs font-semibold text-slate-700 focus:outline-none"
            >
              {TIMELINE_RESOLUTIONS.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={resolutionIdx === TIMELINE_RESOLUTIONS.length - 1}
              onClick={() => {
                const scrollLeft = canvasRef.current?.scrollLeft ?? 0;
                zoomAt(resolutionIdx + 1, viewStartMinutes + (scrollLeft + 300) / pxPerMinute, 300);
              }}
              title="拡大（細かい時間を表示）"
              className="rounded p-1 text-slate-600 hover:bg-slate-100 disabled:opacity-30"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={() =>
              setEditingEvent({
                trackId: tracks[0]?.id ?? '',
                title: '',
                description: '',
                start: { year: baseYear, month: 1, day: 1, hour: 0, minute: 0 },
                color: 'indigo',
              })
            }
            className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            <Plus className="h-3.5 w-3.5" />
            出来事を追加
          </button>
        </div>
      </div>

      {/* Hint bar */}
      <div className="border-b border-slate-200 bg-slate-50 px-4 py-1 text-[11px] text-slate-500">
        マウスホイール：拡大・縮小（100年〜30分） ／ 年目盛りダブルクリック：年号を基準に全体をシフト ／
        レーン上をダブルクリック：その日時に出来事を追加
      </div>

      {/* Timeline Grid */}
      <div
        ref={canvasRef}
        onWheel={handleWheel}
        className="relative flex-1 overflow-auto select-none"
      >
        <div style={{ width: `${TRACK_HEADER_WIDTH + TIMELINE_CANVAS_WIDTH}px` }}>
          {/* Top Time Ruler */}
          <div className="sticky top-0 z-30 flex border-b border-slate-300 bg-slate-200">
            <div className="sticky left-0 z-40 w-56 shrink-0 border-r border-slate-300 bg-slate-200 px-3 py-2 text-xs font-bold text-slate-700">
              項目（キャラ・組織など）
            </div>
            <div
              style={{ width: `${TIMELINE_CANVAS_WIDTH}px` }}
              className="relative h-11 shrink-0 overflow-hidden bg-slate-100"
            >
            {ticks.map((tick, idx) => {
              const x = (tick.minutes - viewStartMinutes) * pxPerMinute;
              const isEditingThisYear = editingTickYear?.idx === idx;
              const canEditYear = tick.year !== undefined;

              return (
                <div
                  key={`${tick.minutes}-${idx}`}
                  style={{ left: `${x}px` }}
                  className="absolute top-0 bottom-0 border-l border-slate-300 pl-1.5 pt-1"
                >
                  {isEditingThisYear ? (
                    <input
                      type="number"
                      autoFocus
                      value={editingTickYear.draft}
                      onChange={(e) =>
                        setEditingTickYear({ ...editingTickYear, draft: e.target.value })
                      }
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          commitTickYearEdit();
                        } else if (e.key === 'Escape') {
                          setEditingTickYear(null);
                        }
                      }}
                      onBlur={commitTickYearEdit}
                      aria-label="年号をシフト"
                      className="mt-1 w-20 rounded border border-indigo-500 bg-white px-1.5 py-0.5 text-xs font-bold text-slate-900 focus:outline-none"
                    />
                  ) : (
                    <>
                      {tick.subLabel && (
                        <span
                          onDoubleClick={
                            canEditYear && resolution.id !== '100y' && resolution.id !== '10y' && resolution.id !== '1y'
                              ? () =>
                                  setEditingTickYear({
                                    idx,
                                    originalYear: tick.year!,
                                    draft: String(tick.year!),
                                  })
                              : undefined
                          }
                          title={canEditYear ? 'ダブルクリックで年号を基準に全体をシフト' : undefined}
                          className={`block text-[10px] font-bold text-indigo-700 leading-none ${
                            canEditYear ? 'cursor-pointer hover:underline' : ''
                          }`}
                        >
                          {tick.subLabel}
                        </span>
                      )}
                      <span
                        onDoubleClick={
                          canEditYear
                            ? () =>
                                setEditingTickYear({
                                  idx,
                                  originalYear: tick.year!,
                                  draft: String(tick.year!),
                                })
                            : undefined
                        }
                        title={canEditYear ? 'ダブルクリックで年号を基準に全体をシフト' : undefined}
                        className={`text-[11px] font-semibold text-slate-700 whitespace-nowrap ${
                          canEditYear ? 'cursor-pointer hover:text-indigo-700 hover:underline' : ''
                        }`}
                      >
                        {tick.label}
                      </span>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Tracks */}
        {tracks.map((track, idx) => {
          const trackEvents = events.filter((e) => e.trackId === track.id);

          return (
            <div key={track.id} className="flex border-b border-slate-200 bg-white">
              {/* Track Header */}
              <div className="group sticky left-0 z-20 flex w-56 shrink-0 flex-col justify-between border-r border-slate-300 bg-white p-2.5">
                <input
                  type="text"
                  value={track.label}
                  onChange={(e) => updateTimelineTrack(track.id, { label: e.target.value })}
                  aria-label="年表項目名"
                  className="w-full rounded px-1.5 py-0.5 text-sm font-semibold text-slate-800 bg-transparent hover:bg-slate-100 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-300"
                />
                <div className="mt-1 flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveTimelineTrack(track.id, 'up')}
                    title="上へ"
                    className="rounded border border-slate-200 p-0.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                  >
                    <ArrowUp className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === tracks.length - 1}
                    onClick={() => moveTimelineTrack(track.id, 'down')}
                    title="下へ"
                    className="rounded border border-slate-200 p-0.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                  >
                    <ArrowDown className="h-3 w-3" />
                  </button>
                  {tracks.length > 1 && (
                    <button
                      type="button"
                      onClick={() => deleteTimelineTrack(track.id)}
                      title="項目を削除"
                      className="rounded border border-slate-200 p-0.5 text-rose-500 hover:bg-rose-50"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  )}
                </div>
              </div>

              {/* Track Time Lane */}
              <div
                onDoubleClick={(e) => handleTrackDoubleClick(e, track.id)}
                onDragOver={(e) => {
                  e.preventDefault();
                  if (dragOverTrackId !== track.id) setDragOverTrackId(track.id);
                }}
                onDragLeave={() => {
                  if (dragOverTrackId === track.id) setDragOverTrackId(null);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOverTrackId(null);
                  const eventId = e.dataTransfer.getData('text/timeline-event-id');
                  if (!eventId) return;
                  const ev = events.find((item) => item.id === eventId);
                  if (!ev) return;

                  const rect = e.currentTarget.getBoundingClientRect();
                  const x = Math.max(0, e.clientX - rect.left);
                  const y = e.clientY - rect.top;
                  const laneRow: 0 | 1 = y >= rect.height / 2 ? 1 : 0;
                  const droppedPt = minutesToPoint(viewStartMinutes + x / pxPerMinute);
                  const patch = moveEventPreservingSubUnits(
                    ev,
                    droppedPt,
                    track.id,
                    resolution.id,
                    laneRow,
                  );
                  updateTimelineEvent(ev.id, patch);
                }}
                style={{ width: `${TIMELINE_CANVAS_WIDTH}px` }}
                className={`relative min-h-20 shrink-0 overflow-hidden transition-colors ${
                  dragOverTrackId === track.id
                    ? 'bg-indigo-50/50 ring-1 ring-inset ring-indigo-300'
                    : 'bg-white hover:bg-slate-50/40'
                }`}
              >
                {/* Vertical Gridlines */}
                {ticks.map((tick, tIdx) => {
                  const x = (tick.minutes - viewStartMinutes) * pxPerMinute;
                  return (
                    <div
                      key={`grid-${tick.minutes}-${tIdx}`}
                      style={{ left: `${x}px` }}
                      className="pointer-events-none absolute top-0 bottom-0 border-l border-slate-100"
                    />
                  );
                })}

                {/* Upper/Lower Sub-row Divider */}
                <div className="pointer-events-none absolute top-1/2 right-0 left-0 border-t border-dashed border-slate-100" />

                {/* Events */}
                {trackEvents.map((ev) => {
                  const startMin = pointToMinutes(ev.start);
                  const endMin = ev.end ? pointToMinutes(ev.end) : startMin;
                  const x = (startMin - viewStartMinutes) * pxPerMinute;
                  const isRange = Boolean(ev.end && endMin > startMin);
                  const widthPx = isRange ? Math.max(24, (endMin - startMin) * pxPerMinute) : undefined;
                  const colorStyle = getEventColorClasses(ev.color);
                  const laneTop = (ev.laneRow ?? 0) === 1 ? 42 : 8;

                  return (
                    <button
                      key={ev.id}
                      type="button"
                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.setData('text/timeline-event-id', ev.id);
                        e.dataTransfer.effectAllowed = 'move';
                      }}
                      onClick={(e) => {
                        e.stopPropagation();
                        setEditingEvent(ev);
                      }}
                      style={{
                        left: `${x}px`,
                        top: `${laneTop}px`,
                        ...(widthPx !== undefined ? { width: `${widthPx}px` } : {}),
                      }}
                      title={`${ev.title}\n${formatTimelinePoint(ev.start, eraLabel)}${
                        ev.end ? ` 〜 ${formatTimelinePoint(ev.end, eraLabel)}` : ''
                      }`}
                      className={`absolute z-10 flex items-center gap-1.5 rounded-md border px-2 py-1 text-left text-xs font-semibold shadow-2xs transition hover:z-20 hover:shadow-sm ${colorStyle.bg}`}
                    >
                      <span className={`h-2 w-2 shrink-0 rounded-full ${colorStyle.dot}`} />
                      <span className="truncate max-w-44">{ev.title || '（無題）'}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}

        {/* Add Track Row */}
        <div className="flex border-b border-slate-200 bg-slate-50">
          <div className="sticky left-0 z-20 w-56 shrink-0 border-r border-slate-300 bg-white px-3 py-2">
            <button
              type="button"
              onClick={() => addTimelineTrack()}
              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-indigo-600 hover:bg-indigo-50"
            >
              <Plus className="h-3.5 w-3.5" />
              項目を追加
            </button>
          </div>
          <div style={{ width: `${TIMELINE_CANVAS_WIDTH}px` }} className="shrink-0 bg-slate-50/50" />
        </div>
        </div>
      </div>

      {editingEvent && (
        <TimelineEventModal
          initialEvent={editingEvent}
          tracks={tracks}
          eraLabel={eraLabel}
          onSave={(data) => {
            if (editingEvent.id) {
              updateTimelineEvent(editingEvent.id, data);
            } else {
              addTimelineEvent(data);
            }
          }}
          onDelete={
            editingEvent.id
              ? () => deleteTimelineEvent(editingEvent.id!)
              : undefined
          }
          onClose={() => setEditingEvent(null)}
        />
      )}
    </div>
  );
};
