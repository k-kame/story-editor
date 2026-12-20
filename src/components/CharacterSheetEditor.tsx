import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronRight,
  HelpCircle,
  Plus,
  Trash2,
  User,
} from 'lucide-react';
import { useStoryStore } from '../store/useStoryStore';
import { CHARACTER_QUESTIONS, CharacterCategories } from '../types/story';

interface CharacterSheetEditorProps {
  selectedCharacterId: string | null;
  onSelectCharacter: (id: string | null) => void;
}

const CATEGORY_GROUPS: Array<{
  dimension: string;
  description: string;
  fields: Array<{ key: keyof CharacterCategories; label: string; placeholder: string; rows?: number }>;
}> = [
  {
    dimension: '第1の次元：現在の状態（外面）',
    description: '周囲が最初に見て認識する現在の振る舞いと特徴',
    fields: [
      {
        key: 'socialStance',
        label: '1a. 社会との関わり方',
        placeholder:
          '社会的役割、対人スタンス（引っ込み思案か熱心か、リラックスしているか、積極性、内向的／外向的、友人関係：多い少ない・似た者同士・賢さの差）',
        rows: 2,
      },
      {
        key: 'surface',
        label: '1b. 特徴・嗜好',
        placeholder:
          '尊敬する人物、言葉遣い、教養、趣味特技、癖・口癖、好き嫌い、得意苦手、スキル、雰囲気など',
        rows: 2,
      },
    ],
  },
  {
    dimension: '第2の次元：裏の理由と葛藤',
    description: '内面の悪魔 → 内面と外面のギャップ → その原因となるバックストーリー',
    fields: [
      {
        key: 'innerDemon',
        label: '2. 内面の悪魔との葛藤',
        placeholder:
          '固定観念およびそれに起因するもの（憤り、復讐心、自己評価と周囲評価のギャップ、世界観、倫理観、信念体系、心の傷、子供の頃の夢、秘密の有無〈誰も知らない活動や暮らし、過去の悪事〉）と決断や行動への影響',
        rows: 3,
      },
      {
        key: 'innerOuterGap',
        label: '3. 内面と外面のギャップ・葛藤',
        placeholder:
          '恐れ・欠点・思い込み・矛盾・意外な面、癖・習慣・特徴や選択。なぜその特徴が表に見えているか。何を表現しているか、あるいは隠しているか',
        rows: 3,
      },
      {
        key: 'backstory',
        label: '4. バックストーリー',
        placeholder:
          '内面の悪魔が生じる原因、内面と外面のギャップの原因（例：人生で学んでいないこと、体験はしたものの拒否した、あるいは学ばなかったこと）',
        rows: 3,
      },
    ],
  },
  {
    dimension: '価値観と動機',
    description: '人物の判断基準と行動の原動力',
    fields: [
      {
        key: 'worldview',
        label: '5. 世界観・倫理観',
        placeholder: '何を正しい／許せないと考えるか',
        rows: 2,
      },
      {
        key: 'goalAndMotive',
        label: '6. ゴールと動機',
        placeholder: 'どんな代償を払ってでも得ようとするもの・その理由',
        rows: 2,
      },
    ],
  },
  {
    dimension: '第3の次元：決断とアーク（変化）',
    description: 'ピンチや転換点で現れる本質と未来への成長',
    fields: [
      {
        key: 'actions',
        label: '7. 決断・行動・態度（ピンチ時に見せる顔）',
        placeholder: '状況が大きく揺らいだ時に前面に出る選択や行動',
        rows: 2,
      },
      {
        key: 'arc',
        label: '8. 人物のアーク（学びと変化）',
        placeholder: '物語を通じて何を学び、内面の悪魔をどう克服するか',
        rows: 2,
      },
    ],
  },
];

