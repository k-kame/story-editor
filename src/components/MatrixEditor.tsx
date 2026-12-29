import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BookOpen,
  Columns2,
  Copy,
  Plus,
  Rows2,
  Sparkles,
  Trash2,
  User,
} from 'lucide-react';
import { useStoryStore } from '../store/useStoryStore';
import {
  BEAT_ROLE_LABELS,
  BeatCard,
  BeatRole,
  MatrixColumn,
  MatrixRow,
  PHASES,
  PhaseDefinition,
  makeCellKey,
} from '../types/story';
import { BeatModal } from './BeatModal';
import { MethodGuidePanel } from './MethodGuidePanel';
import { UnplacedBeatsDock } from './UnplacedBeatsDock';

const ROLE_BADGE_STYLES: Record<BeatRole, string> = {
  setup: 'bg-sky-100 text-sky-800 border-sky-200',
  turning_point: 'bg-amber-100 text-amber-800 border-amber-300',
  payoff: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  bridge: 'bg-slate-100 text-slate-700 border-slate-200',
  other: 'bg-indigo-50 text-indigo-700 border-indigo-200',
};

const STRUCTURE_ROW_HINTS: Record<string, string> = {
  障害: 'キャラの前進を止める壁・ペナルティ・期限',
  新規要素: 'その区間で初登場するガジェット・ルール・謎・伏線',
  '(サブ)コンセプト': '学園・日常の小さな「もしも」（本編の軸を支える変化球）',
  サブコンセプト: '学園・日常の小さな「もしも」（本編の軸を支える変化球）',
  テーマ: '「真理・教訓」がどう揺さぶられ、どう回収されるか',
};

interface EditingBeatTarget {
  rowId: string;
  colId: string;
  beat: BeatCard;
}

interface DragPayload {
  source?: 'matrix' | 'dock';
  fromRowId?: string;
  fromColId?: string;
  beatId: string;
}

interface MatrixEditorProps {
  onOpenCharacter?: (characterId: string) => void;
}

