import React, { useState } from 'react';
import { Copy, GripVertical, Plus, Sparkles, X } from 'lucide-react';
import { useStoryStore } from '../store/useStoryStore';
import { BEAT_ROLE_LABELS, BeatCard, BeatRole } from '../types/story';
import { BeatModal } from './BeatModal';

const ROLE_BADGE_STYLES: Record<BeatRole, string> = {
  setup: 'bg-sky-100 text-sky-800 border-sky-200',
  turning_point: 'bg-amber-100 text-amber-800 border-amber-300',
  payoff: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  bridge: 'bg-slate-100 text-slate-700 border-slate-200',
  other: 'bg-indigo-50 text-indigo-700 border-indigo-200',
};

interface UnplacedBeatsDockProps {
  onClose: () => void;
}

export const UnplacedBeatsDock: React.FC<UnplacedBeatsDockProps> = ({ onClose }) => {
  const {
    project,
    addUnplacedBeat,
    updateUnplacedBeat,
    duplicateUnplacedBeat,
    deleteUnplacedBeat,
    unplaceBeatToDock,
  } = useStoryStore();

  const [quickTitle, setQuickTitle] = useState('');
  const [editingBeat, setEditingBeat] = useState<BeatCard | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);

  const handleQuickAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = quickTitle.trim();
    if (!trimmed) return;
    addUnplacedBeat({ title: trimmed });
    setQuickTitle('');
  };

  const handleDragStart = (e: React.DragEvent, beatId: string) => {
    e.dataTransfer.setData(
      'application/json',
      JSON.stringify({ source: 'dock', beatId }),
    );
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const raw = e.dataTransfer.getData('application/json');
    if (!raw) return;
    try {
      const payload = JSON.parse(raw) as {
        source?: string;
        fromRowId?: string;
        fromColId?: string;
        beatId?: string;
      };
      if (
        (payload.source === 'matrix' || !payload.source) &&
        payload.fromRowId &&
        payload.fromColId &&
        payload.beatId
      ) {
        unplaceBeatToDock(payload.fromRowId, payload.fromColId, payload.beatId);
      }
    } catch {
      // Ignore malformed payload
    }
  };

  return (
    <aside
      onDragOver={(e) => {
        e.preventDefault();
        if (!isDragOver) setIsDragOver(true);
      }}
      onDragLeave={() => {
        if (isDragOver) setIsDragOver(false);
      }}
      onDrop={handleDrop}
      className={`flex w-72 shrink-0 flex-col border-l border-slate-300 bg-white transition-colors ${
        isDragOver ? 'bg-indigo-50/70 ring-2 ring-inset ring-indigo-400' : ''
      }`}
    >
      <div className="flex items-center justify-between border-b border-slate-200 px-3.5 py-2.5">
        <div className="flex items-center gap-1.5">
          <Sparkles className="h-4 w-4 text-amber-500" />
          <h2 className="text-xs font-bold text-slate-800">
            未配置ビート（{project.unplacedBeats.length}）
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          aria-label="閉じる"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <form onSubmit={handleQuickAdd} className="border-b border-slate-200 p-2.5">
        <div className="flex gap-1.5">
          <input
            type="text"
            value={quickTitle}
            onChange={(e) => setQuickTitle(e.target.value)}
            placeholder="思いついたビートを追加..."
            className="min-w-0 flex-1 rounded-md border border-slate-300 px-2.5 py-1.5 text-xs focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
          />
          <button
            type="submit"
            className="inline-flex shrink-0 items-center gap-0.5 rounded-md bg-indigo-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            <Plus className="h-3.5 w-3.5" />
            追加
          </button>
        </div>
        <p className="mt-1.5 text-[11px] text-slate-500">
          マトリクスのセルへドラッグ＆ドロップで配置（逆戻しも可）
        </p>
      </form>

      <div className="flex-1 space-y-2 overflow-y-auto p-2.5">
        {project.unplacedBeats.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-300 p-4 text-center text-xs text-slate-400">
            思いついたシーンやイベントをここに溜めて、後からマトリクスへ配置できます。
          </div>
        ) : (
          project.unplacedBeats.map((beat) => (
            <div
              key={beat.id}
              draggable
              onDragStart={(e) => handleDragStart(e, beat.id)}
              onClick={() => setEditingBeat(beat)}
              className="group cursor-pointer rounded-lg border border-slate-200 bg-white p-2 shadow-2xs transition hover:border-indigo-300 hover:shadow-xs"
            >
              <div className="mb-1 flex items-center justify-between gap-1">
                <span
                  className={`inline-block rounded border px-1.5 py-0.2 text-[10px] font-semibold ${
                    ROLE_BADGE_STYLES[beat.role]
                  }`}
                >
                  {BEAT_ROLE_LABELS[beat.role]}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      duplicateUnplacedBeat(beat.id);
                    }}
                    title="ビートを複製"
                    aria-label="ビートを複製"
                    className="rounded p-0.5 text-slate-400 opacity-0 transition hover:bg-slate-100 hover:text-indigo-600 group-hover:opacity-100"
                  >
                    <Copy className="h-3 w-3" />
                  </button>
                  <GripVertical className="h-3.5 w-3.5 text-slate-300 group-hover:text-slate-500" />
                </div>
              </div>
              <p className="text-xs font-semibold text-slate-800 leading-snug">
                {beat.title || '（無題のビート）'}
              </p>
              {beat.progressInfo && (
                <p className="mt-1 line-clamp-2 text-[11px] text-slate-500">
                  情報: {beat.progressInfo}
                </p>
              )}
            </div>
          ))
        )}
      </div>

      {editingBeat && (
        <BeatModal
          beat={editingBeat}
          rowLabel="未配置ビート"
          colLabel="アイデアストック"
          onSave={(patch) => updateUnplacedBeat(editingBeat.id, patch)}
          onDuplicate={() => duplicateUnplacedBeat(editingBeat.id)}
          onDelete={() => deleteUnplacedBeat(editingBeat.id)}
          onClose={() => setEditingBeat(null)}
        />
      )}
    </aside>
  );
};
