import { create } from 'zustand';
import {
  BeatCard,
  CharacterCategories,
  CharacterProfile,
  ConceptData,
  MatrixColumn,
  MatrixRow,
  OrganizationEntry,
  PHASES,
  RowSection,
  StoryProject,
  StorySkeleton,
  ThemeData,
  TimelineData,
  TimelineEvent,
  TimelineTrack,
  makeCellKey,
} from '../types/story';
import { loadAutosave } from '../utils/storage';

function createId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}

function createEmptyCharacter(id: string, name: string, role = ''): CharacterProfile {
  return {
    id,
    name,
    role,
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
  };
}

export function createDefaultProject(): StoryProject {
  const now = new Date().toISOString();

  const characters: CharacterProfile[] = [
    createEmptyCharacter('char-1', 'キャラ1（主人公）', '主人公'),
    createEmptyCharacter('char-2', 'キャラ2', ''),
    createEmptyCharacter('char-3', 'キャラ3', ''),
  ];

  const rows: MatrixRow[] = [
    { id: 'row-char-1', section: 'character', characterId: 'char-1', label: 'キャラ1（主人公）' },
    { id: 'row-char-2', section: 'character', characterId: 'char-2', label: 'キャラ2' },
    { id: 'row-char-3', section: 'character', characterId: 'char-3', label: 'キャラ3' },
    { id: 'row-struct-1', section: 'structure', label: '障害' },
    { id: 'row-struct-4', section: 'structure', label: '新規要素' },
    { id: 'row-struct-2', section: 'structure', label: '(サブ)コンセプト' },
    { id: 'row-struct-3', section: 'structure', label: 'テーマ' },
  ];

  const columns: MatrixColumn[] = PHASES.map((phase) => ({
    id: `col-${phase.id.toLowerCase()}-1`,
    phase: phase.id,
    label: phase.isTurningPoint ? phase.infoLabel ?? phase.label : `${phase.label}（${phase.subtitle}）`,
    ...(phase.isTurningPoint ? { insightNote: '', shiftNote: '' } : {}),
  }));

  return {
    version: '1.0',
    meta: {
      id: createId('proj'),
      title: '新規ストーリー',
      updatedAt: now,
    },
    coreElements: {
      concept: {
        whatIf: '',
        whatIfChain: [],
        genre: '',
        evaluations: {
          originality: false,
          freshTwist: false,
          settingReady: false,
          compellingQuestion: false,
          drivesPlot: false,
        },
        turningPointWhatIfs: {
          P1: [],
          PP1: [],
          P2: [],
          MP: [],
          P3: [],
          PP2: [],
          P4: [],
        },
        notes: '',
      },
      theme: {
        statement: '',
        arcConnection: '',
        notes: '',
      },
      skeleton: {
        problem: '',
        enemy: '',
        goal: '',
      },
    },
    characters,
    organizations: [],
    rows,
    columns,
    beats: {},
    unplacedBeats: [],
    checklistChecks: {},
    timeline: {
      eraLabel: '西暦',
      baseYear: 2026,
      tracks: [
        { id: 'tl-track-1', label: '全体の出来事' },
        { id: 'tl-track-2', label: '主人公' },
      ],
      events: [],
    },
  };
}

interface StoryState {
  project: StoryProject;
  dirty: boolean;
  past: StoryProject[];
  future: StoryProject[];

  undo: () => void;
  redo: () => void;
  setTitle: (title: string) => void;
  setProject: (project: StoryProject, markDirty?: boolean) => void;
  resetProject: () => void;
  markSaved: () => void;

  // Core elements operations (Step 2A)
  updateConcept: (patch: Partial<ConceptData>) => void;
  updateTheme: (patch: Partial<ThemeData>) => void;
  updateSkeleton: (patch: Partial<StorySkeleton>) => void;

  // Character operations (Step 2A)
  addCharacter: (name?: string, alsoAddRow?: boolean) => CharacterProfile;
  updateCharacter: (
    charId: string,
    patch: Partial<Pick<CharacterProfile, 'name' | 'role' | 'affiliation' | 'age' | 'appearance' | 'notes'>>,
  ) => void;
  moveCharacter: (charId: string, direction: 'up' | 'down') => void;
  toggleCharacterInMatrix: (charId: string) => void;
  updateCharacterCategory: (charId: string, key: keyof CharacterCategories, value: string) => void;
  setCharacterQuestionAnswer: (charId: string, questionId: string, answer: string) => void;
  deleteCharacter: (charId: string) => void;
  linkRowToCharacter: (rowId: string, characterId: string | undefined) => void;

