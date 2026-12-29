import { beforeEach, describe, expect, it } from 'vitest';
import { createDefaultProject, useStoryStore } from './useStoryStore';
import { makeCellKey } from '../types/story';
import { parseStoryProject, serializeStoryProject } from '../utils/storage';
import {
  minutesToPoint,
  moveEventPreservingSubUnits,
  pointToMinutes,
  snapPointToResolution,
} from '../utils/timelineMath';

describe('useStoryStore', () => {
  beforeEach(() => {
    useStoryStore.setState({ project: createDefaultProject(), dirty: false, past: [], future: [] });
  });

  it('initializes with 7 phases, 3 character rows, and 4 structure rows', () => {
    const { project } = useStoryStore.getState();
    expect(project.columns).toHaveLength(7);
    expect(project.rows.filter((r) => r.section === 'character')).toHaveLength(3);
    expect(project.rows.filter((r) => r.section === 'structure')).toHaveLength(4);
  });

  it('inserts, moves, and deletes columns within the same phase', () => {
    const store = useStoryStore.getState();
    const p1Col = store.project.columns.find((c) => c.phase === 'P1')!;

    store.insertColumn(p1Col.id, 'after');
    let cols = useStoryStore.getState().project.columns.filter((c) => c.phase === 'P1');
    expect(cols).toHaveLength(2);

    const newColId = cols[1].id;
    store.moveColumn(newColId, 'left');
    cols = useStoryStore.getState().project.columns.filter((c) => c.phase === 'P1');
    expect(cols[0].id).toBe(newColId);

    store.deleteColumn(newColId);
    cols = useStoryStore.getState().project.columns.filter((c) => c.phase === 'P1');
    expect(cols).toHaveLength(1);

    // Cannot delete the last remaining column in a phase
    store.deleteColumn(cols[0].id);
    cols = useStoryStore.getState().project.columns.filter((c) => c.phase === 'P1');
    expect(cols).toHaveLength(1);
  });

  it('splits and inserts rows within a section', () => {
    const store = useStoryStore.getState();
    const firstChar = store.project.rows.find((r) => r.section === 'character')!;

    store.insertRow(firstChar.id, 'below', true);
    const charRows = useStoryStore.getState().project.rows.filter((r) => r.section === 'character');
    expect(charRows).toHaveLength(4);
    expect(charRows[1].label).toBe(firstChar.label);
    expect(charRows[1].subLabel).toBe('内面・アーク');
  });

  it('adds, updates, moves, and deletes beats', () => {
    const store = useStoryStore.getState();
    const row1 = store.project.rows[0].id;
    const row2 = store.project.rows[1].id;
    const col1 = store.project.columns[0].id;
    const col2 = store.project.columns[1].id;

    const beat = store.addBeat(row1, col1, { title: 'フック', role: 'setup' });
    expect(useStoryStore.getState().project.beats[makeCellKey(row1, col1)]).toHaveLength(1);

    store.updateBeat(row1, col1, beat.id, { progressInfo: '主人公の日常と欠陥' });
    expect(useStoryStore.getState().project.beats[makeCellKey(row1, col1)][0].progressInfo).toBe(
      '主人公の日常と欠陥',
    );

    store.moveBeat(row1, col1, beat.id, row2, col2);
    expect(useStoryStore.getState().project.beats[makeCellKey(row1, col1)]).toBeUndefined();
    expect(useStoryStore.getState().project.beats[makeCellKey(row2, col2)]).toHaveLength(1);

    const copied = store.duplicateBeat(row2, col2, beat.id);
    expect(copied).not.toBeNull();
    expect(useStoryStore.getState().project.beats[makeCellKey(row2, col2)]).toHaveLength(2);
    expect(useStoryStore.getState().project.beats[makeCellKey(row2, col2)][1].title).toBe(
      'フック (コピー)',
    );
    expect(useStoryStore.getState().project.beats[makeCellKey(row2, col2)][1].progressInfo).toBe(
      '主人公の日常と欠陥',
    );

    store.deleteBeat(row2, col2, copied!.id);
    store.deleteBeat(row2, col2, beat.id);
    expect(useStoryStore.getState().project.beats[makeCellKey(row2, col2)]).toBeUndefined();
  });

  it('round-trips project JSON via serialize/parse', () => {
    const store = useStoryStore.getState();
    store.setTitle('テスト物語');
    const json = serializeStoryProject(useStoryStore.getState().project);
    const parsed = parseStoryProject(json);
    expect(parsed.meta.title).toBe('テスト物語');
    expect(parsed.columns).toHaveLength(7);
  });

  it('updates core elements (concept, theme, skeleton)', () => {
    const store = useStoryStore.getState();
    store.updateConcept({
      whatIf: 'もし植物が動き出したら？',
      whatIfChain: [{ id: 'w1', text: '人間と会話できたら？', depth: 1 }],
    });
    store.updateTheme({ statement: '共存の責任を引き受ける話' });
    store.updateSkeleton({ problem: '主人公の出向', enemy: '思い込み', goal: '協力関係の構築' });

    const { coreElements } = useStoryStore.getState().project;
    expect(coreElements.concept.whatIf).toBe('もし植物が動き出したら？');
    expect(coreElements.concept.whatIfChain).toEqual([
      { id: 'w1', text: '人間と会話できたら？', depth: 1 },
    ]);
    expect(coreElements.theme.statement).toBe('共存の責任を引き受ける話');
    expect(coreElements.skeleton.enemy).toBe('思い込み');
  });

  it('manages characters, syncs linked row labels, and normalizes legacy JSON', () => {
    const store = useStoryStore.getState();
    const created = store.addCharacter('このか', true);
    expect(useStoryStore.getState().project.characters).toHaveLength(4);

    store.updateCharacter(created.id, {
      name: 'このか（改）',
      role: '主人公',
      affiliation: 'おこめファーム',
      age: '24',
      appearance: '緑のパーカー',
      notes: '口調メモ',
    });
    const linkedRow = useStoryStore.getState().project.rows.find((r) => r.characterId === created.id);
    expect(linkedRow?.label).toBe('このか（改）');
    const charAfterProfile = useStoryStore.getState().project.characters.find((c) => c.id === created.id);
    expect(charAfterProfile?.affiliation).toBe('おこめファーム');
    expect(charAfterProfile?.age).toBe('24');
    expect(charAfterProfile?.appearance).toBe('緑のパーカー');
    expect(charAfterProfile?.notes).toBe('口調メモ');

    store.updateCharacterCategory(created.id, 'socialStance', '誰とでも気軽に話す');
    store.updateCharacterCategory(created.id, 'innerOuterGap', '明るさの裏に責任回避がある');
    store.updateCharacterCategory(created.id, 'innerDemon', '面倒事を避ける癖');
    store.setCharacterQuestionAnswer(created.id, 'q_wound', '過去の失敗');
    const updatedChar = useStoryStore.getState().project.characters.find((c) => c.id === created.id);
    expect(updatedChar?.categories.socialStance).toBe('誰とでも気軽に話す');
    expect(updatedChar?.categories.innerOuterGap).toBe('明るさの裏に責任回避がある');
    expect(updatedChar?.categories.innerDemon).toBe('面倒事を避ける癖');
    expect(updatedChar?.questionAnswers.q_wound).toBe('過去の失敗');

    store.toggleCharacterInMatrix(created.id);
    expect(
      useStoryStore.getState().project.characters.find((c) => c.id === created.id)?.showInMatrix,
    ).toBe(false);
    // Row and beats remain preserved when hidden
    const col1 = store.project.columns[0].id;
    store.addBeat(linkedRow!.id, col1, { title: '非表示中も保持' });
    expect(useStoryStore.getState().project.beats[makeCellKey(linkedRow!.id, col1)]).toHaveLength(1);

    // Reordering character moves both character list and matrix rows
    store.moveCharacter(created.id, 'up');
    const charsAfterMove = useStoryStore.getState().project.characters;
    expect(charsAfterMove[2].id).toBe(created.id);
    const charRowsAfterMove = useStoryStore.getState().project.rows.filter((r) => r.section === 'character');
    expect(charRowsAfterMove[2].characterId).toBe(created.id);

    store.deleteCharacter(created.id);
    expect(useStoryStore.getState().project.characters).toHaveLength(3);
    expect(useStoryStore.getState().project.rows.find((r) => r.id === linkedRow?.id)).toBeUndefined();
    expect(useStoryStore.getState().project.beats[makeCellKey(linkedRow!.id, col1)]).toBeUndefined();

    // Legacy Step 1 JSON normalization (auto-creates character profile for unlinked character row)
    const legacy = parseStoryProject(
      JSON.stringify({
        version: '1.0',
        meta: { id: 'p1', title: '旧データ', updatedAt: '2026-12-19T00:00:00Z' },
        coreElements: {
          concept: {
            whatIf: '旧WhatIf',
            whatIfChain: ['旧チェーン'],
            genre: '',
            notes: '',
            turningPointWhatIfs: { PP1: '旧PP1', MP: '', PP2: '' },
          },
          theme: { statement: '', notes: '' },
        },
        rows: [{ id: 'r1', section: 'character', label: '旧キャラ' }],
        columns: [],
        beats: {},
      }),
    );
    expect(legacy.coreElements.concept.whatIf).toBe('旧WhatIf');
    expect(legacy.coreElements.concept.whatIfChain).toEqual([
      { id: 'wif-legacy-0', text: '旧チェーン', depth: 0 },
    ]);
    expect(legacy.coreElements.concept.turningPointWhatIfs).toEqual({
      P1: [],
      PP1: ['旧PP1'],
      P2: [],
      MP: [],
      P3: [],
      PP2: [],
      P4: [],
    });
    expect(legacy.coreElements.skeleton.problem).toBe('');
    expect(legacy.characters).toHaveLength(1);
    expect(legacy.characters[0].name).toBe('旧キャラ');
    expect(legacy.characters[0].showInMatrix).toBe(true);
    expect(legacy.rows[0].characterId).toBe(legacy.characters[0].id);
    expect(legacy.checklistChecks).toEqual({});
  });

  it('manages unplaced beats dock and checklist state', () => {
    const store = useStoryStore.getState();
    const row1 = store.project.rows[0].id;
    const col1 = store.project.columns[0].id;

    const dockBeat = store.addUnplacedBeat({ title: '思いついたシーン', role: 'setup' });
    expect(useStoryStore.getState().project.unplacedBeats).toHaveLength(1);

    store.updateUnplacedBeat(dockBeat.id, { progressInfo: '伏線情報' });
    expect(useStoryStore.getState().project.unplacedBeats[0].progressInfo).toBe('伏線情報');

    // Place from dock to matrix
    store.placeBeatFromDock(dockBeat.id, row1, col1);
    expect(useStoryStore.getState().project.unplacedBeats).toHaveLength(0);
    expect(useStoryStore.getState().project.beats[makeCellKey(row1, col1)]).toHaveLength(1);

    // Unplace back to dock
    store.unplaceBeatToDock(row1, col1, dockBeat.id);
    expect(useStoryStore.getState().project.unplacedBeats).toHaveLength(1);
    expect(useStoryStore.getState().project.beats[makeCellKey(row1, col1)]).toBeUndefined();

    store.deleteUnplacedBeat(dockBeat.id);
    expect(useStoryStore.getState().project.unplacedBeats).toHaveLength(0);

    // Toggle checklist item
    store.toggleChecklistItem('p1_hook');
    expect(useStoryStore.getState().project.checklistChecks.p1_hook).toBe(true);
    store.toggleChecklistItem('p1_hook');
    expect(useStoryStore.getState().project.checklistChecks.p1_hook).toBe(false);
  });

  it('manages timeline tracks, events, and arbitrary-year math', () => {
    const store = useStoryStore.getState();
    store.updateTimelineSettings({ eraLabel: '帝国暦', baseYear: 0 });
    const track = store.addTimelineTrack('組織A');
    expect(useStoryStore.getState().project.timeline.tracks).toHaveLength(3);

    const ev = store.addTimelineEvent({
      trackId: track.id,
      title: '建国',
      description: '紀元イベント',
      start: { year: 0, month: 1, day: 1, hour: 9, minute: 30 },
      end: { year: 10, month: 6, day: 15, hour: 12, minute: 0 },
    });
    expect(useStoryStore.getState().project.timeline.events).toHaveLength(1);

    store.updateTimelineEvent(ev.id, { title: '帝国建国' });
    expect(useStoryStore.getState().project.timeline.events[0].title).toBe('帝国建国');

    // Shift all timeline years (+4)
    store.shiftTimelineYears(4);
    expect(useStoryStore.getState().project.timeline.baseYear).toBe(4);
    expect(useStoryStore.getState().project.timeline.events[0].start.year).toBe(4);
    expect(useStoryStore.getState().project.timeline.events[0].end?.year).toBe(14);

    // Revert range event back to point event by clearing end
    store.updateTimelineEvent(ev.id, { end: undefined });
    expect(useStoryStore.getState().project.timeline.events[0].end).toBeUndefined();
    expect('end' in useStoryStore.getState().project.timeline.events[0]).toBe(false);

    store.deleteTimelineTrack(track.id);
    expect(useStoryStore.getState().project.timeline.events).toHaveLength(0);

    // Round-trip arbitrary year (including year 0 and negative year)
    const pt = { year: -50, month: 3, day: 15, hour: 14, minute: 30 };
    expect(minutesToPoint(pointToMinutes(pt))).toEqual(pt);

    // Resolution snapping defaults
    const sample = { year: 2026, month: 7, day: 19, hour: 15, minute: 42 };
    expect(snapPointToResolution(sample, '1y')).toEqual({
      year: 2026,
      month: 1,
      day: 1,
      hour: 0,
      minute: 0,
    });
    expect(snapPointToResolution(sample, '1mo')).toEqual({
      year: 2026,
      month: 7,
      day: 1,
      hour: 0,
      minute: 0,
    });
    expect(snapPointToResolution(sample, '30m')).toEqual({
      year: 2026,
      month: 7,
      day: 19,
      hour: 15,
      minute: 30,
    });

    // Dragging event in year resolution preserves month/day/hour/minute
    const movedInYearView = moveEventPreservingSubUnits(
      {
        id: 'e1',
        trackId: 't1',
        title: '事件',
        description: '',
        start: { year: 2026, month: 5, day: 12, hour: 14, minute: 15 },
        end: { year: 2027, month: 8, day: 20, hour: 18, minute: 0 },
      },
      { year: 2030, month: 11, day: 3, hour: 9, minute: 45 },
      't2',
      '1y',
      1,
    );
    expect(movedInYearView.trackId).toBe('t2');
    expect(movedInYearView.laneRow).toBe(1);
    expect(movedInYearView.start).toEqual({ year: 2030, month: 5, day: 12, hour: 14, minute: 15 });
    expect(movedInYearView.end).toEqual({ year: 2031, month: 8, day: 20, hour: 18, minute: 0 });
  });

  it('manages organizations and lore entries', () => {
    const store = useStoryStore.getState();
    const org1 = store.addOrganization('県立農業高等専門学校');
    const org2 = store.addOrganization('おこめファーム');
    expect(useStoryStore.getState().project.organizations).toHaveLength(2);

    store.updateOrganization(org1.id, { category: '学校', notes: '- 農業の専門教育機関' });
    expect(useStoryStore.getState().project.organizations[0].category).toBe('学校');
    expect(useStoryStore.getState().project.organizations[0].notes).toBe('- 農業の専門教育機関');

    store.moveOrganization(org2.id, 'up');
    expect(useStoryStore.getState().project.organizations[0].id).toBe(org2.id);

    store.deleteOrganization(org2.id);
    expect(useStoryStore.getState().project.organizations).toHaveLength(1);
    expect(useStoryStore.getState().project.organizations[0].id).toBe(org1.id);
  });

  it('undoes and redoes character deletion, organization deletion, and matrix column deletion', () => {
    const store = useStoryStore.getState();

    // 1. Character deletion + undo + redo
    const char = store.addCharacter('テストキャラ', true);
    const charRow = useStoryStore.getState().project.rows.find((r) => r.characterId === char.id)!;
    const col1 = useStoryStore.getState().project.columns[0].id;
    store.addBeat(charRow.id, col1, { title: '消えてほしくないビート' });

    store.deleteCharacter(char.id);
    expect(useStoryStore.getState().project.characters.some((c) => c.id === char.id)).toBe(false);
    expect(useStoryStore.getState().project.beats[makeCellKey(charRow.id, col1)]).toBeUndefined();

    store.undo();
    expect(useStoryStore.getState().project.characters.some((c) => c.id === char.id)).toBe(true);
    expect(useStoryStore.getState().project.beats[makeCellKey(charRow.id, col1)]).toHaveLength(1);

    store.redo();
    expect(useStoryStore.getState().project.characters.some((c) => c.id === char.id)).toBe(false);

    // 2. Organization deletion + undo
    const org = store.addOrganization('削除テスト組織');
    store.deleteOrganization(org.id);
    expect(useStoryStore.getState().project.organizations).toHaveLength(0);
    store.undo();
    expect(useStoryStore.getState().project.organizations).toHaveLength(1);
    expect(useStoryStore.getState().project.organizations[0].name).toBe('削除テスト組織');

    // 3. Matrix column deletion + undo
    store.insertColumn(col1, 'after');
    const p1Cols = useStoryStore.getState().project.columns.filter((c) => c.phase === 'P1');
    const extraColId = p1Cols[1].id;
    store.deleteColumn(extraColId);
    expect(useStoryStore.getState().project.columns.filter((c) => c.phase === 'P1')).toHaveLength(1);
    store.undo();
    expect(useStoryStore.getState().project.columns.filter((c) => c.phase === 'P1')).toHaveLength(2);
  });
});
