import React, { useEffect, useState } from 'react';
import { Trash2, X } from 'lucide-react';
import { TimelineEvent, TimelinePoint, TimelineTrack } from '../types/story';

const EVENT_COLORS = [
  { id: 'indigo', label: '藍', bg: 'bg-indigo-100 border-indigo-300 text-indigo-900', dot: 'bg-indigo-600' },
  { id: 'amber', label: '琥珀', bg: 'bg-amber-100 border-amber-300 text-amber-900', dot: 'bg-amber-600' },
  { id: 'emerald', label: '緑', bg: 'bg-emerald-100 border-emerald-300 text-emerald-900', dot: 'bg-emerald-600' },
  { id: 'rose', label: '赤', bg: 'bg-rose-100 border-rose-300 text-rose-900', dot: 'bg-rose-600' },
  { id: 'sky', label: '空', bg: 'bg-sky-100 border-sky-300 text-sky-900', dot: 'bg-sky-600' },
  { id: 'slate', label: '灰', bg: 'bg-slate-200 border-slate-300 text-slate-900', dot: 'bg-slate-600' },
];

export function getEventColorClasses(colorId?: string) {
  return EVENT_COLORS.find((c) => c.id === colorId) ?? EVENT_COLORS[0];
}

interface TimelineEventModalProps {
  initialEvent: Omit<TimelineEvent, 'id'> & { id?: string };
  tracks: TimelineTrack[];
  eraLabel: string;
  onSave: (data: Omit<TimelineEvent, 'id'>) => void;
  onDelete?: () => void;
  onClose: () => void;
}

const PointInputs: React.FC<{
  label: string;
  eraLabel: string;
  value: TimelinePoint;
  onChange: (next: TimelinePoint) => void;
}> = ({ label, eraLabel, value, onChange }) => {
  const num = (v: string, fallback: number) => {
    const parsed = Number.parseInt(v, 10);
    return Number.isNaN(parsed) ? fallback : parsed;
  };

  return (
    <div>
      <span className="mb-1 block text-xs font-semibold text-slate-700">
        {label}（{eraLabel}）
      </span>
      <div className="grid grid-cols-5 gap-1.5">
        <div>
          <label className="block text-[10px] text-slate-500">年</label>
          <input
            type="number"
            value={value.year}
            onChange={(e) => onChange({ ...value, year: num(e.target.value, value.year) })}
            className="w-full rounded border border-slate-300 px-2 py-1 text-xs"
          />
        </div>
        <div>
          <label className="block text-[10px] text-slate-500">月</label>
          <input
            type="number"
            min={1}
            max={12}
            value={value.month}
            onChange={(e) =>
              onChange({ ...value, month: Math.min(12, Math.max(1, num(e.target.value, 1))) })
            }
            className="w-full rounded border border-slate-300 px-2 py-1 text-xs"
          />
        </div>
        <div>
          <label className="block text-[10px] text-slate-500">日</label>
          <input
            type="number"
            min={1}
            max={31}
            value={value.day}
            onChange={(e) =>
              onChange({ ...value, day: Math.min(31, Math.max(1, num(e.target.value, 1))) })
            }
            className="w-full rounded border border-slate-300 px-2 py-1 text-xs"
          />
        </div>
        <div>
          <label className="block text-[10px] text-slate-500">時</label>
          <input
            type="number"
            min={0}
            max={23}
            value={value.hour}
            onChange={(e) =>
              onChange({ ...value, hour: Math.min(23, Math.max(0, num(e.target.value, 0))) })
            }
            className="w-full rounded border border-slate-300 px-2 py-1 text-xs"
          />
        </div>
        <div>
          <label className="block text-[10px] text-slate-500">分</label>
          <input
            type="number"
            min={0}
            max={59}
            value={value.minute}
            onChange={(e) =>
              onChange({ ...value, minute: Math.min(59, Math.max(0, num(e.target.value, 0))) })
            }
            className="w-full rounded border border-slate-300 px-2 py-1 text-xs"
          />
        </div>
      </div>
    </div>
  );
};

export const TimelineEventModal: React.FC<TimelineEventModalProps> = ({
  initialEvent,
  tracks,
  eraLabel,
  onSave,
  onDelete,
  onClose,
}) => {
  const [title, setTitle] = useState(initialEvent.title);
  const [trackId, setTrackId] = useState(initialEvent.trackId);
  const [start, setStart] = useState<TimelinePoint>(initialEvent.start);
  const [hasEnd, setHasEnd] = useState(Boolean(initialEvent.end));
  const [end, setEnd] = useState<TimelinePoint>(
    initialEvent.end ?? { ...initialEvent.start, year: initialEvent.start.year + 1 },
  );
  const [color, setColor] = useState(initialEvent.color ?? 'indigo');
  const [description, setDescription] = useState(initialEvent.description);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      trackId,
      ...(initialEvent.laneRow !== undefined ? { laneRow: initialEvent.laneRow } : {}),
      title: title.trim() || '無題の出来事',
      description,
      start,
      end: hasEnd ? end : undefined,
      color,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-xl border border-slate-200 bg-white shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-3">
          <h2 className="text-base font-bold text-slate-800">
            {initialEvent.id ? '出来事の編集' : '出来事の追加'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
            aria-label="閉じる"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                タイトル
              </label>
              <input
                type="text"
                autoFocus
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="例：おこめファーム設立"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                項目（レーン）
              </label>
              <select
                value={trackId}
                onChange={(e) => setTrackId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
              >
                {tracks.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <PointInputs label="開始日時" eraLabel={eraLabel} value={start} onChange={setStart} />

          <div>
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={hasEnd}
                onChange={(e) => setHasEnd(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
              期間イベントにする（終了日時を指定）
            </label>
            {hasEnd && (
              <div className="mt-2">
                <PointInputs label="終了日時" eraLabel={eraLabel} value={end} onChange={setEnd} />
              </div>
            )}
          </div>

          <div>
            <span className="mb-1.5 block text-xs font-semibold text-slate-700">表示色</span>
            <div className="flex items-center gap-2">
              {EVENT_COLORS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setColor(c.id)}
                  className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs font-medium ${
                    color === c.id ? `${c.bg} ring-2 ring-indigo-400` : 'border-slate-200 text-slate-600'
                  }`}
                >
                  <span className={`h-2.5 w-2.5 rounded-full ${c.dot}`} />
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">詳細メモ</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="出来事の背景や影響など"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
            />
          </div>

          <div className="flex items-center justify-between border-t border-slate-200 pt-4">
            {onDelete ? (
              <button
                type="button"
                onClick={() => {
                  onDelete();
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50"
              >
                <Trash2 className="h-4 w-4" />
                削除
              </button>
            ) : (
              <div />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                キャンセル
              </button>
              <button
                type="submit"
                className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                保存
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
