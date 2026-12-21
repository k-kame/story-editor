import { TimelineEvent, TimelinePoint, TimelineResolution } from '../types/story';

export interface ResolutionMeta {
  id: TimelineResolution;
  label: string;
  approxMinutesPerTick: number;
  tickWidthPx: number;
}

export const TIMELINE_RESOLUTIONS: ResolutionMeta[] = [
  { id: '100y', label: '100年ごと', approxMinutesPerTick: 100 * 365.2425 * 1440, tickWidthPx: 110 },
  { id: '10y', label: '10年ごと', approxMinutesPerTick: 10 * 365.2425 * 1440, tickWidthPx: 110 },
  { id: '1y', label: '1年ごと', approxMinutesPerTick: 365.2425 * 1440, tickWidthPx: 100 },
  { id: '1mo', label: 'ひと月ごと', approxMinutesPerTick: 30.436875 * 1440, tickWidthPx: 100 },
  { id: '1w', label: '一週間ごと', approxMinutesPerTick: 7 * 1440, tickWidthPx: 100 },
  { id: '1d', label: '一日ごと', approxMinutesPerTick: 1440, tickWidthPx: 96 },
  { id: '1h', label: '一時間ごと', approxMinutesPerTick: 60, tickWidthPx: 88 },
  { id: '30m', label: '30分ごと', approxMinutesPerTick: 30, tickWidthPx: 88 },
];

export function getResolutionMeta(res: TimelineResolution): ResolutionMeta {
  return TIMELINE_RESOLUTIONS.find((r) => r.id === res) ?? TIMELINE_RESOLUTIONS[2];
}

export function pointToMinutes(p: TimelinePoint): number {
  const d = new Date(0);
  d.setUTCFullYear(p.year, p.month - 1, p.day);
  d.setUTCHours(p.hour, p.minute, 0, 0);
  return Math.floor(d.getTime() / 60000);
}

export function minutesToPoint(minutes: number): TimelinePoint {
  const d = new Date(Math.round(minutes) * 60000);
  return {
    year: d.getUTCFullYear(),
    month: d.getUTCMonth() + 1,
    day: d.getUTCDate(),
    hour: d.getUTCHours(),
    minute: d.getUTCMinutes(),
  };
}

export function formatTimelinePoint(p: TimelinePoint, eraLabel: string): string {
  const mm = String(p.month).padStart(2, '0');
  const dd = String(p.day).padStart(2, '0');
  const hh = String(p.hour).padStart(2, '0');
  const min = String(p.minute).padStart(2, '0');
  return `${eraLabel} ${p.year}年${mm}月${dd}日 ${hh}:${min}`;
}

export interface TimelineTick {
  minutes: number;
  label: string;
  subLabel?: string;
  year?: number;
}

