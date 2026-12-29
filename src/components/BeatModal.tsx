import React, { useEffect, useState } from 'react';
import { Copy, Trash2, X } from 'lucide-react';
import { BEAT_ROLE_LABELS, BeatCard, BeatRole } from '../types/story';

interface BeatModalProps {
  beat: BeatCard;
  rowLabel: string;
  colLabel: string;
  onSave: (patch: Partial<BeatCard>) => void;
  onDuplicate?: () => void;
  onDelete: () => void;
  onClose: () => void;
}

export const BeatModal: React.FC<BeatModalProps> = ({
  beat,
  rowLabel,
  colLabel,
  onSave,
  onDuplicate,
  onDelete,
  onClose,
}) => {
  const [title, setTitle] = useState(beat.title);
  const [role, setRole] = useState<BeatRole>(beat.role);
  const [progressInfo, setProgressInfo] = useState(beat.progressInfo);
  const [endingQuestion, setEndingQuestion] = useState(beat.endingQuestion);
  const [body, setBody] = useState(beat.body);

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
      title: title.trim() || '無題のビート',
      role,
      progressInfo,
      endingQuestion,
      body,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-xl bg-white shadow-2xl border border-slate-200 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-3">
          <div>
            <p className="text-xs font-medium text-slate-500">
              {rowLabel} × {colLabel}
            </p>
            <h2 className="text-base font-bold text-slate-800">ビート編集</h2>
          </div>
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
                タイトル / 概要
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                autoFocus
                placeholder="例：主人公が違和感に気づく"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                役割・使命
              </label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as BeatRole)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
              >
                {(Object.keys(BEAT_ROLE_LABELS) as BeatRole[]).map((r) => (
                  <option key={r} value={r}>
                    {BEAT_ROLE_LABELS[r]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              進展情報（1シーン1情報）
            </label>
            <input
              type="text"
              value={progressInfo}
              onChange={(e) => setProgressInfo(e.target.value)}
              placeholder="このビートで読者・キャラに開示される新しい情報"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              シーン終わりの問い（次へ引き込む疑問）
            </label>
            <input
              type="text"
              value={endingQuestion}
              onChange={(e) => setEndingQuestion(e.target.value)}
              placeholder="例：なぜ敵はここを知っていたのか？"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              詳細メモ
            </label>
            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              rows={4}
              placeholder="行動・感情の変化・背景など"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
            />
          </div>

          <div className="flex items-center justify-between border-t border-slate-200 pt-4">
            <div className="flex items-center gap-1">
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
              {onDuplicate && (
                <button
                  type="button"
                  onClick={() => {
                    onDuplicate();
                    onClose();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100"
                >
                  <Copy className="h-4 w-4" />
                  複製
                </button>
              )}
            </div>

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
