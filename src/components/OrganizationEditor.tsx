import React, { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Building2, Plus, Trash2 } from 'lucide-react';
import { useStoryStore } from '../store/useStoryStore';
import { MarkdownField } from './MarkdownField';

export const OrganizationEditor: React.FC = () => {
  const {
    project,
    addOrganization,
    updateOrganization,
    moveOrganization,
    deleteOrganization,
  } = useStoryStore();

  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    if (
      project.organizations.length > 0 &&
      (!selectedId || !project.organizations.some((o) => o.id === selectedId))
    ) {
      setSelectedId(project.organizations[0].id);
    }
  }, [project.organizations, selectedId]);

  const selected = project.organizations.find((o) => o.id === selectedId) ?? null;

  const handleAdd = () => {
    const created = addOrganization();
    setSelectedId(created.id);
  };

  return (
    <div className="flex flex-1 overflow-hidden bg-slate-100">
      {/* Left Sidebar: Organization & Lore List */}
      <aside className="flex w-64 shrink-0 flex-col border-r border-slate-200 bg-white">
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-600">
            組織・うんちく一覧（{project.organizations.length}）
          </h2>
          <button
            type="button"
            onClick={handleAdd}
            className="inline-flex items-center gap-1 rounded-md bg-indigo-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            <Plus className="h-3.5 w-3.5" />
            追加
          </button>
        </div>

        <div className="flex-1 space-y-1 overflow-y-auto p-2">
          {project.organizations.length === 0 ? (
            <p className="p-3 text-xs text-slate-500">
              「追加」から組織や設定メモを作成してください。
            </p>
          ) : (
            project.organizations.map((org, idx) => {
              const isSelected = org.id === selected?.id;
              return (
                <div
                  key={org.id}
                  className={`group flex items-center gap-1.5 rounded-lg px-2.5 py-2 transition ${
                    isSelected
                      ? 'bg-indigo-50 text-indigo-900 ring-1 ring-indigo-200'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setSelectedId(org.id)}
                    className="min-w-0 flex-1 text-left"
                  >
                    <p className="truncate text-sm font-semibold">
                      {org.name || '（無題の項目）'}
                    </p>
                    {org.category && (
                      <p className="truncate text-[11px] text-slate-500">{org.category}</p>
                    )}
                  </button>
                  <div className="flex shrink-0 items-center gap-0.5 opacity-40 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveOrganization(org.id, 'up')}
                      title="上へ移動"
                      aria-label={`${org.name} を上へ移動`}
                      className="rounded p-0.5 text-slate-400 hover:bg-white hover:text-slate-700 disabled:opacity-30"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === project.organizations.length - 1}
                      onClick={() => moveOrganization(org.id, 'down')}
                      title="下へ移動"
                      aria-label={`${org.name} を下へ移動`}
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

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto p-4 sm:p-6">
        {!selected ? (
          <div className="mx-auto max-w-2xl rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center">
            <Building2 className="mx-auto mb-2 h-8 w-8 text-slate-400" />
            <p className="text-sm font-medium text-slate-600">
              左の「追加」から、組織・学校・用語・うんちくなどの項目を作成できます。
            </p>
          </div>
        ) : (
          <div className="mx-auto max-w-4xl space-y-6">
            <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="grid flex-1 grid-cols-1 gap-4 sm:grid-cols-3">
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      組織・項目名
                    </label>
                    <input
                      type="text"
                      value={selected.name}
                      onChange={(e) => updateOrganization(selected.id, { name: e.target.value })}
                      placeholder="例：県立農業高等専門学校"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-bold text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      分類・種別（任意）
                    </label>
                    <input
                      type="text"
                      value={selected.category}
                      onChange={(e) =>
                        updateOrganization(selected.id, { category: e.target.value })
                      }
                      placeholder="例：学校 / 企業 / うんちく"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                    />
                  </div>
                </div>

                <div className="pt-5">
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm(`「${selected.name}」を削除しますか？`)) {
                        deleteOrganization(selected.id);
                      }
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    削除
                  </button>
                </div>
              </div>
            </section>

            <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="mb-3 border-b border-slate-100 pb-2">
                <h3 className="text-sm font-bold text-slate-800">自由記述・うんちくメモ</h3>
                <p className="text-xs text-slate-500">
                  設立背景、制度、所在地、内部事情、専門知識・うんちくなどを Markdown で自由に記述できます
                </p>
              </div>
              <MarkdownField
                rows={14}
                minHeightClass="min-h-80"
                value={selected.notes}
                onChange={(val) => updateOrganization(selected.id, { notes: val })}
                placeholder="組織の詳細やうんちくを記述...（ダブルクリックで編集）"
              />
            </section>
          </div>
        )}
      </main>
    </div>
  );
};
