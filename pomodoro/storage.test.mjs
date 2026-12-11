import assert from 'node:assert/strict';
import test from 'node:test';
import { loadProgress, storeProgress } from './storage.mjs';

const today = '2026-12-11';

test('未保存の進捗はゼロで、保存後は同じ日だけ復元する', () => {
  const values = new Map();
  const storage = {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  };
  assert.deepEqual(loadProgress(storage, today), { day: today, count: 0 });
  storeProgress(storage, { day: today, count: 4 });
  assert.deepEqual(loadProgress(storage, today), { day: today, count: 4 });
  assert.deepEqual(loadProgress(storage, '2026-12-12'), { day: '2026-12-12', count: 0 });
});

test('保存済みの不正なデータを未保存として扱わない', () => {
  for (const raw of [
    '{',
    'null',
    '{"day":"2026-12-11","count":-1}',
    '{"day":"invalid","count":2}',
    '{"day":"2026-2-29","count":2}',
  ]) {
    assert.throws(() => loadProgress({ getItem: () => raw }, today), `不正な保存値: ${raw}`);
  }
});

test('うるう日を含む既存形式の日付で進捗を復元する', () => {
  const progress = { day: '2028-2-29', count: 3 };
  const storage = { getItem: () => JSON.stringify(progress) };
  assert.deepEqual(loadProgress(storage, progress.day), progress);
});

test('読み書きのエラーを警告を出す側に伝える', () => {
  const error = new Error('ストレージにアクセスできません。');
  const fail = () => { throw error; };
  const storage = { getItem: fail, setItem: fail };
  assert.throws(() => loadProgress(storage, today), (caught) => caught === error);
  assert.throws(() => storeProgress(storage, { day: today, count: 1 }), (caught) => caught === error);
});
