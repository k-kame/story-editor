import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  CheckSquare,
  Compass,
  CornerDownRight,
  GripVertical,
  Lightbulb,
  Plus,
  Target,
  Trash2,
} from 'lucide-react';
import { useStoryStore } from '../store/useStoryStore';
import { ConceptEvaluations, PHASES, PhaseId, WhatIfItem } from '../types/story';

const EVALUATION_ITEMS: Array<{ key: keyof ConceptEvaluations; label: string }> = [
  { key: 'originality', label: 'オリジナリティがあって新鮮か' },
  { key: 'freshTwist', label: '少なくとも新たな視点やひねりがあるか' },
  { key: 'settingReady', label: 'ストーリーを展開する舞台設定ができるか' },
  { key: 'compellingQuestion', label: '答えが知りたくなる魅力的な問いか' },
  { key: 'drivesPlot', label: '新たな「What if?」を生み、プロット展開を促すか' },
];

const TP_LIST: Array<{ key: PhaseId; label: string; isTurningPoint: boolean }> = PHASES.map(
  (p) => ({
    key: p.id,
    label: `${p.label}（${p.subtitle}）`,
    isTurningPoint: p.isTurningPoint,
  }),
);

export const CoreElementsEditor: React.FC = () => {
  const { project, updateConcept, updateTheme, updateSkeleton } = useStoryStore();
  const { concept, theme, skeleton } = project.coreElements;
  const [dragOverTp, setDragOverTp] = useState<PhaseId | null>(null);

  const createWhatIfId = () =>
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? `wif-${crypto.randomUUID().slice(0, 8)}`
      : `wif-${Math.random().toString(36).slice(2, 10)}`;

  const handleChainChange = (index: number, value: string) => {
    const next = [...concept.whatIfChain];
    next[index] = { ...next[index], text: value };
    updateConcept({ whatIfChain: next });
  };

  const handleAddChain = () => {
    const newItem: WhatIfItem = { id: createWhatIfId(), text: '', depth: 0 };
    updateConcept({ whatIfChain: [...concept.whatIfChain, newItem] });
  };

  const handleAddChildChain = (index: number) => {
    const parent = concept.whatIfChain[index];
    const next = [...concept.whatIfChain];
    next.splice(index + 1, 0, {
      id: createWhatIfId(),
      text: '',
      depth: Math.min(4, parent.depth + 1),
    });
    updateConcept({ whatIfChain: next });
  };

  const handleIndentChain = (index: number, delta: -1 | 1) => {
    const next = [...concept.whatIfChain];
    const target = next[index];
    const nextDepth = Math.max(0, Math.min(4, target.depth + delta));
    if (nextDepth === target.depth) return;
    next[index] = { ...target, depth: nextDepth };
    updateConcept({ whatIfChain: next });
  };

  const handleMoveChain = (index: number, direction: 'up' | 'down') => {
    const targetIdx = direction === 'up' ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= concept.whatIfChain.length) return;
    const next = [...concept.whatIfChain];
    const [removed] = next.splice(index, 1);
    next.splice(targetIdx, 0, removed);
    updateConcept({ whatIfChain: next });
  };

  const handleRemoveChain = (index: number) => {
    updateConcept({
      whatIfChain: concept.whatIfChain.filter((_, i) => i !== index),
    });
  };

  const handleTpAdd = (tpKey: PhaseId) => {
    updateConcept({
      turningPointWhatIfs: {
        ...concept.turningPointWhatIfs,
        [tpKey]: [...concept.turningPointWhatIfs[tpKey], ''],
      },
    });
  };

  const handleTpChange = (tpKey: PhaseId, index: number, value: string) => {
    const next = [...concept.turningPointWhatIfs[tpKey]];
    next[index] = value;
    updateConcept({
      turningPointWhatIfs: {
        ...concept.turningPointWhatIfs,
        [tpKey]: next,
      },
    });
  };

  const handleTpRemove = (tpKey: PhaseId, index: number) => {
    updateConcept({
      turningPointWhatIfs: {
        ...concept.turningPointWhatIfs,
        [tpKey]: concept.turningPointWhatIfs[tpKey].filter((_, i) => i !== index),
      },
    });
  };

  const handleTpMove = (tpKey: PhaseId, index: number, direction: 'up' | 'down') => {
    const tpOrder: PhaseId[] = ['P1', 'PP1', 'P2', 'MP', 'P3', 'PP2', 'P4'];
    const tpIdx = tpOrder.indexOf(tpKey);
    const list = concept.turningPointWhatIfs[tpKey];

    if (direction === 'up') {
      if (index > 0) {
        const next = [...list];
        const [item] = next.splice(index, 1);
        next.splice(index - 1, 0, item);
        updateConcept({
          turningPointWhatIfs: { ...concept.turningPointWhatIfs, [tpKey]: next },
        });
      } else if (tpIdx > 0) {
        const prevKey = tpOrder[tpIdx - 1];
        const nextSource = list.filter((_, i) => i !== index);
        const nextTarget = [...concept.turningPointWhatIfs[prevKey], list[index]];
        updateConcept({
          turningPointWhatIfs: {
            ...concept.turningPointWhatIfs,
            [tpKey]: nextSource,
            [prevKey]: nextTarget,
          },
        });
      }
    } else {
      if (index < list.length - 1) {
        const next = [...list];
        const [item] = next.splice(index, 1);
        next.splice(index + 1, 0, item);
        updateConcept({
          turningPointWhatIfs: { ...concept.turningPointWhatIfs, [tpKey]: next },
        });
      } else if (tpIdx < tpOrder.length - 1) {
        const nextKey = tpOrder[tpIdx + 1];
        const nextSource = list.filter((_, i) => i !== index);
        const nextTarget = [list[index], ...concept.turningPointWhatIfs[nextKey]];
        updateConcept({
          turningPointWhatIfs: {
            ...concept.turningPointWhatIfs,
            [tpKey]: nextSource,
            [nextKey]: nextTarget,
          },
        });
      }
    }
  };

  const handleTpDrop = (fromKey: PhaseId, fromIdx: number, toKey: PhaseId) => {
    if (fromKey === toKey) return;
    const item = concept.turningPointWhatIfs[fromKey][fromIdx];
    if (item === undefined) return;
    updateConcept({
      turningPointWhatIfs: {
        ...concept.turningPointWhatIfs,
        [fromKey]: concept.turningPointWhatIfs[fromKey].filter((_, i) => i !== fromIdx),
        [toKey]: [...concept.turningPointWhatIfs[toKey], item],
      },
    });
  };

  const toggleEvaluation = (key: keyof ConceptEvaluations) => {
    updateConcept({
      evaluations: {
        ...concept.evaluations,
        [key]: !concept.evaluations[key],
      },
    });
  };

  const checkedCount = EVALUATION_ITEMS.filter((item) => concept.evaluations[item.key]).length;

  return (
    <div className="flex-1 overflow-auto bg-slate-100 p-4 sm:p-6">
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Left Column: Concept & What If */}
        <section className="space-y-5 rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
            <Lightbulb className="h-5 w-5 text-amber-500" />
            <div>
              <h2 className="text-base font-bold text-slate-800">
                1. コンセプト設定（What if?）
              </h2>
              <p className="text-xs text-slate-500">
                アイデアを「もし〜なら？」の問いに変換し、多段階に展開・評価します
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                メインの「What if?」
              </label>
              <textarea
                rows={2}
                value={concept.whatIf}
                onChange={(e) => updateConcept({ whatIf: e.target.value })}
                placeholder="例：もし植物が動き出し、人間と共存を模索し始めたら？"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                ジャンル
              </label>
              <input
                type="text"
                value={concept.genre}
                onChange={(e) => updateConcept({ genre: e.target.value })}
                placeholder="例：SF日常 / ミステリー"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
              />
            </div>
          </div>

          {/* Multi-stage What if? */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-700">
                多段階の「What if?」展開
              </label>
              <button
                type="button"
                onClick={handleAddChain}
                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-indigo-600 hover:bg-indigo-50"
              >
                <Plus className="h-3.5 w-3.5" />
                問いを追加
              </button>
            </div>
            {concept.whatIfChain.length === 0 ? (
              <p className="rounded-lg border border-dashed border-slate-300 bg-slate-50 px-3 py-2.5 text-xs text-slate-500">
                「問いを追加」から、メインの What if? から派生する次の問いを書き出せます。
              </p>
            ) : (
              <div className="space-y-2">
                {concept.whatIfChain.map((item, idx) => (
                  <div
                    key={item.id}
                    style={{ paddingLeft: `${item.depth * 20}px` }}
                    className="flex items-center gap-1"
                  >
                    {item.depth > 0 ? (
                      <CornerDownRight className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    ) : (
                      <span className="w-5 shrink-0 text-right text-xs font-semibold text-slate-400">
                        •
                      </span>
                    )}
                    <input
                      type="text"
                      value={item.text}
                      onChange={(e) => handleChainChange(idx, e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Tab') {
                          e.preventDefault();
                          handleIndentChain(idx, e.shiftKey ? -1 : 1);
                        }
                      }}
                      placeholder="さらに「もし〜なら？」（Tab/Shift+Tabで階層変更）"
                      className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                    />
                    <button
                      type="button"
                      disabled={item.depth === 0}
                      onClick={() => handleIndentChain(idx, -1)}
                      title="階層を浅くする（Shift+Tab）"
                      aria-label="階層を浅くする"
                      className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={item.depth >= 4}
                      onClick={() => handleIndentChain(idx, 1)}
                      title="階層を深くする（Tab）"
                      aria-label="階層を深くする"
                      className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30"
                    >
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAddChildChain(idx)}
                      title="この項目の下に子を追加"
                      aria-label="子を追加"
                      className="rounded-md p-1 text-slate-400 hover:bg-indigo-50 hover:text-indigo-600"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => handleMoveChain(idx, 'up')}
                      title="上へ移動"
                      aria-label="上へ移動"
                      className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === concept.whatIfChain.length - 1}
                      onClick={() => handleMoveChain(idx, 'down')}
                      title="下へ移動"
                      aria-label="下へ移動"
                      className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveChain(idx)}
                      className="rounded-md p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      aria-label="削除"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Concept Evaluation Checklist */}
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
            <div className="mb-2 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700">
                <CheckSquare className="h-4 w-4 text-emerald-600" />
                コンセプト評価基準
              </span>
              <span className="text-xs font-semibold text-slate-500">
                {checkedCount} / {EVALUATION_ITEMS.length}
              </span>
            </div>
            <div className="space-y-1.5">
              {EVALUATION_ITEMS.map((item) => (
                <label
                  key={item.key}
                  className="flex cursor-pointer items-center gap-2 rounded px-1.5 py-1 text-xs text-slate-700 hover:bg-white"
                >
                  <input
                    type="checkbox"
                    checked={concept.evaluations[item.key]}
                    onChange={() => toggleEvaluation(item.key)}
                    className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  <span>{item.label}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Turning Point What if? */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="block text-xs font-semibold text-slate-700">
                途中評価：パート・転換点ごとの「What if?」
              </label>
              <span className="text-[11px] text-slate-400">
                ↑↓やドラッグでパート・転換点をまたいで移動可
              </span>
            </div>
            <div className="space-y-2.5">
              {TP_LIST.map(({ key, label, isTurningPoint }, tpIdx) => {
                const items = concept.turningPointWhatIfs[key];
                const isDragOver = dragOverTp === key;
                return (
                  <div
                    key={key}
                    onDragOver={(e) => {
                      e.preventDefault();
                      if (dragOverTp !== key) setDragOverTp(key);
                    }}
                    onDragLeave={() => {
                      if (dragOverTp === key) setDragOverTp(null);
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      setDragOverTp(null);
                      const raw = e.dataTransfer.getData('application/x-tp-whatif');
                      if (!raw) return;
                      try {
                        const parsed = JSON.parse(raw) as {
                          fromKey: PhaseId;
                          fromIdx: number;
                        };
                        handleTpDrop(parsed.fromKey, parsed.fromIdx, key);
                      } catch {
                        // Ignore malformed payload
                      }
                    }}
                    className={`rounded-lg border p-2.5 transition-colors ${
                      isDragOver
                        ? 'border-amber-400 bg-amber-50/80'
                        : isTurningPoint
                          ? 'border-amber-200 bg-amber-50/40'
                          : 'border-slate-200 bg-slate-50/60'
                    }`}
                  >
                    <div className="mb-1.5 flex items-center justify-between">
                      <span
                        className={`text-[11px] font-bold ${
                          isTurningPoint ? 'text-amber-800' : 'text-slate-700'
                        }`}
                      >
                        {label}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleTpAdd(key)}
                        className="inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[11px] font-semibold text-indigo-600 hover:bg-indigo-50"
                      >
                        <Plus className="h-3 w-3" />
                        追加
                      </button>
                    </div>

                    {items.length === 0 ? (
                      <p className="text-[11px] text-slate-400">
                        「追加」から {key} の「もし〜なら？」を追加できます
                      </p>
                    ) : (
                      <div className="space-y-1.5">
                        {items.map((val, idx) => {
                          const canMoveUp = !(tpIdx === 0 && idx === 0);
                          const canMoveDown = !(
                            tpIdx === TP_LIST.length - 1 && idx === items.length - 1
                          );
                          return (
                            <div
                              key={idx}
                              draggable
                              onDragStart={(e) => {
                                e.dataTransfer.setData(
                                  'application/x-tp-whatif',
                                  JSON.stringify({ fromKey: key, fromIdx: idx }),
                                );
                                e.dataTransfer.effectAllowed = 'move';
                              }}
                              className="flex items-center gap-1"
                            >
                              <GripVertical className="h-3.5 w-3.5 shrink-0 cursor-grab text-slate-300" />
                              <input
                                type="text"
                                value={val}
                                onChange={(e) => handleTpChange(key, idx, e.target.value)}
                                placeholder={`${key} で生まれる「もし〜なら？」`}
                                className="flex-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-200"
                              />
                              <button
                                type="button"
                                disabled={!canMoveUp}
                                onClick={() => handleTpMove(key, idx, 'up')}
                                title="上へ（先頭の場合は前の転換点へ）"
                                aria-label="上へ移動"
                                className="rounded p-1 text-slate-400 hover:bg-white hover:text-slate-700 disabled:opacity-30"
                              >
                                <ArrowUp className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={!canMoveDown}
                                onClick={() => handleTpMove(key, idx, 'down')}
                                title="下へ（末尾の場合は次の転換点へ）"
                                aria-label="下へ移動"
                                className="rounded p-1 text-slate-400 hover:bg-white hover:text-slate-700 disabled:opacity-30"
                              >
                                <ArrowDown className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleTpRemove(key, idx)}
                                title="削除"
                                aria-label="削除"
                                className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              コンセプトメモ
            </label>
            <textarea
              rows={3}
              value={concept.notes}
              onChange={(e) => updateConcept({ notes: e.target.value })}
              placeholder="舞台設定やフックの補足メモ"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
            />
          </div>
        </section>

        {/* Right Column: Theme & Story Skeleton */}
        <div className="space-y-6">
          <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
              <Compass className="h-5 w-5 text-indigo-600" />
              <div>
                <h2 className="text-base font-bold text-slate-800">2. テーマ定義</h2>
                <p className="text-xs text-slate-500">
                  出来事の要約ではなく「何についてのストーリーか（真理・教訓）」を定めます
                </p>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                テーマ（ストーリーが伝える意味）
              </label>
              <textarea
                rows={2}
                value={theme.statement}
                onChange={(e) => updateTheme({ statement: e.target.value })}
                placeholder="例：無知や思い込みを手放し、他者と対等に協力する責任を引き受ける話"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                人物のアークとの連動
              </label>
              <textarea
                rows={2}
                value={theme.arcConnection}
                onChange={(e) => updateTheme({ arcConnection: e.target.value })}
                placeholder="主人公がどの「内面の悪魔」を克服するとこのテーマが立ち現れるか"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                テーマ補足メモ
              </label>
              <textarea
                rows={2}
                value={theme.notes}
                onChange={(e) => updateTheme({ notes: e.target.value })}
                placeholder="対比させたい価値観やサブテーマなど"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
              />
            </div>
          </section>

          <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
              <Target className="h-5 w-5 text-rose-600" />
              <div>
                <h2 className="text-base font-bold text-slate-800">
                  物語の骨格（【問題】【敵】【目的】）
                </h2>
                <p className="text-xs text-slate-500">
                  結末の8パターンや対立軸を整理するための基本3要素です
                </p>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                【問題】主人公が解決すべきこと
              </label>
              <textarea
                rows={2}
                value={skeleton.problem}
                onChange={(e) => updateSkeleton({ problem: e.target.value })}
                placeholder="物語の開始時に主人公が直面している解決すべき問題"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                【敵】問題解決を阻むもの（外的勢力・自分自身の思い込み等）
              </label>
              <textarea
                rows={2}
                value={skeleton.enemy}
                onChange={(e) => updateSkeleton({ enemy: e.target.value })}
                placeholder="敵対キャラクター、環境、あるいは主人公自身の無知・思い込み"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                【目的】主人公（および主要キャラ）が達成すべきゴール
              </label>
              <textarea
                rows={2}
                value={skeleton.goal}
                onChange={(e) => updateSkeleton({ goal: e.target.value })}
                placeholder="最終的に獲得／奪還／達成したいもの"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
              />
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
