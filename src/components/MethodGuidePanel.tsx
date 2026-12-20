import React, { useState } from 'react';
import { BookOpen, CheckCircle2, X } from 'lucide-react';
import { PHASE_GUIDES, SCENE_CHECKLIST_ITEMS } from '../data/methodGuides';
import { useStoryStore } from '../store/useStoryStore';
import { PhaseId } from '../types/story';

interface MethodGuidePanelProps {
  onClose: () => void;
}

export const MethodGuidePanel: React.FC<MethodGuidePanelProps> = ({ onClose }) => {
  const { project, toggleChecklistItem } = useStoryStore();
  const [subTab, setSubTab] = useState<'structure' | 'scene'>('structure');
  const [selectedPhase, setSelectedPhase] = useState<PhaseId>('P1');

  const activeGuide = PHASE_GUIDES.find((g) => g.phase === selectedPhase) ?? PHASE_GUIDES[0];
  const checkedMap = project.checklistChecks ?? {};

  const sceneCheckedCount = SCENE_CHECKLIST_ITEMS.filter((item) => checkedMap[item.id]).length;

  return (
    <aside className="flex w-80 shrink-0 flex-col border-l border-slate-300 bg-white">
      <div className="flex items-center justify-between border-b border-slate-200 px-3.5 py-2.5">
        <div className="flex items-center gap-1.5">
          <BookOpen className="h-4 w-4 text-indigo-600" />
          <h2 className="text-xs font-bold text-slate-800">メソッド支援ガイド</h2>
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

      {/* Sub Tabs */}
      <div className="grid grid-cols-2 border-b border-slate-200 bg-slate-50 p-1">
        <button
          type="button"
          onClick={() => setSubTab('structure')}
          className={`rounded-md py-1.5 text-xs font-semibold transition ${
            subTab === 'structure'
              ? 'bg-white text-indigo-700 shadow-2xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          構成ガイド・チェック
        </button>
        <button
          type="button"
          onClick={() => setSubTab('scene')}
          className={`rounded-md py-1.5 text-xs font-semibold transition ${
            subTab === 'scene'
              ? 'bg-white text-indigo-700 shadow-2xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          シーンチェック（{sceneCheckedCount}/{SCENE_CHECKLIST_ITEMS.length}）
        </button>
      </div>

      {subTab === 'structure' ? (
        <div className="flex flex-1 flex-col overflow-y-auto p-3.5 space-y-4">
          {/* Phase Selector Pills */}
          <div className="flex flex-wrap gap-1">
            {PHASE_GUIDES.map((g) => {
              const isSelected = g.phase === selectedPhase;
              const isTP = g.phase === 'PP1' || g.phase === 'MP' || g.phase === 'PP2';
              return (
                <button
                  key={g.phase}
                  type="button"
                  onClick={() => setSelectedPhase(g.phase)}
                  className={`rounded-md border px-2 py-1 text-[11px] font-bold transition ${
                    isSelected
                      ? isTP
                        ? 'border-amber-400 bg-amber-100 text-amber-900'
                        : 'border-indigo-400 bg-indigo-100 text-indigo-900'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {g.phase}
                </button>
              );
            })}
          </div>

          {/* Active Phase Mission & Rules */}
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-2">
            <h3 className="text-xs font-bold text-slate-800">{activeGuide.title}</h3>
            <p className="text-xs font-medium text-indigo-700">
              使命：{activeGuide.mission}
            </p>
            <ul className="list-disc space-y-1 pl-4 text-[11px] text-slate-600">
              {activeGuide.rules.map((rule, idx) => (
                <li key={idx}>{rule}</li>
              ))}
            </ul>
          </div>

          {/* Checklist for Active Phase */}
          <div>
            <div className="mb-2 flex items-center gap-1.5 text-xs font-bold text-slate-700">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
              確認チェックリスト
            </div>
            <div className="space-y-1.5">
              {activeGuide.checklist.map((item) => (
                <label
                  key={item.id}
                  className="flex cursor-pointer items-start gap-2 rounded-lg border border-slate-200 p-2 text-xs text-slate-700 hover:bg-slate-50"
                >
                  <input
                    type="checkbox"
                    checked={Boolean(checkedMap[item.id])}
                    onChange={() => toggleChecklistItem(item.id)}
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  <span className={checkedMap[item.id] ? 'text-slate-400 line-through' : ''}>
                    {item.label}
                  </span>
                </label>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="flex flex-1 flex-col overflow-y-auto p-3.5 space-y-3">
          <p className="text-xs text-slate-500">
            各シーン（ビート）の品質を検証するためのチェックリストです。
          </p>
          <div className="space-y-1.5">
            {SCENE_CHECKLIST_ITEMS.map((item) => (
              <label
                key={item.id}
                className="flex cursor-pointer items-start gap-2 rounded-lg border border-slate-200 p-2 text-xs text-slate-700 hover:bg-slate-50"
              >
                <input
                  type="checkbox"
                  checked={Boolean(checkedMap[item.id])}
                  onChange={() => toggleChecklistItem(item.id)}
                  className="mt-0.5 h-3.5 w-3.5 shrink-0 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
                <span className={checkedMap[item.id] ? 'text-slate-400 line-through' : ''}>
                  {item.label}
                </span>
              </label>
            ))}
          </div>
        </div>
      )}
    </aside>
  );
};
