export type PhaseId = 'P1' | 'PP1' | 'P2' | 'MP' | 'P3' | 'PP2' | 'P4';

export interface PhaseDefinition {
  id: PhaseId;
  shortLabel: string;
  label: string;
  subtitle: string;
  isTurningPoint: boolean;
  infoLabel?: string;
}

export const PHASES: PhaseDefinition[] = [
  {
    id: 'P1',
    shortLabel: 'P1',
    label: 'パート1',
    subtitle: '設定',
    isTurningPoint: false,
  },
  {
    id: 'PP1',
    shortLabel: 'PP1',
    label: 'プロットポイント1',
    subtitle: '敵の提示',
    isTurningPoint: true,
    infoLabel: '情報1（敵の提示）',
  },
  {
    id: 'P2',
    shortLabel: 'P2',
    label: 'パート2',
    subtitle: '反応',
    isTurningPoint: false,
  },
  {
    id: 'MP',
    shortLabel: 'MP',
    label: 'ミッドポイント',
    subtitle: '転換点',
    isTurningPoint: true,
    infoLabel: '情報2（転換点）',
  },
  {
    id: 'P3',
    shortLabel: 'P3',
    label: 'パート3',
    subtitle: '攻撃',
    isTurningPoint: false,
  },
  {
    id: 'PP2',
    shortLabel: 'PP2',
    label: 'プロットポイント2',
    subtitle: '最終情報',
    isTurningPoint: true,
    infoLabel: '情報3（最終情報）',
  },
  {
    id: 'P4',
    shortLabel: 'P4',
    label: 'パート4',
    subtitle: '解決',
    isTurningPoint: false,
  },
];

export type RowSection = 'character' | 'structure';

export interface MatrixRow {
  id: string;
  section: RowSection;
  label: string;
  subLabel?: string;
  color?: string;
}

export interface MatrixColumn {
  id: string;
  phase: PhaseId;
  label: string;
  insightNote?: string;
  shiftNote?: string;
}

export type BeatRole = 'setup' | 'turning_point' | 'payoff' | 'bridge' | 'other';

export const BEAT_ROLE_LABELS: Record<BeatRole, string> = {
  setup: '設定',
  turning_point: '転換点',
  payoff: '回収',
  bridge: 'つなぎ',
  other: 'その他',
};

export interface BeatCard {
  id: string;
  title: string;
  role: BeatRole;
  progressInfo: string;
  endingQuestion: string;
  body: string;
  tags: string[];
}

export type CellKey = `${string}__${string}`;

export function makeCellKey(rowId: string, colId: string): CellKey {
  return `${rowId}__${colId}`;
}

export interface StoryProject {
  version: string;
  meta: {
    id: string;
    title: string;
    updatedAt: string;
  };
  coreElements: {
    concept: {
      whatIf: string;
      genre: string;
      notes: string;
    };
    theme: {
      statement: string;
      notes: string;
    };
  };
  rows: MatrixRow[];
  columns: MatrixColumn[];
  beats: Record<CellKey, BeatCard[]>;
  unplacedBeats: BeatCard[];
}
