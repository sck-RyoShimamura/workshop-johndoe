import assert from 'node:assert/strict';
import test from 'node:test';
import { formatFocusedTime, updateProgress } from './progress.mjs';

const yesterday = { day: '2026-12-10', count: 3 };
const today = { day: '2026-12-11', count: 0 };

test('完了回数を集中時間に換算し、1時間未満と1時間以上を表示する', () => {
  assert.equal(formatFocusedTime(1), '25分');
  assert.equal(formatFocusedTime(4), '1時間40分');
});

function checkProgress(t, seed, finished, now, expectedToday, expectedSaved) {
  const store = {
    read: (day) => seed.day === day ? seed : { day, count: 0 },
    save: t.mock.fn(),
  };
  assert.deepEqual(updateProgress(seed, finished, now, store), expectedToday);
  assert.deepEqual(store.save.mock.calls.map((call) => call.arguments[0]), expectedSaved);
}

test('日付をまたいだ作業を終了予定日の進捗に加える', (t) => {
  const at = new Date(2026, 11, 11, 0, 10).getTime();
  const updated = { ...today, count: 1 };
  checkProgress(t, yesterday, { phase: 'work', at }, at, updated, [updated]);
});

test('日付が変わってから処理した完了を終了予定日の進捗に加える', (t) => {
  const at = new Date(2026, 11, 10, 23, 59).getTime();
  const now = new Date(2026, 11, 11, 0, 1).getTime();
  checkProgress(t, yesterday, { phase: 'work', at }, now, today, [{ ...yesterday, count: 4 }]);
});

test('過去の完了を遅れて処理しても当日の記録は上書きしない', (t) => {
  const at = new Date(2026, 11, 10, 23, 59).getTime();
  const now = new Date(2026, 11, 11, 1).getTime();
  const current = { ...today, count: 2 };
  checkProgress(t, current, { phase: 'work', at }, now, current, []);
});

test('休憩の完了や完了イベントなしでは進捗を加算・保存しない', (t) => {
  const now = new Date(2026, 11, 11, 12).getTime();
  const progress = { ...today, count: 2 };
  checkProgress(t, progress, { phase: 'break', at: now }, now, progress, []);
  checkProgress(t, progress, null, now, progress, []);
});
