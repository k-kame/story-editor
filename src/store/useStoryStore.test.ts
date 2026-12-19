import { beforeEach, describe, expect, it } from 'vitest';
import { createDefaultProject, useStoryStore } from './useStoryStore';
import { makeCellKey } from '../types/story';
import { parseStoryProject, serializeStoryProject } from '../utils/storage';

describe('useStoryStore', () => {
  beforeEach(() => {
    useStoryStore.setState({ project: createDefaultProject(), dirty: false });
  });

  it('initializes with 7 phases, 3 character rows, and 3 structure rows', () => {
    const { project } = useStoryStore.getState();
    expect(project.columns).toHaveLength(7);
    expect(project.rows.filter((r) => r.section === 'character')).toHaveLength(3);
    expect(project.rows.filter((r) => r.section === 'structure')).toHaveLength(3);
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
});