  // Column operations (horizontal axis)
  insertColumn: (targetColId: string, position: 'before' | 'after') => void;
  updateColumn: (colId: string, patch: Partial<MatrixColumn>) => void;
  moveColumn: (colId: string, direction: 'left' | 'right') => void;
  deleteColumn: (colId: string) => void;

  // Row operations (vertical axis)
  addRow: (section: RowSection, label?: string, characterId?: string) => void;
  insertRow: (targetRowId: string, position: 'above' | 'below', asSplit?: boolean) => void;
  updateRow: (rowId: string, patch: Partial<MatrixRow>) => void;
  moveRow: (rowId: string, direction: 'up' | 'down') => void;
  deleteRow: (rowId: string) => void;

  // Beat operations (cells)
  addBeat: (rowId: string, colId: string, beat?: Partial<BeatCard>) => BeatCard;
  updateBeat: (rowId: string, colId: string, beatId: string, patch: Partial<BeatCard>) => void;
  duplicateBeat: (rowId: string, colId: string, beatId: string) => BeatCard | null;
  deleteBeat: (rowId: string, colId: string, beatId: string) => void;
  moveBeat: (
    fromRowId: string,
    fromColId: string,
    beatId: string,
    toRowId: string,
    toColId: string,
  ) => void;

  // Unplaced beat dock & checklist operations (Step 2B)
  addUnplacedBeat: (beat?: Partial<BeatCard>) => BeatCard;
  updateUnplacedBeat: (beatId: string, patch: Partial<BeatCard>) => void;
  duplicateUnplacedBeat: (beatId: string) => BeatCard | null;
  deleteUnplacedBeat: (beatId: string) => void;
  placeBeatFromDock: (beatId: string, toRowId: string, toColId: string) => void;
  unplaceBeatToDock: (fromRowId: string, fromColId: string, beatId: string) => void;
  toggleChecklistItem: (itemId: string) => void;

  // Timeline operations
  updateTimelineSettings: (patch: Partial<Pick<TimelineData, 'eraLabel' | 'baseYear'>>) => void;
  shiftTimelineYears: (deltaYears: number) => void;
  addTimelineTrack: (label?: string) => TimelineTrack;
  updateTimelineTrack: (trackId: string, patch: Partial<TimelineTrack>) => void;
  moveTimelineTrack: (trackId: string, direction: 'up' | 'down') => void;
  deleteTimelineTrack: (trackId: string) => void;
  addTimelineEvent: (event: Omit<TimelineEvent, 'id'>) => TimelineEvent;
  updateTimelineEvent: (eventId: string, patch: Partial<TimelineEvent>) => void;
  deleteTimelineEvent: (eventId: string) => void;

  // Organization & lore operations
  addOrganization: (name?: string) => OrganizationEntry;
  updateOrganization: (
    orgId: string,
    patch: Partial<Pick<OrganizationEntry, 'name' | 'category' | 'notes'>>,
  ) => void;
  moveOrganization: (orgId: string, direction: 'up' | 'down') => void;
  deleteOrganization: (orgId: string) => void;
}

function touchProject(project: StoryProject): StoryProject {
  return {
    ...project,
    meta: {
      ...project.meta,
      updatedAt: new Date().toISOString(),
    },
  };
}

const MAX_HISTORY = 50;

