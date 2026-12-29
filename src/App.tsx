import React, { useEffect, useRef, useState } from 'react';
import {
  Building2,
  CalendarClock,
  Download,
  FilePlus2,
  FolderOpen,
  LayoutGrid,
  Lightbulb,
  Redo2,
  RefreshCw,
  Save,
  Undo2,
  Users,
} from 'lucide-react';
import { CharacterSheetEditor } from './components/CharacterSheetEditor';
import { CoreElementsEditor } from './components/CoreElementsEditor';
import { MatrixEditor } from './components/MatrixEditor';
import { OrganizationEditor } from './components/OrganizationEditor';
import { TimelineEditor } from './components/TimelineEditor';
import { useStoryStore } from './store/useStoryStore';
import {
  clearActiveFileHandle,
  downloadProjectAsJson,
  getActiveFileName,
  hasActiveFileHandle,
  openProjectWithFilePicker,
  parseStoryProject,
  reloadProjectFromActiveHandle,
  saveAutosave,
  saveProjectAsWithFilePicker,
  saveProjectToActiveHandle,
  supportsFileSystemAccess,
} from './utils/storage';

const ACTIVE_TAB_KEY = 'story-editor:activeTab:v1';

export function App() {
  const { project, dirty, past, future, undo, redo, setTitle, setProject, resetProject, markSaved } =
    useStoryStore();
  const [activeTab, setActiveTab] = useState<
    'core' | 'characters' | 'organizations' | 'matrix' | 'timeline'
  >(() => {
    try {
      const saved = localStorage.getItem(ACTIVE_TAB_KEY);
      if (
        saved === 'core' ||
        saved === 'characters' ||
        saved === 'organizations' ||
        saved === 'matrix' ||
        saved === 'timeline'
      ) {
        return saved;
      }
    } catch {
      // Ignore storage errors
    }
    return 'matrix';
  });
  const [selectedCharacterId, setSelectedCharacterId] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(() => getActiveFileName());
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Autosave to localStorage on project changes
  useEffect(() => {
    saveAutosave(project);
  }, [project]);

  useEffect(() => {
    try {
      localStorage.setItem(ACTIVE_TAB_KEY, activeTab);
    } catch {
      // Ignore storage errors
    }
  }, [activeTab]);

  const showToast = (msg: string) => {
    setStatusMessage(msg);
    window.setTimeout(() => {
      setStatusMessage((prev) => (prev === msg ? null : prev));
    }, 3000);
  };

  const handleNew = () => {
    if (dirty && !window.confirm('未保存の変更があります。新規プロジェクトを作成しますか？')) {
      return;
    }
    clearActiveFileHandle();
    setFileName(null);
    resetProject();
    showToast('新規プロジェクトを作成しました');
  };

  const handleOpen = async () => {
    if (supportsFileSystemAccess()) {
      try {
        const res = await openProjectWithFilePicker();
        if (res) {
          setProject(res.project, false);
          setFileName(res.fileName);
          showToast(`${res.fileName} を開きました`);
        }
        return;
      } catch (err) {
        if ((err as Error).name === 'AbortError') return;
        // Fall through to standard file input
      }
    }
    fileInputRef.current?.click();
  };

  const handleFileInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const loaded = parseStoryProject(text);
      clearActiveFileHandle();
      setProject(loaded, false);
      setFileName(file.name);
      showToast(`${file.name} を読み込みました`);
    } catch (err) {
      window.alert(err instanceof Error ? err.message : 'ファイルの読み込みに失敗しました');
    } finally {
      e.target.value = '';
    }
  };

  const handleReload = async () => {
    if (!hasActiveFileHandle()) return;
    if (
      dirty &&
      !window.confirm('未保存の変更があります。ディスク上の最新ファイルで上書きして再読み込みしますか？')
    ) {
      return;
    }
    try {
      const res = await reloadProjectFromActiveHandle();
      if (res) {
        setProject(res.project, false);
        setFileName(res.fileName);
        showToast(`${res.fileName} を再読み込みしました`);
      }
    } catch (err) {
      window.alert(err instanceof Error ? err.message : 'ファイルの再読み込みに失敗しました');
    }
  };

  const handleSave = async () => {
    if (supportsFileSystemAccess()) {
      try {
        const savedName =
          (await saveProjectToActiveHandle(project)) ??
          (await saveProjectAsWithFilePicker(project));
        if (savedName) {
          setFileName(savedName);
          markSaved();
          showToast(`${savedName} に保存しました`);
        }
        return;
      } catch (err) {
        if ((err as Error).name === 'AbortError') return;
      }
    }
    downloadProjectAsJson(project);
    markSaved();
    showToast('JSON ファイルをダウンロードしました');
  };

  const handleExport = () => {
    downloadProjectAsJson(project);
    showToast('JSON ファイルをエクスポートしました');
  };

  // Ctrl+S / Cmd+S and Ctrl+Z / Ctrl+Y shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      if (!mod) return;

      const key = e.key.toLowerCase();
      if (key === 's') {
        e.preventDefault();
        void handleSave();
        return;
      }

      // Let native text undo/redo work inside text inputs/textareas
      const activeTag = document.activeElement?.tagName;
      if (activeTag === 'INPUT' || activeTag === 'TEXTAREA') return;

      if (key === 'z' && !e.shiftKey) {
        if (past.length > 0) {
          e.preventDefault();
          undo();
          showToast('元に戻しました');
        }
      } else if (key === 'y' || (key === 'z' && e.shiftKey)) {
        if (future.length > 0) {
          e.preventDefault();
          redo();
          showToast('やり直しました');
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-slate-100">
      {/* Top Toolbar */}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-300 bg-white px-4 py-2.5 shadow-2xs">
        <div className="flex items-center gap-3">
          <span className="rounded-md bg-indigo-600 px-2.5 py-1 text-xs font-bold tracking-wide text-white">
            Story Editor
          </span>
          <input
            type="text"
            value={project.meta.title}
            onChange={(e) => setTitle(e.target.value)}
            aria-label="作品タイトル"
            className="w-56 rounded-md border border-transparent px-2 py-1 text-sm font-bold text-slate-800 hover:border-slate-300 focus:border-indigo-400 focus:bg-slate-50 focus:outline-none sm:w-72"
          />
          <span className="hidden text-xs text-slate-500 md:inline">
            {fileName ? `${fileName} ` : ''}
            {dirty ? (
              <span className="font-semibold text-amber-600">● 未保存</span>
            ) : (
              <span className="text-emerald-600">✓ 保存済み</span>
            )}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <div className="flex items-center rounded-lg border border-slate-300 bg-white">
            <button
              type="button"
              disabled={past.length === 0}
              onClick={() => {
                undo();
                showToast('元に戻しました');
              }}
              title="元に戻す (Ctrl+Z)"
              aria-label="元に戻す"
              className="inline-flex items-center gap-1 rounded-l-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-35"
            >
              <Undo2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">戻す</span>
            </button>
            <button
              type="button"
              disabled={future.length === 0}
              onClick={() => {
                redo();
                showToast('やり直しました');
              }}
              title="やり直す (Ctrl+Y)"
              aria-label="やり直す"
              className="inline-flex items-center gap-1 rounded-r-lg border-l border-slate-300 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-35"
            >
              <Redo2 className="h-3.5 w-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={handleNew}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <FilePlus2 className="h-3.5 w-3.5" />
            新規
          </button>

          <button
            type="button"
            onClick={() => void handleOpen()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <FolderOpen className="h-3.5 w-3.5" />
            開く
          </button>

          <button
            type="button"
            disabled={!fileName || !hasActiveFileHandle()}
            onClick={() => void handleReload()}
            title={
              fileName && hasActiveFileHandle()
                ? `${fileName} を再読み込み`
                : '「開く」または「保存」でファイルを開くと有効になります'
            }
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            再読込
          </button>

          <button
            type="button"
            onClick={() => void handleSave()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            <Save className="h-3.5 w-3.5" />
            保存
          </button>

          <button
            type="button"
            onClick={handleExport}
            title="JSONファイルをダウンロード"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5" />
            JSON出力
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".json,.story.json,application/json"
            onChange={(e) => void handleFileInputChange(e)}
            className="hidden"
          />
        </div>
      </header>

      {/* Tab Navigation */}
      <nav className="flex items-center gap-1 border-b border-slate-300 bg-slate-50 px-4 pt-1.5">
        <button
          type="button"
          onClick={() => setActiveTab('core')}
          className={`inline-flex items-center gap-1.5 rounded-t-lg border border-b-0 px-3.5 py-2 text-xs font-semibold transition ${
            activeTab === 'core'
              ? 'border-slate-300 bg-white text-indigo-700'
              : 'border-transparent text-slate-600 hover:bg-slate-200/60 hover:text-slate-900'
          }`}
        >
          <Lightbulb className="h-3.5 w-3.5" />
          1. コンセプト・テーマ・骨格
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('characters')}
          className={`inline-flex items-center gap-1.5 rounded-t-lg border border-b-0 px-3.5 py-2 text-xs font-semibold transition ${
            activeTab === 'characters'
              ? 'border-slate-300 bg-white text-indigo-700'
              : 'border-transparent text-slate-600 hover:bg-slate-200/60 hover:text-slate-900'
          }`}
        >
          <Users className="h-3.5 w-3.5" />
          2. キャラクター設計（{project.characters.length}）
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('organizations')}
          className={`inline-flex items-center gap-1.5 rounded-t-lg border border-b-0 px-3.5 py-2 text-xs font-semibold transition ${
            activeTab === 'organizations'
              ? 'border-slate-300 bg-white text-indigo-700'
              : 'border-transparent text-slate-600 hover:bg-slate-200/60 hover:text-slate-900'
          }`}
        >
          <Building2 className="h-3.5 w-3.5" />
          3. 組織・うんちく（{project.organizations.length}）
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('matrix')}
          className={`inline-flex items-center gap-1.5 rounded-t-lg border border-b-0 px-3.5 py-2 text-xs font-semibold transition ${
            activeTab === 'matrix'
              ? 'border-slate-300 bg-white text-indigo-700'
              : 'border-transparent text-slate-600 hover:bg-slate-200/60 hover:text-slate-900'
          }`}
        >
          <LayoutGrid className="h-3.5 w-3.5" />
          4. アウトライン・マトリクス
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('timeline')}
          className={`inline-flex items-center gap-1.5 rounded-t-lg border border-b-0 px-3.5 py-2 text-xs font-semibold transition ${
            activeTab === 'timeline'
              ? 'border-slate-300 bg-white text-indigo-700'
              : 'border-transparent text-slate-600 hover:bg-slate-200/60 hover:text-slate-900'
          }`}
        >
          <CalendarClock className="h-3.5 w-3.5" />
          5. 年表
        </button>
      </nav>

      {/* Main Content Area */}
      {activeTab === 'core' && <CoreElementsEditor />}
      {activeTab === 'characters' && (
        <CharacterSheetEditor
          selectedCharacterId={selectedCharacterId}
          onSelectCharacter={setSelectedCharacterId}
        />
      )}
      {activeTab === 'organizations' && <OrganizationEditor />}
      {activeTab === 'matrix' && (
        <MatrixEditor
          onOpenCharacter={(charId) => {
            setSelectedCharacterId(charId);
            setActiveTab('characters');
          }}
        />
      )}
      {activeTab === 'timeline' && <TimelineEditor />}

      {statusMessage && (
        <div
          role="status"
          className="pointer-events-none fixed bottom-4 right-4 z-50 rounded-lg bg-slate-800 px-3.5 py-2 text-xs font-medium text-white shadow-lg"
        >
          {statusMessage}
        </div>
      )}
    </div>
  );
}

export default App;