export const CharacterSheetEditor: React.FC<CharacterSheetEditorProps> = ({
  selectedCharacterId,
  onSelectCharacter,
}) => {
  const {
    project,
    addCharacter,
    updateCharacter,
    moveCharacter,
    toggleCharacterInMatrix,
    updateCharacterCategory,
    setCharacterQuestionAnswer,
    deleteCharacter,
  } = useStoryStore();

  const [isQuestionsOpen, setIsQuestionsOpen] = useState(false);

  useEffect(() => {
    if (
      project.characters.length > 0 &&
      (!selectedCharacterId || !project.characters.some((c) => c.id === selectedCharacterId))
    ) {
      onSelectCharacter(project.characters[0].id);
    }
  }, [project.characters, selectedCharacterId, onSelectCharacter]);

  const selected = project.characters.find((c) => c.id === selectedCharacterId) ?? null;

  const handleAddCharacter = () => {
    const created = addCharacter(undefined, true);
    onSelectCharacter(created.id);
  };

  const answeredQuestionCount = selected
    ? CHARACTER_QUESTIONS.filter((q) => Boolean(selected.questionAnswers[q.id]?.trim())).length
    : 0;

  return (
    <div className="flex flex-1 overflow-hidden bg-slate-100">
      {/* Left Sidebar: Character List */}
      <aside className="flex w-64 shrink-0 flex-col border-r border-slate-200 bg-white">
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-600">
            登場人物一覧（{project.characters.length}）
          </h2>
          <button
            type="button"
            onClick={handleAddCharacter}
            className="inline-flex items-center gap-1 rounded-md bg-indigo-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            <Plus className="h-3.5 w-3.5" />
            追加
          </button>
        </div>

        <div className="border-b border-slate-100 bg-slate-50 px-4 py-1.5 text-[11px] text-slate-500">
          ☑ チェックONでアウトラインに表示
        </div>

        <div className="flex-1 space-y-1 overflow-y-auto p-2">
          {project.characters.length === 0 ? (
            <p className="p-3 text-xs text-slate-500">
              「追加」からキャラクターを作成してください。
            </p>
          ) : (
            project.characters.map((char, idx) => {
              const isSelected = char.id === selected?.id;
              return (
                <div
                  key={char.id}
                  className={`group flex items-center gap-1.5 rounded-lg px-2 py-2 transition ${
                    isSelected
                      ? 'bg-indigo-50 text-indigo-900 ring-1 ring-indigo-200'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={char.showInMatrix}
                    onChange={() => toggleCharacterInMatrix(char.id)}
                    title="アウトラインマトリクスに表示"
                    aria-label={`${char.name} をアウトラインマトリクスに表示`}
                    className="h-4 w-4 shrink-0 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  <button
                    type="button"
                    onClick={() => onSelectCharacter(char.id)}
                    className="min-w-0 flex-1 text-left"
                  >
                    <p
                      className={`truncate text-sm font-semibold ${
                        char.showInMatrix ? '' : 'text-slate-400'
                      }`}
                    >
                      {char.name || '（無題のキャラ）'}
                    </p>
                    {char.role && (
                      <p className="truncate text-[11px] text-slate-500">{char.role}</p>
                    )}
                  </button>
                  <div className="flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveCharacter(char.id, 'up')}
                      title="上へ移動"
                      aria-label={`${char.name} を上へ移動`}
                      className="rounded p-0.5 text-slate-400 hover:bg-white hover:text-slate-700 disabled:opacity-30"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === project.characters.length - 1}
                      onClick={() => moveCharacter(char.id, 'down')}
                      title="下へ移動"
                      aria-label={`${char.name} を下へ移動`}
                      className="rounded p-0.5 text-slate-400 hover:bg-white hover:text-slate-700 disabled:opacity-30"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </aside>

      {/* Main Content: Selected Character Sheet */}
      <main className="flex-1 overflow-y-auto p-4 sm:p-6">
        {!selected ? (
          <div className="mx-auto max-w-2xl rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center">
            <User className="mx-auto mb-2 h-8 w-8 text-slate-400" />
            <p className="text-sm font-medium text-slate-600">
              左のリストからキャラクターを選択するか、新しく追加してください。
            </p>
          </div>
        ) : (
          <div className="mx-auto max-w-4xl space-y-6">
            {/* Flow Hint */}
            <div className="rounded-lg border border-indigo-100 bg-indigo-50/70 px-4 py-2 text-xs text-indigo-900">
              設計の流れ：<span className="font-semibold">現在（外面・第1の次元）</span> →{' '}
              <span className="font-semibold">内面とギャップ・原因（第2の次元）</span> →{' '}
              <span className="font-semibold">価値観と動機</span> →{' '}
              <span className="font-semibold">変化・アーク（第3の次元）</span>
            </div>

            {/* Character Header Card (First Column: Basic Profile) */}
            <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="grid flex-1 grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      キャラクター名
                    </label>
                    <input
                      type="text"
                      value={selected.name}
                      onChange={(e) => updateCharacter(selected.id, { name: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-bold text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      役割（主人公 / 敵対者など）
                    </label>
                    <input
                      type="text"
                      value={selected.role}
                      onChange={(e) => updateCharacter(selected.id, { role: e.target.value })}
                      placeholder="例：主人公"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      所属
                    </label>
                    <input
                      type="text"
                      value={selected.affiliation ?? ''}
                      onChange={(e) =>
                        updateCharacter(selected.id, { affiliation: e.target.value })
                      }
                      placeholder="例：おこめファーム出向"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      年齢
                    </label>
                    <input
                      type="text"
                      value={selected.age ?? ''}
                      onChange={(e) => updateCharacter(selected.id, { age: e.target.value })}
                      placeholder="例：24歳"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-5">
                  <button
                    type="button"
                    onClick={() => {
                      if (
                        window.confirm(
                          `「${selected.name}」を削除しますか？（マトリクス上のビートも削除されます）`,
                        )
                      ) {
                        deleteCharacter(selected.id);
                      }
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    削除
                  </button>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">容姿</label>
                <textarea
                  rows={2}
                  value={selected.appearance ?? ''}
                  onChange={(e) => updateCharacter(selected.id, { appearance: e.target.value })}
                  placeholder="外見的特徴・服装・印象など"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                />
              </div>
            </section>

            {/* 3 Dimensions & Values/Motive */}
            <div className="space-y-4">
              {CATEGORY_GROUPS.map((group) => (
                <section
                  key={group.dimension}
                  className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
                >
                  <div className="mb-3 border-b border-slate-100 pb-2">
                    <h3 className="text-sm font-bold text-slate-800">{group.dimension}</h3>
                    <p className="text-xs text-slate-500">{group.description}</p>
                  </div>
                  <div className="space-y-3">
                    {group.fields.map((field) => (
                      <div key={field.key}>
                        <label className="mb-1 block text-xs font-semibold text-slate-700">
                          {field.label}
                        </label>
                        <textarea
                          rows={field.rows ?? 2}
                          value={selected.categories[field.key] ?? ''}
                          onChange={(e) =>
                            updateCharacterCategory(selected.id, field.key, e.target.value)
                          }
                          placeholder={field.placeholder}
                          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                        />
                      </div>
                    ))}
                  </div>
                </section>
              ))}
            </div>

            {/* Character Questions Checklist (Collapsed by default) */}
            <section className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
              <button
                type="button"
                onClick={() => setIsQuestionsOpen((v) => !v)}
                className="flex w-full items-center justify-between px-5 py-3.5 text-left hover:bg-slate-50"
              >
                <div className="flex items-center gap-2">
                  {isQuestionsOpen ? (
                    <ChevronDown className="h-4 w-4 text-slate-500" />
                  ) : (
                    <ChevronRight className="h-4 w-4 text-slate-500" />
                  )}
                  <HelpCircle className="h-4 w-4 text-indigo-600" />
                  <span className="text-sm font-bold text-slate-800">
                    人物についての質問リスト（補助・詳細深掘り）
                  </span>
                </div>
                <span className="text-xs font-medium text-slate-500">
                  回答済み {answeredQuestionCount} / {CHARACTER_QUESTIONS.length}
                </span>
              </button>

              {isQuestionsOpen && (
                <div className="space-y-3 border-t border-slate-100 p-5">
                  {CHARACTER_QUESTIONS.map((q) => (
                    <div key={q.id}>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        {q.prompt}
                      </label>
                      <textarea
                        rows={2}
                        value={selected.questionAnswers[q.id] ?? ''}
                        onChange={(e) =>
                          setCharacterQuestionAnswer(selected.id, q.id, e.target.value)
                        }
                        placeholder="メモ・回答..."
                        className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                      />
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Freeform Character Notes */}
            <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="mb-3 border-b border-slate-100 pb-2">
                <h3 className="text-sm font-bold text-slate-800">自由メモ</h3>
                <p className="text-xs text-slate-500">
                  設定・口調・外見・思いついたアイデアなど、どの項目にも当てはまらないメモを残せます
                </p>
              </div>
              <textarea
                rows={4}
                value={selected.notes ?? ''}
                onChange={(e) => updateCharacter(selected.id, { notes: e.target.value })}
                placeholder="自由メモ..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
              />
            </section>
          </div>
        )}
      </main>
    </div>
  );
};