export const useStoryStore = create<StoryState>((rawSet) => {
  let lastCoalesceKey: string | null = null;
  let lastCoalesceTime = 0;

  const set = (
    fn: (state: StoryState) => Partial<StoryState> | StoryState,
    coalesceKey?: string,
  ) =>
    rawSet((state) => {
      const result = fn(state);
      if (!('project' in result) || !result.project || result.project === state.project) {
        return result;
      }
      const now = Date.now();
      const shouldCoalesce =
        Boolean(coalesceKey) &&
        coalesceKey === lastCoalesceKey &&
        now - lastCoalesceTime < 1000;

      lastCoalesceKey = coalesceKey ?? null;
      lastCoalesceTime = now;

      if (shouldCoalesce) {
        return { ...result, future: [] };
      }

      return {
        ...result,
        past: [...state.past, state.project].slice(-MAX_HISTORY),
        future: [],
      };
    });

  return {
    project: loadAutosave() ?? createDefaultProject(),
    dirty: false,
    past: [],
    future: [],

    undo: () => {
      lastCoalesceKey = null;
      rawSet((state) => {
        if (state.past.length === 0) return state;
        const previous = state.past[state.past.length - 1];
        return {
          project: previous,
          dirty: true,
          past: state.past.slice(0, -1),
          future: [state.project, ...state.future].slice(0, MAX_HISTORY),
        };
      });
    },

    redo: () => {
      lastCoalesceKey = null;
      rawSet((state) => {
        if (state.future.length === 0) return state;
        const next = state.future[0];
        return {
          project: next,
          dirty: true,
          past: [...state.past, state.project].slice(-MAX_HISTORY),
          future: state.future.slice(1),
        };
      });
    },

    setTitle: (title) =>
      set(
        (state) => ({
          dirty: true,
          project: touchProject({
            ...state.project,
            meta: { ...state.project.meta, title },
          }),
        }),
        'text:title',
      ),

    setProject: (project, markDirty = false) => {
      lastCoalesceKey = null;
      rawSet({
        project,
        dirty: markDirty,
        past: [],
        future: [],
      });
    },

    resetProject: () => {
      lastCoalesceKey = null;
      rawSet({
        project: createDefaultProject(),
        dirty: false,
        past: [],
        future: [],
      });
    },

    markSaved: () => rawSet({ dirty: false }),

  updateConcept: (patch) =>
    set((state) => ({
      dirty: true,
      project: touchProject({
        ...state.project,
        coreElements: {
          ...state.project.coreElements,
          concept: { ...state.project.coreElements.concept, ...patch },
        },
      }),
    })),

  updateTheme: (patch) =>
    set((state) => ({
      dirty: true,
      project: touchProject({
        ...state.project,
        coreElements: {
          ...state.project.coreElements,
          theme: { ...state.project.coreElements.theme, ...patch },
        },
      }),
    })),

  updateSkeleton: (patch) =>
    set((state) => ({
      dirty: true,
      project: touchProject({
        ...state.project,
        coreElements: {
          ...state.project.coreElements,
          skeleton: { ...state.project.coreElements.skeleton, ...patch },
        },
      }),
    })),

  addCharacter: (name, alsoAddRow = true) => {
    const id = createId('char');
    let created: CharacterProfile | null = null;

    set((state) => {
      const charName = name ?? `キャラ${state.project.characters.length + 1}`;
      created = createEmptyCharacter(id, charName);
      const nextRows = [...state.project.rows];

      if (alsoAddRow) {
        const lastCharIdx = nextRows.reduce((acc, r, i) => (r.section === 'character' ? i : acc), -1);
        nextRows.splice(lastCharIdx + 1, 0, {
          id: createId('row'),
          section: 'character',
          characterId: id,
          label: charName,
        });
      }

      return {
        dirty: true,
        project: touchProject({
          ...state.project,
          characters: [...state.project.characters, created],
          rows: nextRows,
        }),
      };
    });

    return created!;
  },

  updateCharacter: (charId, patch) =>
    set((state) => {
      const prevChar = state.project.characters.find((c) => c.id === charId);
      const nextChars = state.project.characters.map((c) =>
        c.id === charId ? { ...c, ...patch } : c,
      );

      // Sync linked matrix row label if it still matches the previous character name
      const nextRows =
        patch.name !== undefined && prevChar
          ? state.project.rows.map((r) =>
              r.characterId === charId && r.label === prevChar.name
                ? { ...r, label: patch.name! }
                : r,
            )
          : state.project.rows;

      return {
        dirty: true,
        project: touchProject({
          ...state.project,
          characters: nextChars,
          rows: nextRows,
        }),
      };
    }),

  moveCharacter: (charId, direction) =>
    set((state) => {
      const chars = [...state.project.characters];
      const idx = chars.findIndex((c) => c.id === charId);
      if (idx === -1) return state;

      const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (targetIdx < 0 || targetIdx >= chars.length) return state;

      const [removed] = chars.splice(idx, 1);
      chars.splice(targetIdx, 0, removed);

      // Reorder character rows in matrix to match the new character order
      const charRows = state.project.rows.filter((r) => r.section === 'character');
      const structureRows = state.project.rows.filter((r) => r.section === 'structure');
      const orderedCharRows: MatrixRow[] = [];
      const usedRowIds = new Set<string>();

      for (const c of chars) {
        for (const r of charRows) {
          if (r.characterId === c.id) {
            orderedCharRows.push(r);
            usedRowIds.add(r.id);
          }
        }
      }
      // Keep any unlinked character rows at the end of character section
      for (const r of charRows) {
        if (!usedRowIds.has(r.id)) {
          orderedCharRows.push(r);
        }
      }

      return {
        dirty: true,
        project: touchProject({
          ...state.project,
          characters: chars,
          rows: [...orderedCharRows, ...structureRows],
        }),
      };
    }),

  toggleCharacterInMatrix: (charId) =>
    set((state) => ({
      dirty: true,
      project: touchProject({
        ...state.project,
        characters: state.project.characters.map((c) =>
          c.id === charId ? { ...c, showInMatrix: !c.showInMatrix } : c,
        ),
      }),
    })),

  updateCharacterCategory: (charId, key, value) =>
    set((state) => ({
      dirty: true,
      project: touchProject({
        ...state.project,
        characters: state.project.characters.map((c) =>
          c.id === charId
            ? { ...c, categories: { ...c.categories, [key]: value } }
            : c,
        ),
      }),
    })),

  setCharacterQuestionAnswer: (charId, questionId, answer) =>
    set((state) => ({
      dirty: true,
      project: touchProject({
        ...state.project,
        characters: state.project.characters.map((c) =>
          c.id === charId
            ? { ...c, questionAnswers: { ...c.questionAnswers, [questionId]: answer } }
            : c,
        ),
      }),
    })),

  deleteCharacter: (charId) =>
    set((state) => {
      const removedRowIds = new Set(
        state.project.rows.filter((r) => r.characterId === charId).map((r) => r.id),
      );
      const nextBeats = { ...state.project.beats };
      for (const key of Object.keys(nextBeats) as Array<keyof typeof nextBeats>) {
        const rowId = key.split('__')[0];
        if (removedRowIds.has(rowId)) {
          delete nextBeats[key];
        }
      }

      return {
        dirty: true,
        project: touchProject({
          ...state.project,
          characters: state.project.characters.filter((c) => c.id !== charId),
          rows: state.project.rows.filter((r) => r.characterId !== charId),
          beats: nextBeats,
        }),
      };
    }),

  linkRowToCharacter: (rowId, characterId) =>
    set((state) => ({
      dirty: true,
      project: touchProject({
        ...state.project,
        rows: state.project.rows.map((r) =>
          r.id === rowId ? { ...r, characterId } : r,
        ),
      }),
    })),

  insertColumn: (targetColId, position) =>
    set((state) => {
      const cols = [...state.project.columns];
      const idx = cols.findIndex((c) => c.id === targetColId);
      if (idx === -1) return state;

      const target = cols[idx];
      const samePhaseCount = cols.filter((c) => c.phase === target.phase).length;
      const phaseDef = PHASES.find((p) => p.id === target.phase);

      const newCol: MatrixColumn = {
        id: createId('col'),
        phase: target.phase,
        label: `${phaseDef?.shortLabel ?? target.phase}-${samePhaseCount + 1}`,
        ...(phaseDef?.isTurningPoint ? { insightNote: '', shiftNote: '' } : {}),
      };

      const insertIdx = position === 'before' ? idx : idx + 1;
      cols.splice(insertIdx, 0, newCol);

      return {
        dirty: true,
        project: touchProject({ ...state.project, columns: cols }),
      };
    }),

  updateColumn: (colId, patch) =>
    set((state) => ({
      dirty: true,
      project: touchProject({
        ...state.project,
        columns: state.project.columns.map((c) => (c.id === colId ? { ...c, ...patch } : c)),
      }),
    })),

  moveColumn: (colId, direction) =>
    set((state) => {
      const cols = [...state.project.columns];
      const idx = cols.findIndex((c) => c.id === colId);
      if (idx === -1) return state;

      const targetIdx = direction === 'left' ? idx - 1 : idx + 1;
      if (targetIdx < 0 || targetIdx >= cols.length) return state;

      if (cols[targetIdx].phase !== cols[idx].phase) return state;

      const [removed] = cols.splice(idx, 1);
      cols.splice(targetIdx, 0, removed);

      return {
        dirty: true,
        project: touchProject({ ...state.project, columns: cols }),
      };
    }),

  deleteColumn: (colId) =>
    set((state) => {
      const target = state.project.columns.find((c) => c.id === colId);
      if (!target) return state;

      const samePhaseCount = state.project.columns.filter((c) => c.phase === target.phase).length;
      if (samePhaseCount <= 1) return state;

      const nextBeats = { ...state.project.beats };
      for (const key of Object.keys(nextBeats) as Array<keyof typeof nextBeats>) {
        if (key.endsWith(`__${colId}`)) {
          delete nextBeats[key];
        }
      }

      return {
        dirty: true,
        project: touchProject({
          ...state.project,
          columns: state.project.columns.filter((c) => c.id !== colId),
          beats: nextBeats,
        }),
      };
    }),

  addRow: (section, label, characterId) =>
    set((state) => {
      const rows = [...state.project.rows];
      const sectionRows = rows.filter((r) => r.section === section);
      const defaultLabel =
        section === 'character'
          ? `キャラ${sectionRows.length + 1}`
          : `要素${sectionRows.length + 1}`;

      const newRow: MatrixRow = {
        id: createId('row'),
        section,
        ...(characterId ? { characterId } : {}),
        label: label ?? defaultLabel,
      };

      if (section === 'character') {
        const lastCharIdx = rows.reduce((acc, r, i) => (r.section === 'character' ? i : acc), -1);
        rows.splice(lastCharIdx + 1, 0, newRow);
      } else {
        rows.push(newRow);
      }

      return {
        dirty: true,
        project: touchProject({ ...state.project, rows }),
      };
    }),

  insertRow: (targetRowId, position, asSplit = false) =>
    set((state) => {
      const rows = [...state.project.rows];
      const idx = rows.findIndex((r) => r.id === targetRowId);
      if (idx === -1) return state;

      const target = rows[idx];
      const newRow: MatrixRow = asSplit
        ? {
            id: createId('row'),
            section: target.section,
            ...(target.characterId ? { characterId: target.characterId } : {}),
            label: target.label,
            subLabel: '内面・アーク',
          }
        : {
            id: createId('row'),
            section: target.section,
            label: target.section === 'character' ? '新規キャラ' : '新規要素',
          };

      const insertIdx = position === 'above' ? idx : idx + 1;
      rows.splice(insertIdx, 0, newRow);

      return {
        dirty: true,
        project: touchProject({ ...state.project, rows }),
      };
    }),

  updateRow: (rowId, patch) =>
    set((state) => ({
      dirty: true,
      project: touchProject({
        ...state.project,
        rows: state.project.rows.map((r) => (r.id === rowId ? { ...r, ...patch } : r)),
      }),
    })),

  moveRow: (rowId, direction) =>
    set((state) => {
      const rows = [...state.project.rows];
      const idx = rows.findIndex((r) => r.id === rowId);
      if (idx === -1) return state;

      const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (targetIdx < 0 || targetIdx >= rows.length) return state;

      if (rows[targetIdx].section !== rows[idx].section) return state;
      if (rows[idx].section === 'character' && rows[targetIdx].characterId !== rows[idx].characterId) {
        return state;
      }

      const [removed] = rows.splice(idx, 1);
      rows.splice(targetIdx, 0, removed);

      return {
        dirty: true,
        project: touchProject({ ...state.project, rows }),
      };
    }),

  deleteRow: (rowId) =>
    set((state) => {
      const target = state.project.rows.find((r) => r.id === rowId);
      if (!target) return state;

      if (target.section === 'character') {
        // Only allow deleting split sub-rows (keep at least 1 row per character)
        const sameCharCount = state.project.rows.filter(
          (r) => r.section === 'character' && r.characterId === target.characterId,
        ).length;
        if (sameCharCount <= 1) return state;
      } else {
        const sectionCount = state.project.rows.filter((r) => r.section === target.section).length;
        if (sectionCount <= 1) return state;
      }

      const nextBeats = { ...state.project.beats };
      for (const key of Object.keys(nextBeats) as Array<keyof typeof nextBeats>) {
        if (key.startsWith(`${rowId}__`)) {
          delete nextBeats[key];
        }
      }

      return {
        dirty: true,
        project: touchProject({
          ...state.project,
          rows: state.project.rows.filter((r) => r.id !== rowId),
          beats: nextBeats,
        }),
      };
    }),

  addBeat: (rowId, colId, beat) => {
    const newBeat: BeatCard = {
      id: createId('beat'),
      title: beat?.title ?? '新しいビート',
      role: beat?.role ?? 'other',
      progressInfo: beat?.progressInfo ?? '',
      endingQuestion: beat?.endingQuestion ?? '',
      body: beat?.body ?? '',
      tags: beat?.tags ?? [],
    };

    set((state) => {
      const key = makeCellKey(rowId, colId);
      const existing = state.project.beats[key] ?? [];
      return {
        dirty: true,
        project: touchProject({
          ...state.project,
          beats: {
            ...state.project.beats,
            [key]: [...existing, newBeat],
          },
        }),
      };
    });

    return newBeat;
  },

  updateBeat: (rowId, colId, beatId, patch) =>
    set((state) => {
      const key = makeCellKey(rowId, colId);
      const existing = state.project.beats[key] ?? [];
      return {
        dirty: true,
        project: touchProject({
          ...state.project,
          beats: {
            ...state.project.beats,
            [key]: existing.map((b) => (b.id === beatId ? { ...b, ...patch } : b)),
          },
        }),
      };
    }),

  duplicateBeat: (rowId, colId, beatId) => {
    let copied: BeatCard | null = null;
    set((state) => {
      const key = makeCellKey(rowId, colId);
      const existing = state.project.beats[key] ?? [];
      const idx = existing.findIndex((b) => b.id === beatId);
      if (idx === -1) return state;

      const orig = existing[idx];
      copied = {
        ...orig,
        id: createId('beat'),
        title: orig.title ? `${orig.title} (コピー)` : '無題のビート (コピー)',
        tags: [...orig.tags],
      };

      const nextList = [...existing];
      nextList.splice(idx + 1, 0, copied);

      return {
        dirty: true,
        project: touchProject({
          ...state.project,
          beats: {
            ...state.project.beats,
            [key]: nextList,
          },
        }),
      };
    });
    return copied;
  },

  deleteBeat: (rowId, colId, beatId) =>
    set((state) => {
      const key = makeCellKey(rowId, colId);
      const existing = state.project.beats[key] ?? [];
      const filtered = existing.filter((b) => b.id !== beatId);
      const nextBeats = { ...state.project.beats };
      if (filtered.length === 0) {
        delete nextBeats[key];
      } else {
        nextBeats[key] = filtered;
      }

      return {
        dirty: true,
        project: touchProject({
          ...state.project,
          beats: nextBeats,
        }),
      };
    }),

  moveBeat: (fromRowId, fromColId, beatId, toRowId, toColId) =>
    set((state) => {
      const fromKey = makeCellKey(fromRowId, fromColId);
      const toKey = makeCellKey(toRowId, toColId);
      if (fromKey === toKey) return state;

      const fromList = state.project.beats[fromKey] ?? [];
      const target = fromList.find((b) => b.id === beatId);
      if (!target) return state;

      const nextBeats = { ...state.project.beats };
      const remaining = fromList.filter((b) => b.id !== beatId);
      if (remaining.length === 0) {
        delete nextBeats[fromKey];
      } else {
        nextBeats[fromKey] = remaining;
      }

      nextBeats[toKey] = [...(nextBeats[toKey] ?? []), target];

      return {
        dirty: true,
        project: touchProject({
          ...state.project,
          beats: nextBeats,
        }),
      };
    }),

  addUnplacedBeat: (beat) => {
    const newBeat: BeatCard = {
      id: createId('beat'),
      title: beat?.title ?? 'アイデアビート',
      role: beat?.role ?? 'other',
      progressInfo: beat?.progressInfo ?? '',
      endingQuestion: beat?.endingQuestion ?? '',
      body: beat?.body ?? '',
      tags: beat?.tags ?? [],
    };

    set((state) => ({
      dirty: true,
      project: touchProject({
        ...state.project,
        unplacedBeats: [...state.project.unplacedBeats, newBeat],
      }),
    }));

    return newBeat;
  },

  updateUnplacedBeat: (beatId, patch) =>
    set((state) => ({
      dirty: true,
      project: touchProject({
        ...state.project,
        unplacedBeats: state.project.unplacedBeats.map((b) =>
          b.id === beatId ? { ...b, ...patch } : b,
        ),
      }),
    })),

  duplicateUnplacedBeat: (beatId) => {
    let copied: BeatCard | null = null;
    set((state) => {
      const idx = state.project.unplacedBeats.findIndex((b) => b.id === beatId);
      if (idx === -1) return state;

      const orig = state.project.unplacedBeats[idx];
      copied = {
        ...orig,
        id: createId('beat'),
        title: orig.title ? `${orig.title} (コピー)` : '無題のビート (コピー)',
        tags: [...orig.tags],
      };

      const nextList = [...state.project.unplacedBeats];
      nextList.splice(idx + 1, 0, copied);

      return {
        dirty: true,
        project: touchProject({
          ...state.project,
          unplacedBeats: nextList,
        }),
      };
    });
    return copied;
  },

  deleteUnplacedBeat: (beatId) =>
    set((state) => ({
      dirty: true,
      project: touchProject({
        ...state.project,
        unplacedBeats: state.project.unplacedBeats.filter((b) => b.id !== beatId),
      }),
    })),

  placeBeatFromDock: (beatId, toRowId, toColId) =>
    set((state) => {
      const target = state.project.unplacedBeats.find((b) => b.id === beatId);
      if (!target) return state;

      const toKey = makeCellKey(toRowId, toColId);
      return {
        dirty: true,
        project: touchProject({
          ...state.project,
          unplacedBeats: state.project.unplacedBeats.filter((b) => b.id !== beatId),
          beats: {
            ...state.project.beats,
            [toKey]: [...(state.project.beats[toKey] ?? []), target],
          },
        }),
      };
    }),

  unplaceBeatToDock: (fromRowId, fromColId, beatId) =>
    set((state) => {
      const fromKey = makeCellKey(fromRowId, fromColId);
      const fromList = state.project.beats[fromKey] ?? [];
      const target = fromList.find((b) => b.id === beatId);
      if (!target) return state;

      const nextBeats = { ...state.project.beats };
      const remaining = fromList.filter((b) => b.id !== beatId);
      if (remaining.length === 0) {
        delete nextBeats[fromKey];
      } else {
        nextBeats[fromKey] = remaining;
      }

      return {
        dirty: true,
        project: touchProject({
          ...state.project,
          beats: nextBeats,
          unplacedBeats: [...state.project.unplacedBeats, target],
        }),
      };
    }),

  toggleChecklistItem: (itemId) =>
    set((state) => ({
      dirty: true,
      project: touchProject({
        ...state.project,
        checklistChecks: {
          ...state.project.checklistChecks,
          [itemId]: !state.project.checklistChecks[itemId],
        },
      }),
    })),

  updateTimelineSettings: (patch) =>
    set((state) => ({
      dirty: true,
      project: touchProject({
        ...state.project,
        timeline: {
          ...state.project.timeline,
          ...patch,
        },
      }),
    })),

  shiftTimelineYears: (deltaYears) =>
    set((state) => {
      if (deltaYears === 0) return state;
      return {
        dirty: true,
        project: touchProject({
          ...state.project,
          timeline: {
            ...state.project.timeline,
            baseYear: state.project.timeline.baseYear + deltaYears,
            events: state.project.timeline.events.map((ev) => ({
              ...ev,
              start: { ...ev.start, year: ev.start.year + deltaYears },
              ...(ev.end ? { end: { ...ev.end, year: ev.end.year + deltaYears } } : {}),
            })),
          },
        }),
      };
    }),

  addTimelineTrack: (label) => {
    const id = createId('tl-track');
    let created: TimelineTrack | null = null;
    set((state) => {
      created = {
        id,
        label: label ?? `項目${state.project.timeline.tracks.length + 1}`,
      };
      return {
        dirty: true,
        project: touchProject({
          ...state.project,
          timeline: {
            ...state.project.timeline,
            tracks: [...state.project.timeline.tracks, created],
          },
        }),
      };
    });
    return created!;
  },

  updateTimelineTrack: (trackId, patch) =>
    set((state) => ({
      dirty: true,
      project: touchProject({
        ...state.project,
        timeline: {
          ...state.project.timeline,
          tracks: state.project.timeline.tracks.map((t) =>
            t.id === trackId ? { ...t, ...patch } : t,
          ),
        },
      }),
    })),

  moveTimelineTrack: (trackId, direction) =>
    set((state) => {
      const tracks = [...state.project.timeline.tracks];
      const idx = tracks.findIndex((t) => t.id === trackId);
      if (idx === -1) return state;
      const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (targetIdx < 0 || targetIdx >= tracks.length) return state;
      const [removed] = tracks.splice(idx, 1);
      tracks.splice(targetIdx, 0, removed);
      return {
        dirty: true,
        project: touchProject({
          ...state.project,
          timeline: { ...state.project.timeline, tracks },
        }),
      };
    }),

  deleteTimelineTrack: (trackId) =>
    set((state) => {
      if (state.project.timeline.tracks.length <= 1) return state;
      return {
        dirty: true,
        project: touchProject({
          ...state.project,
          timeline: {
            ...state.project.timeline,
            tracks: state.project.timeline.tracks.filter((t) => t.id !== trackId),
            events: state.project.timeline.events.filter((e) => e.trackId !== trackId),
          },
        }),
      };
    }),

  addTimelineEvent: (event) => {
    const created: TimelineEvent = {
      ...event,
      id: createId('tl-ev'),
    };
    set((state) => ({
      dirty: true,
      project: touchProject({
        ...state.project,
        timeline: {
          ...state.project.timeline,
          events: [...state.project.timeline.events, created],
        },
      }),
    }));
    return created;
  },

  updateTimelineEvent: (eventId, patch) =>
    set((state) => ({
      dirty: true,
      project: touchProject({
        ...state.project,
        timeline: {
          ...state.project.timeline,
          events: state.project.timeline.events.map((e) => {
            if (e.id !== eventId) return e;
            const merged = { ...e, ...patch };
            if ('end' in patch && patch.end === undefined) {
              delete merged.end;
            }
            return merged;
          }),
        },
      }),
    })),

  deleteTimelineEvent: (eventId) =>
    set((state) => ({
      dirty: true,
      project: touchProject({
        ...state.project,
        timeline: {
          ...state.project.timeline,
          events: state.project.timeline.events.filter((e) => e.id !== eventId),
        },
      }),
    })),

  addOrganization: (name) => {
    const id = createId('org');
    let created: OrganizationEntry | null = null;
    set((state) => {
      created = {
        id,
        name: name ?? `組織・設定${state.project.organizations.length + 1}`,
        category: '',
        notes: '',
      };
      return {
        dirty: true,
        project: touchProject({
          ...state.project,
          organizations: [...state.project.organizations, created],
        }),
      };
    });
    return created!;
  },

  updateOrganization: (orgId, patch) =>
    set((state) => ({
      dirty: true,
      project: touchProject({
        ...state.project,
        organizations: state.project.organizations.map((o) =>
          o.id === orgId ? { ...o, ...patch } : o,
        ),
      }),
    })),

  moveOrganization: (orgId, direction) =>
    set((state) => {
      const orgs = [...state.project.organizations];
      const idx = orgs.findIndex((o) => o.id === orgId);
      if (idx === -1) return state;
      const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (targetIdx < 0 || targetIdx >= orgs.length) return state;
      const [removed] = orgs.splice(idx, 1);
      orgs.splice(targetIdx, 0, removed);
      return {
        dirty: true,
        project: touchProject({
          ...state.project,
          organizations: orgs,
        }),
      };
    }),

  deleteOrganization: (orgId) =>
    set((state) => ({
      dirty: true,
      project: touchProject({
        ...state.project,
        organizations: state.project.organizations.filter((o) => o.id !== orgId),
      }),
    })),
  };
});
