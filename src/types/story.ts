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
  characterId?: string;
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

export interface ConceptEvaluations {
  originality: boolean;
  freshTwist: boolean;
  settingReady: boolean;
  compellingQuestion: boolean;
  drivesPlot: boolean;
}

export type TurningPointWhatIfs = Record<PhaseId, string[]>;

export interface WhatIfItem {
  id: string;
  text: string;
  depth: number;
}

export interface ConceptData {
  whatIf: string;
  whatIfChain: WhatIfItem[];
  genre: string;
  evaluations: ConceptEvaluations;
  turningPointWhatIfs: TurningPointWhatIfs;
  notes: string;
}

export interface ThemeData {
  statement: string;
  arcConnection: string;
  notes: string;
}

export interface StorySkeleton {
  problem: string;
  enemy: string;
  goal: string;
}

export interface CharacterCategories {
  socialStance: string;
  surface: string;
  innerDemon: string;
  innerOuterGap: string;
  backstory: string;
  worldview: string;
  goalAndMotive: string;
  actions: string;
  arc: string;
}

export interface CharacterProfile {
  id: string;
  name: string;
  role: string;
  affiliation: string;
  age: string;
  appearance: string;
  showInMatrix: boolean;
  categories: CharacterCategories;
  questionAnswers: Record<string, string>;
  notes: string;
}

export interface CharacterQuestion {
  id: string;
  prompt: string;
}

export const CHARACTER_QUESTIONS: CharacterQuestion[] = [
  { id: 'q_backstory', prompt: 'どんなバックストーリー・過去の経験が現在の思考や行動に影響を与えているか？' },
  { id: 'q_demon', prompt: '内面の悪魔は何か？対立した時、決断や行動にどう影響するか？' },
  { id: 'q_resentment', prompt: '何に憤り、何に対して復讐心や反発が燃えるか？' },
  { id: 'q_self_gap', prompt: '自己評価と周囲の評価との間にどんなギャップがあるか？' },
  { id: 'q_unlearned', prompt: 'まだ人生で学んでいないこと、または体験したが学びを拒否したことは何か？' },
  { id: 'q_social', prompt: '社交能力や周囲との関係（友達・パートナー・親友）はどうか？' },
  { id: 'q_secret_desire', prompt: '最も秘密にしている望み・秘密の活動や暮らしは何か？' },
  { id: 'q_worst_act', prompt: 'これまでにした最悪のことは何か？' },
  { id: 'q_contradiction', prompt: '最も意外な面、あるいは最も矛盾している面は何か？' },
  { id: 'q_wound', prompt: '人生に影響を与える心の傷（トラウマ）は何か？' },
  { id: 'q_pressure', prompt: 'プレッシャーに対してどれぐらい強いか？いつやる気を失うか？' },
  { id: 'q_arc_end', prompt: '物語の中でどのようにアーク（変化）し、学んだことを結末にどう生かすか？' },
];

export type TimelineResolution = '100y' | '10y' | '1y' | '1mo' | '1w' | '1d' | '1h' | '30m';

export interface TimelinePoint {
  year: number;
  month: number; // 1-12
  day: number; // 1-31
  hour: number; // 0-23
  minute: number; // 0-59
}

export interface TimelineTrack {
  id: string;
  label: string;
}

export interface TimelineEvent {
  id: string;
  trackId: string;
  laneRow?: 0 | 1;
  title: string;
  description: string;
  start: TimelinePoint;
  end?: TimelinePoint;
  color?: string;
}

export interface TimelineData {
  eraLabel: string;
  baseYear: number;
  tracks: TimelineTrack[];
  events: TimelineEvent[];
}

export interface OrganizationEntry {
  id: string;
  name: string;
  category: string;
  notes: string;
}

export interface StoryProject {
  version: string;
  meta: {
    id: string;
    title: string;
    updatedAt: string;
  };
  coreElements: {
    concept: ConceptData;
    theme: ThemeData;
    skeleton: StorySkeleton;
  };
  characters: CharacterProfile[];
  organizations: OrganizationEntry[];
  rows: MatrixRow[];
  columns: MatrixColumn[];
  beats: Record<CellKey, BeatCard[]>;
  unplacedBeats: BeatCard[];
  checklistChecks: Record<string, boolean>;
  timeline: TimelineData;
}