export function generateTimelineTicks(
  viewStartMinutes: number,
  viewEndMinutes: number,
  resolution: TimelineResolution,
  eraLabel: string,
): TimelineTick[] {
  const ticks: TimelineTick[] = [];
  const startPt = minutesToPoint(viewStartMinutes);
  const maxTicks = 200;

  if (resolution === '100y' || resolution === '10y' || resolution === '1y') {
    const stepYears = resolution === '100y' ? 100 : resolution === '10y' ? 10 : 1;
    let y = Math.floor(startPt.year / stepYears) * stepYears;
    for (let i = 0; i < maxTicks; i++) {
      const m = pointToMinutes({ year: y, month: 1, day: 1, hour: 0, minute: 0 });
      if (m > viewEndMinutes) break;
      if (m >= viewStartMinutes - getResolutionMeta(resolution).approxMinutesPerTick) {
        ticks.push({
          minutes: m,
          label: `${y}年`,
          subLabel: i === 0 || y % (stepYears * 5) === 0 ? eraLabel : undefined,
          year: y,
        });
      }
      y += stepYears;
    }
    return ticks;
  }

  if (resolution === '1mo') {
    let y = startPt.year;
    let mo = startPt.month;
    for (let i = 0; i < maxTicks; i++) {
      const m = pointToMinutes({ year: y, month: mo, day: 1, hour: 0, minute: 0 });
      if (m > viewEndMinutes) break;
      if (m >= viewStartMinutes - 32 * 1440) {
        const showYear = mo === 1 || ticks.length === 0;
        ticks.push({
          minutes: m,
          label: `${mo}月`,
          subLabel: showYear ? `${eraLabel} ${y}年` : undefined,
          ...(showYear ? { year: y } : {}),
        });
      }
      mo += 1;
      if (mo > 12) {
        mo = 1;
        y += 1;
      }
    }
    return ticks;
  }

  if (resolution === '1w') {
    // Align to start of day
    let m = pointToMinutes({
      year: startPt.year,
      month: startPt.month,
      day: startPt.day,
      hour: 0,
      minute: 0,
    });
    const step = 7 * 1440;
    for (let i = 0; i < maxTicks; i++) {
      if (m > viewEndMinutes) break;
      const pt = minutesToPoint(m);
      ticks.push({
        minutes: m,
        label: `${pt.month}/${pt.day}`,
        subLabel: ticks.length === 0 || (pt.month === 1 && pt.day <= 7) ? `${pt.year}年` : undefined,
      });
      m += step;
    }
    return ticks;
  }

  if (resolution === '1d') {
    let m = pointToMinutes({
      year: startPt.year,
      month: startPt.month,
      day: startPt.day,
      hour: 0,
      minute: 0,
    });
    const step = 1440;
    for (let i = 0; i < maxTicks; i++) {
      if (m > viewEndMinutes) break;
      const pt = minutesToPoint(m);
      ticks.push({
        minutes: m,
        label: `${pt.month}/${pt.day}`,
        subLabel: pt.day === 1 || ticks.length === 0 ? `${pt.year}年` : undefined,
      });
      m += step;
    }
    return ticks;
  }

  // '1h' or '30m'
  const step = resolution === '1h' ? 60 : 30;
  let m = Math.floor(viewStartMinutes / step) * step;
  for (let i = 0; i < maxTicks; i++) {
    if (m > viewEndMinutes) break;
    const pt = minutesToPoint(m);
    const hh = String(pt.hour).padStart(2, '0');
    const mm = String(pt.minute).padStart(2, '0');
    ticks.push({
      minutes: m,
      label: `${hh}:${mm}`,
      subLabel:
        (pt.hour === 0 && pt.minute === 0) || ticks.length === 0
          ? `${pt.year}/${pt.month}/${pt.day}`
          : undefined,
    });
    m += step;
  }
  return ticks;
}

export function snapPointToResolution(
  pt: TimelinePoint,
  resolution: TimelineResolution,
): TimelinePoint {
  switch (resolution) {
    case '100y':
    case '10y':
    case '1y':
      return { year: pt.year, month: 1, day: 1, hour: 0, minute: 0 };
    case '1mo':
      return { year: pt.year, month: pt.month, day: 1, hour: 0, minute: 0 };
    case '1w':
    case '1d':
      return { year: pt.year, month: pt.month, day: pt.day, hour: 0, minute: 0 };
    case '1h':
      return { year: pt.year, month: pt.month, day: pt.day, hour: pt.hour, minute: 0 };
    case '30m':
      return {
        year: pt.year,
        month: pt.month,
        day: pt.day,
        hour: pt.hour,
        minute: pt.minute < 30 ? 0 : 30,
      };
  }
}

export function moveEventPreservingSubUnits(
  ev: TimelineEvent,
  droppedPt: TimelinePoint,
  targetTrackId: string,
  resolution: TimelineResolution,
  laneRow?: 0 | 1,
): Partial<TimelineEvent> {
  let newStart: TimelinePoint;

  switch (resolution) {
    case '100y':
    case '10y':
    case '1y':
      newStart = { ...ev.start, year: droppedPt.year };
      break;
    case '1mo':
      newStart = { ...ev.start, year: droppedPt.year, month: droppedPt.month };
      break;
    case '1w':
    case '1d':
      newStart = {
        ...ev.start,
        year: droppedPt.year,
        month: droppedPt.month,
        day: droppedPt.day,
      };
      break;
    case '1h':
      newStart = {
        ...ev.start,
        year: droppedPt.year,
        month: droppedPt.month,
        day: droppedPt.day,
        hour: droppedPt.hour,
      };
      break;
    case '30m':
      newStart = {
        year: droppedPt.year,
        month: droppedPt.month,
        day: droppedPt.day,
        hour: droppedPt.hour,
        minute: droppedPt.minute < 30 ? 0 : 30,
      };
      break;
  }

  let newEnd: TimelinePoint | undefined;
  if (ev.end) {
    if (resolution === '100y' || resolution === '10y' || resolution === '1y') {
      const deltaYears = newStart.year - ev.start.year;
      newEnd = { ...ev.end, year: ev.end.year + deltaYears };
    } else {
      const deltaMinutes = pointToMinutes(newStart) - pointToMinutes(ev.start);
      newEnd = minutesToPoint(pointToMinutes(ev.end) + deltaMinutes);
    }
  }

  return {
    trackId: targetTrackId,
    ...(laneRow !== undefined ? { laneRow } : {}),
    start: newStart,
    ...(newEnd ? { end: newEnd } : {}),
  };
}