export const MatrixEditor: React.FC<MatrixEditorProps> = ({ onOpenCharacter }) => {
  const {
    project,
    insertColumn,
    updateColumn,
    moveColumn,
    deleteColumn,
    addRow,
    insertRow,
    updateRow,
    moveRow,
    deleteRow,
    addBeat,
    updateBeat,
    duplicateBeat,
    deleteBeat,
    moveBeat,
    placeBeatFromDock,
  } = useStoryStore();

  const [editingBeat, setEditingBeat] = useState<EditingBeatTarget | null>(null);
  const [dragOverCell, setDragOverCell] = useState<string | null>(null);
  const [showDock, setShowDock] = useState(false);
  const [showGuide, setShowGuide] = useState(false);

  const visibleCharacterRows = useMemo(() => {
    const charMap = new Map(project.characters.map((c) => [c.id, c]));
    return project.rows.filter((r) => {
      if (r.section !== 'character') return false;
      if (!r.characterId) return true;
      const linked = charMap.get(r.characterId);
      return linked ? linked.showInMatrix : true;
    });
  }, [project.rows, project.characters]);
  const structureRows = useMemo(
    () => project.rows.filter((r) => r.section === 'structure'),
    [project.rows],
  );

  // Group columns by phase in PHASES order
  const phaseGroups = useMemo(() => {
    const groups: Array<{ phase: PhaseDefinition; columns: MatrixColumn[] }> = [];
    for (const phase of PHASES) {
      const cols = project.columns.filter((c) => c.phase === phase.id);
      if (cols.length > 0) {
        groups.push({ phase, columns: cols });
      }
    }
    return groups;
  }, [project.columns]);

  const orderedColumns = useMemo(
    () => phaseGroups.flatMap((g) => g.columns),
    [phaseGroups],
  );

  const handleAddAndEditBeat = (rowId: string, colId: string, isTurningPoint: boolean) => {
    const created = addBeat(rowId, colId, {
      title: '',
      role: isTurningPoint ? 'turning_point' : 'other',
    });
    setEditingBeat({ rowId, colId, beat: created });
  };

  const handleDragStart = (
    e: React.DragEvent,
    fromRowId: string,
    fromColId: string,
    beatId: string,
  ) => {
    const payload: DragPayload = { source: 'matrix', fromRowId, fromColId, beatId };
    e.dataTransfer.setData('application/json', JSON.stringify(payload));
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDrop = (e: React.DragEvent, toRowId: string, toColId: string) => {
    e.preventDefault();
    setDragOverCell(null);
    const raw = e.dataTransfer.getData('application/json');
    if (!raw) return;
    try {
      const payload = JSON.parse(raw) as DragPayload;
      if (payload.source === 'dock' && payload.beatId) {
        placeBeatFromDock(payload.beatId, toRowId, toColId);
      } else if (payload.fromRowId && payload.fromColId && payload.beatId) {
        moveBeat(payload.fromRowId, payload.fromColId, payload.beatId, toRowId, toColId);
      }
    } catch {
      // Ignore malformed drag payload
    }
  };

  const renderRow = (row: MatrixRow, sectionCount: number, isFirstInStructure: boolean) => {
    const linkedChar = row.characterId
      ? project.characters.find((c) => c.id === row.characterId)
      : undefined;
    const sameCharRowCount =
      row.section === 'character'
        ? project.rows.filter((r) => r.section === 'character' && r.characterId === row.characterId)
            .length
        : 0;
    const canDeleteRow = row.section === 'character' ? sameCharRowCount > 1 : sectionCount > 1;

    return (
      <tr
        key={row.id}
        className={
          isFirstInStructure ? 'border-t-2 border-dashed border-slate-400' : 'border-t border-slate-200'
        }
      >
        {/* Sticky Row Header */}
        <th
          scope="row"
          className={`sticky left-0 z-10 w-56 min-w-56 border-r border-slate-300 p-2.5 text-left align-top font-normal ${
            row.section === 'character' ? 'bg-white' : 'bg-slate-50'
          }`}
        >
          <div className="group flex flex-col gap-1">
            {row.section === 'character' ? (
              <div className="px-1.5 py-0.5">
                <div className="text-sm font-semibold text-slate-800">
                  {linkedChar?.name ?? row.label}
                </div>
                {linkedChar?.role && (
                  <div className="text-[11px] font-normal text-slate-500">{linkedChar.role}</div>
                )}
              </div>
            ) : (
              <div>
                <input
                  type="text"
                  value={row.label}
                  onChange={(e) => updateRow(row.id, { label: e.target.value })}
                  aria-label="行ラベル"
                  className="w-full rounded px-1.5 py-0.5 text-sm font-semibold text-slate-800 bg-transparent hover:bg-slate-100 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-300"
                />
                {STRUCTURE_ROW_HINTS[row.label.trim()] && (
                  <p className="px-1.5 text-[10px] leading-snug text-slate-500">
                    {STRUCTURE_ROW_HINTS[row.label.trim()]}
                  </p>
                )}
              </div>
            )}
            {row.subLabel !== undefined ? (
              <input
                type="text"
                value={row.subLabel}
                onChange={(e) => updateRow(row.id, { subLabel: e.target.value })}
                placeholder="サブラベル（例：内面）"
                className="w-full rounded px-1.5 py-0.5 text-xs text-slate-500 bg-transparent hover:bg-slate-100 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-300"
              />
            ) : null}

            <div className="mt-1 flex flex-wrap items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
              {row.characterId && onOpenCharacter && (
                <button
                  type="button"
                  onClick={() => onOpenCharacter(row.characterId!)}
                  title="キャラクターシートを開く"
                  className="inline-flex items-center gap-0.5 rounded border border-indigo-200 bg-indigo-50 px-1.5 py-0.5 text-[11px] font-medium text-indigo-700 hover:bg-indigo-100"
                >
                  <User className="h-3 w-3" />
                  シート
                </button>
              )}
              <button
                type="button"
                onClick={() => insertRow(row.id, 'below', true)}
                title="この行を分割（サブラベル付きの行を下に挿入）"
                className="inline-flex items-center gap-0.5 rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[11px] text-slate-600 hover:bg-indigo-50 hover:text-indigo-700"
              >
                <Rows2 className="h-3 w-3" />
                分割
              </button>
              {row.section === 'structure' && (
                <button
                  type="button"
                  onClick={() => insertRow(row.id, 'below', false)}
                  title="下に新しい行を挿入"
                  className="inline-flex items-center gap-0.5 rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[11px] text-slate-600 hover:bg-indigo-50 hover:text-indigo-700"
                >
                  <Plus className="h-3 w-3" />
                  挿入
                </button>
              )}
              {(row.section === 'structure' || sameCharRowCount > 1) && (
                <>
                  <button
                    type="button"
                    onClick={() => moveRow(row.id, 'up')}
                    title="上へ移動"
                    className="rounded border border-slate-200 bg-white p-0.5 text-slate-500 hover:bg-slate-100"
                  >
                    <ArrowUp className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveRow(row.id, 'down')}
                    title="下へ移動"
                    className="rounded border border-slate-200 bg-white p-0.5 text-slate-500 hover:bg-slate-100"
                  >
                    <ArrowDown className="h-3 w-3" />
                  </button>
                </>
              )}
              {canDeleteRow && (
                <button
                  type="button"
                  onClick={() => deleteRow(row.id)}
                  title={row.section === 'character' ? '分割行を削除' : '行を削除'}
                  className="rounded border border-slate-200 bg-white p-0.5 text-rose-500 hover:bg-rose-50"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              )}
            </div>
          </div>
        </th>

        {/* Matrix Cells */}
        {orderedColumns.map((col) => {
          const phaseDef = PHASES.find((p) => p.id === col.phase);
          const isTP = phaseDef?.isTurningPoint ?? false;
          const cellKey = makeCellKey(row.id, col.id);
          const cellBeats = project.beats[cellKey] ?? [];
          const isDragOver = dragOverCell === cellKey;

          return (
            <td
              key={cellKey}
              onDragOver={(e) => {
                e.preventDefault();
                if (dragOverCell !== cellKey) setDragOverCell(cellKey);
              }}
              onDragLeave={() => {
                if (dragOverCell === cellKey) setDragOverCell(null);
              }}
              onDrop={(e) => handleDrop(e, row.id, col.id)}
              className={`group/cell min-w-52 w-52 border-r border-slate-200 p-2 align-top transition-colors ${
                isDragOver
                  ? 'bg-indigo-100/70 ring-2 ring-inset ring-indigo-400'
                  : isTP
                    ? 'bg-amber-50/40'
                    : row.section === 'structure'
                      ? 'bg-slate-50/60'
                      : 'bg-white'
              }`}
            >
              <div className="flex min-h-20 flex-col gap-1.5">
                {cellBeats.map((beat) => (
                  <div
                    key={beat.id}
                    draggable
                    onDragStart={(e) => handleDragStart(e, row.id, col.id, beat.id)}
                    onClick={() => setEditingBeat({ rowId: row.id, colId: col.id, beat })}
                    className="group/beat cursor-pointer rounded-lg border border-slate-200 bg-white p-2 shadow-xs transition hover:border-indigo-300 hover:shadow-sm"
                  >
                    <div className="mb-1 flex items-center justify-between gap-1">
                      <span
                        className={`inline-block rounded border px-1.5 py-0.2 text-[10px] font-semibold ${
                          ROLE_BADGE_STYLES[beat.role]
                        }`}
                      >
                        {BEAT_ROLE_LABELS[beat.role]}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          duplicateBeat(row.id, col.id, beat.id);
                        }}
                        title="ビートを複製"
                        aria-label="ビートを複製"
                        className="rounded p-0.5 text-slate-400 opacity-0 transition hover:bg-slate-100 hover:text-indigo-600 group-hover/beat:opacity-100"
                      >
                        <Copy className="h-3 w-3" />
                      </button>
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
                ))}

                <button
                  type="button"
                  onClick={() => handleAddAndEditBeat(row.id, col.id, isTP)}
                  className="mt-auto flex items-center justify-center gap-1 rounded-md border border-dashed border-slate-300 py-1 text-[11px] font-medium text-slate-400 opacity-0 transition hover:border-indigo-400 hover:bg-indigo-50/50 hover:text-indigo-600 group-hover/cell:opacity-100 focus:opacity-100"
                >
                  <Plus className="h-3.5 w-3.5" />
                  追加
                </button>
              </div>
            </td>
          );
        })}
      </tr>
    );
  };

  const editingRowLabel =
    project.rows.find((r) => r.id === editingBeat?.rowId)?.label ?? '';
  const editingColLabel =
    project.columns.find((c) => c.id === editingBeat?.colId)?.label ?? '';

  return (
    <div className="flex flex-1 flex-col overflow-hidden bg-slate-100">
      {/* Matrix Sub-Toolbar */}
      <div className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-1.5">
        <p className="text-[11px] text-slate-500">
          セルをクリックしてビートを追加・編集、ドラッグで移動できます
        </p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowDock((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold transition ${
              showDock
                ? 'border-amber-300 bg-amber-50 text-amber-900'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5 text-amber-500" />
            未配置ビート（{project.unplacedBeats.length}）
          </button>
          <button
            type="button"
            onClick={() => setShowGuide((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold transition ${
              showGuide
                ? 'border-indigo-300 bg-indigo-50 text-indigo-800'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <BookOpen className="h-3.5 w-3.5 text-indigo-600" />
            構成・シーンガイド
          </button>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden">
        <div className="relative flex-1 overflow-auto bg-slate-100">
          <table className="border-collapse text-sm">
        {/* Tier 1 & Tier 2 Sticky Column Headers */}
        <thead className="sticky top-0 z-20 shadow-xs">
          {/* Tier 1: Phase Group Headers */}
          <tr>
            <th className="sticky left-0 z-30 w-56 min-w-56 border-b border-r border-slate-300 bg-slate-200 px-3 py-2 text-left text-xs font-bold text-slate-700">
              縦軸（キャラ / 構造）＼ 横軸
            </th>
            {phaseGroups.map(({ phase, columns }) => (
              <th
                key={phase.id}
                colSpan={columns.length}
                className={`border-b border-r border-slate-300 px-3 py-2 text-center ${
                  phase.isTurningPoint
                    ? 'bg-amber-100 text-amber-950'
                    : 'bg-slate-200/90 text-slate-800'
                }`}
              >
                <div className="text-xs font-bold tracking-wide">
                  {phase.label}
                  <span className="ml-1.5 font-normal text-slate-600">（{phase.subtitle}）</span>
                </div>
              </th>
            ))}
          </tr>

          {/* Tier 2: Individual Columns (Splittable / Insertable) */}
          <tr>
            <th className="sticky left-0 z-30 w-56 min-w-56 border-b border-r border-slate-300 bg-slate-100 px-3 py-1.5 text-left text-[11px] font-medium text-slate-500">
              シーン／転換点列
              <span className="mt-0.5 block text-[10px] font-normal text-slate-400">
                その場面での行動・本音・変化
              </span>
            </th>
            {orderedColumns.map((col) => {
              const phaseCols = project.columns.filter((c) => c.phase === col.phase);
              const phaseDef = PHASES.find((p) => p.id === col.phase);
              const isTP = phaseDef?.isTurningPoint ?? false;

              return (
                <th
                  key={col.id}
                  className={`group/col min-w-52 w-52 border-b border-r border-slate-300 p-1.5 text-left font-normal ${
                    isTP ? 'bg-amber-50' : 'bg-slate-50'
                  }`}
                >
                  <input
                    type="text"
                    value={col.label}
                    onChange={(e) => updateColumn(col.id, { label: e.target.value })}
                    aria-label="列ラベル"
                    className="w-full rounded px-1.5 py-0.5 text-xs font-semibold text-slate-800 bg-transparent hover:bg-white/80 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-300"
                  />
                  <div className="mt-1 flex items-center justify-between gap-1 opacity-0 transition-opacity group-hover/col:opacity-100 focus-within:opacity-100">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => insertColumn(col.id, 'before')}
                        title="左に列を挿入（分割）"
                        className="inline-flex items-center gap-0.5 rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] text-slate-600 hover:bg-indigo-50 hover:text-indigo-700"
                      >
                        <Columns2 className="h-3 w-3" />
                        +左
                      </button>
                      <button
                        type="button"
                        onClick={() => insertColumn(col.id, 'after')}
                        title="右に列を挿入（分割）"
                        className="inline-flex items-center gap-0.5 rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] text-slate-600 hover:bg-indigo-50 hover:text-indigo-700"
                      >
                        +右
                      </button>
                    </div>
                    <div className="flex items-center gap-0.5">
                      <button
                        type="button"
                        onClick={() => moveColumn(col.id, 'left')}
                        title="左へ移動"
                        className="rounded border border-slate-200 bg-white p-0.5 text-slate-500 hover:bg-slate-100"
                      >
                        <ArrowLeft className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveColumn(col.id, 'right')}
                        title="右へ移動"
                        className="rounded border border-slate-200 bg-white p-0.5 text-slate-500 hover:bg-slate-100"
                      >
                        <ArrowRight className="h-3 w-3" />
                      </button>
                      {phaseCols.length > 1 && (
                        <button
                          type="button"
                          onClick={() => deleteColumn(col.id)}
                          title="列を削除"
                          className="rounded border border-slate-200 bg-white p-0.5 text-rose-500 hover:bg-rose-50"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  </div>
                </th>
              );
            })}
          </tr>
        </thead>

        <tbody>
          {/* Upper Section: Characters */}
          {visibleCharacterRows.length > 0 ? (
            visibleCharacterRows.map((row) => renderRow(row, visibleCharacterRows.length, false))
          ) : (
            <tr className="border-t border-slate-200 bg-white">
              <td className="sticky left-0 z-10 border-r border-slate-300 bg-white px-3 py-3 text-xs text-slate-500">
                表示中のキャラがありません。「2. キャラクター設計」で追加・表示ONにしてください。
              </td>
              <td colSpan={orderedColumns.length} className="bg-white" />
            </tr>
          )}

          {/* Lower Section: Structure (separated by dashed line) */}
          {structureRows.map((row, idx) => renderRow(row, structureRows.length, idx === 0))}

          {/* Add Structure Row Bar */}
          <tr className="border-t border-slate-200 bg-slate-50">
            <td className="sticky left-0 z-10 border-r border-slate-300 bg-slate-50 px-3 py-1.5">
              <button
                type="button"
                onClick={() => addRow('structure')}
                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-200/70"
              >
                <Plus className="h-3.5 w-3.5" />
                構造行を追加
              </button>
            </td>
            <td colSpan={orderedColumns.length} className="bg-slate-50/50" />
          </tr>

          {/* Causal Flow Footer (from sheat-outline-02.png) */}
          <tr className="border-t-2 border-slate-300 bg-slate-100">
            <th
              scope="row"
              className="sticky left-0 z-10 border-r border-slate-300 bg-slate-100 px-3 py-2 text-left text-xs font-bold text-slate-700"
            >
              因果フロー
              <span className="block text-[10px] font-normal text-slate-500">
                まとめ／ひらめき → 行動変容
              </span>
            </th>
            {orderedColumns.map((col) => {
              const phaseDef = PHASES.find((p) => p.id === col.phase);
              const isTP = phaseDef?.isTurningPoint ?? false;

              if (!isTP) {
                return (
                  <td
                    key={`flow-${col.id}`}
                    className="border-r border-slate-200 px-2 py-2 text-center text-[11px] text-slate-400"
                  >
                    ───▶
                  </td>
                );
              }

              return (
                <td
                  key={`flow-${col.id}`}
                  className="border-r border-slate-200 bg-amber-50/70 p-2 align-top"
                >
                  <div className="space-y-1.5">
                    <div>
                      <label className="block text-[10px] font-semibold text-amber-900">
                        まとめ／ひらめき
                      </label>
                      <input
                        type="text"
                        value={col.insightNote ?? ''}
                        onChange={(e) => updateColumn(col.id, { insightNote: e.target.value })}
                        placeholder="得た情報・気づき"
                        className="mt-0.5 w-full rounded border border-amber-200 bg-white px-1.5 py-1 text-[11px] focus:border-amber-400 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-amber-900">
                        行動変容（次のパートへ）
                      </label>
                      <input
                        type="text"
                        value={col.shiftNote ?? ''}
                        onChange={(e) => updateColumn(col.id, { shiftNote: e.target.value })}
                        placeholder="どう態度・行動が変わるか"
                        className="mt-0.5 w-full rounded border border-amber-200 bg-white px-1.5 py-1 text-[11px] focus:border-amber-400 focus:outline-none"
                      />
                    </div>
                  </div>
                </td>
              );
            })}
          </tr>
        </tbody>
      </table>
        </div>

        {showDock && <UnplacedBeatsDock onClose={() => setShowDock(false)} />}
        {showGuide && <MethodGuidePanel onClose={() => setShowGuide(false)} />}
      </div>

      {editingBeat && (
        <BeatModal
          beat={editingBeat.beat}
          rowLabel={editingRowLabel}
          colLabel={editingColLabel}
          onSave={(patch) =>
            updateBeat(editingBeat.rowId, editingBeat.colId, editingBeat.beat.id, patch)
          }
          onDuplicate={() =>
            duplicateBeat(editingBeat.rowId, editingBeat.colId, editingBeat.beat.id)
          }
          onDelete={() =>
            deleteBeat(editingBeat.rowId, editingBeat.colId, editingBeat.beat.id)
          }
          onClose={() => setEditingBeat(null)}
        />
      )}
    </div>
  );
};
