import { StoryProject } from '../types/story';

const LOCAL_STORAGE_KEY = 'story-editor:autosave:v1';

interface FileSystemFileHandleLike {
  name: string;
  getFile: () => Promise<File>;
  createWritable: () => Promise<{
    write: (data: string) => Promise<void>;
    close: () => Promise<void>;
  }>;
}

interface WindowWithFS extends Window {
  showOpenFilePicker?: (options?: {
    types?: Array<{ description?: string; accept: Record<string, string[]> }>;
    multiple?: boolean;
  }) => Promise<FileSystemFileHandleLike[]>;
  showSaveFilePicker?: (options?: {
    suggestedName?: string;
    types?: Array<{ description?: string; accept: Record<string, string[]> }>;
  }) => Promise<FileSystemFileHandleLike>;
}

let activeFileHandle: FileSystemFileHandleLike | null = null;

export function supportsFileSystemAccess(): boolean {
  const w = window as WindowWithFS;
  return typeof w.showOpenFilePicker === 'function' && typeof w.showSaveFilePicker === 'function';
}

export function getActiveFileName(): string | null {
  return activeFileHandle?.name ?? null;
}

export function hasActiveFileHandle(): boolean {
  return activeFileHandle !== null;
}

export function clearActiveFileHandle(): void {
  activeFileHandle = null;
}

export function parseStoryProject(raw: string): StoryProject {
  const data = JSON.parse(raw) as Partial<StoryProject>;
  if (
    !data ||
    typeof data !== 'object' ||
    !data.meta ||
    !Array.isArray(data.rows) ||
    !Array.isArray(data.columns) ||
    !data.beats ||
    typeof data.beats !== 'object'
  ) {
    throw new Error('無効なストーリープロジェクトファイルです。');
  }
  const rawConcept = data.coreElements?.concept as Partial<StoryProject['coreElements']['concept']> | undefined;
  const rawTheme = data.coreElements?.theme as Partial<StoryProject['coreElements']['theme']> | undefined;
  const rawSkeleton = data.coreElements?.skeleton as Partial<StoryProject['coreElements']['skeleton']> | undefined;

  const normalizedCharacters = (Array.isArray(data.characters) ? data.characters : []).map((c) => ({
    ...c,
    affiliation: c.affiliation ?? '',
    age: c.age ?? '',
    appearance: c.appearance ?? '',
    showInMatrix: c.showInMatrix ?? true,
    categories: {
      socialStance: c.categories?.socialStance ?? '',
      surface: c.categories?.surface ?? '',
      innerDemon: c.categories?.innerDemon ?? '',
      innerOuterGap: c.categories?.innerOuterGap ?? '',
      backstory: c.categories?.backstory ?? '',
      worldview: c.categories?.worldview ?? '',
      goalAndMotive: c.categories?.goalAndMotive ?? '',
      actions: c.categories?.actions ?? '',
      arc: c.categories?.arc ?? '',
    },
    questionAnswers: c.questionAnswers ?? {},
    notes: c.notes ?? '',
  }));

  const charIdSet = new Set(normalizedCharacters.map((c) => c.id));
  const normalizedRows = data.rows.map((row) => {
    if (row.section !== 'character') return row;
    if (row.characterId && charIdSet.has(row.characterId)) return row;

    const autoCharId = `char-legacy-${row.id}`;
    if (!charIdSet.has(autoCharId)) {
      charIdSet.add(autoCharId);
      normalizedCharacters.push({
        id: autoCharId,
        name: row.label || 'キャラ',
        role: '',
        affiliation: '',
        age: '',
        appearance: '',
        showInMatrix: true,
        categories: {
          socialStance: '',
          surface: '',
          innerDemon: '',
          innerOuterGap: '',
          backstory: '',
          worldview: '',
          goalAndMotive: '',
          actions: '',
          arc: '',
        },
        questionAnswers: {},
        notes: '',
      });
    }
    return { ...row, characterId: autoCharId };
  });

  const normalizeWhatIfList = (val: unknown): string[] => {
    if (Array.isArray(val)) {
      return val.filter((item): item is string => typeof item === 'string');
    }
    if (typeof val === 'string' && val.trim() !== '') {
      return [val];
    }
    return [];
  };

  const normalizeWhatIfChain = (val: unknown): StoryProject['coreElements']['concept']['whatIfChain'] => {
    if (!Array.isArray(val)) return [];
    return val.map((item, idx) => {
      if (typeof item === 'string') {
        return { id: `wif-legacy-${idx}`, text: item, depth: 0 };
      }
      if (item && typeof item === 'object') {
        const obj = item as Partial<{ id: string; text: string; depth: number }>;
        return {
          id: typeof obj.id === 'string' && obj.id ? obj.id : `wif-${idx}`,
          text: typeof obj.text === 'string' ? obj.text : '',
          depth: typeof obj.depth === 'number' ? Math.max(0, Math.min(4, obj.depth)) : 0,
        };
      }
      return { id: `wif-${idx}`, text: '', depth: 0 };
    });
  };

  return {
    version: data.version ?? '1.0',
    meta: {
      id: data.meta.id ?? 'proj-imported',
      title: data.meta.title ?? '無題のストーリー',
      updatedAt: data.meta.updatedAt ?? new Date().toISOString(),
    },
    coreElements: {
      concept: {
        whatIf: rawConcept?.whatIf ?? '',
        whatIfChain: normalizeWhatIfChain(rawConcept?.whatIfChain),
        genre: rawConcept?.genre ?? '',
        evaluations: {
          originality: rawConcept?.evaluations?.originality ?? false,
          freshTwist: rawConcept?.evaluations?.freshTwist ?? false,
          settingReady: rawConcept?.evaluations?.settingReady ?? false,
          compellingQuestion: rawConcept?.evaluations?.compellingQuestion ?? false,
          drivesPlot: rawConcept?.evaluations?.drivesPlot ?? false,
        },
        turningPointWhatIfs: {
          P1: normalizeWhatIfList(rawConcept?.turningPointWhatIfs?.P1),
          PP1: normalizeWhatIfList(rawConcept?.turningPointWhatIfs?.PP1),
          P2: normalizeWhatIfList(rawConcept?.turningPointWhatIfs?.P2),
          MP: normalizeWhatIfList(rawConcept?.turningPointWhatIfs?.MP),
          P3: normalizeWhatIfList(rawConcept?.turningPointWhatIfs?.P3),
          PP2: normalizeWhatIfList(rawConcept?.turningPointWhatIfs?.PP2),
          P4: normalizeWhatIfList(rawConcept?.turningPointWhatIfs?.P4),
        },
        notes: rawConcept?.notes ?? '',
      },
      theme: {
        statement: rawTheme?.statement ?? '',
        arcConnection: rawTheme?.arcConnection ?? '',
        notes: rawTheme?.notes ?? '',
      },
      skeleton: {
        problem: rawSkeleton?.problem ?? '',
        enemy: rawSkeleton?.enemy ?? '',
        goal: rawSkeleton?.goal ?? '',
      },
    },
    characters: normalizedCharacters,
    organizations: (Array.isArray(data.organizations) ? data.organizations : []).map((o) => ({
      id: o.id,
      name: o.name ?? '',
      category: o.category ?? '',
      notes: o.notes ?? '',
    })),
    rows: normalizedRows,
    columns: data.columns,
    beats: data.beats,
    unplacedBeats: Array.isArray(data.unplacedBeats) ? data.unplacedBeats : [],
    checklistChecks:
      data.checklistChecks && typeof data.checklistChecks === 'object' ? data.checklistChecks : {},
    timeline: {
      eraLabel: data.timeline?.eraLabel ?? '西暦',
      baseYear: typeof data.timeline?.baseYear === 'number' ? data.timeline.baseYear : 2026,
      tracks:
        Array.isArray(data.timeline?.tracks) && data.timeline.tracks.length > 0
          ? data.timeline.tracks
          : [
              { id: 'tl-track-1', label: '全体の出来事' },
              { id: 'tl-track-2', label: '主人公' },
            ],
      events: Array.isArray(data.timeline?.events) ? data.timeline.events : [],
    },
  };
}

export function serializeStoryProject(project: StoryProject): string {
  return JSON.stringify(project, null, 2);
}

export async function openProjectWithFilePicker(): Promise<{
  project: StoryProject;
  fileName: string;
} | null> {
  const w = window as WindowWithFS;
  if (!w.showOpenFilePicker) return null;

  const [handle] = await w.showOpenFilePicker({
    types: [
      {
        description: 'Story Editor Project (.story.json, .json)',
        accept: { 'application/json': ['.story.json', '.json'] },
      },
    ],
    multiple: false,
  });

  if (!handle) return null;
  const file = await handle.getFile();
  const text = await file.text();
  const project = parseStoryProject(text);
  activeFileHandle = handle;
  return { project, fileName: handle.name };
}

export async function reloadProjectFromActiveHandle(): Promise<{
  project: StoryProject;
  fileName: string;
} | null> {
  if (!activeFileHandle) return null;
  const file = await activeFileHandle.getFile();
  const text = await file.text();
  const project = parseStoryProject(text);
  return { project, fileName: activeFileHandle.name };
}

export async function saveProjectToActiveHandle(project: StoryProject): Promise<string | null> {
  if (!activeFileHandle) return null;
  const writable = await activeFileHandle.createWritable();
  await writable.write(serializeStoryProject(project));
  await writable.close();
  return activeFileHandle.name;
}

export async function saveProjectAsWithFilePicker(
  project: StoryProject,
): Promise<string | null> {
  const w = window as WindowWithFS;
  if (!w.showSaveFilePicker) return null;

  const safeTitle = (project.meta.title || 'story').replace(/[\\/:*?"<>|]/g, '_');
  const handle = await w.showSaveFilePicker({
    suggestedName: `${safeTitle}.story.json`,
    types: [
      {
        description: 'Story Editor Project (.story.json)',
        accept: { 'application/json': ['.story.json', '.json'] },
      },
    ],
  });

  const writable = await handle.createWritable();
  await writable.write(serializeStoryProject(project));
  await writable.close();
  activeFileHandle = handle;
  return handle.name;
}

export function downloadProjectAsJson(project: StoryProject): void {
  const safeTitle = (project.meta.title || 'story').replace(/[\\/:*?"<>|]/g, '_');
  const blob = new Blob([serializeStoryProject(project)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${safeTitle}.story.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export function saveAutosave(project: StoryProject): void {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, serializeStoryProject(project));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadAutosave(): StoryProject | null {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return null;
    return parseStoryProject(raw);
  } catch {
    return null;
  }
}
