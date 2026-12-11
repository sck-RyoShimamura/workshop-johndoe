import assert from 'node:assert/strict';
import test from 'node:test';
import { Timer } from './timer.mjs';

test('一時停止中は残り時間を維持し、再開後は続きから計測する', () => {
  const timer = new Timer();
  timer.start(1_000);
  timer.pause(2_500);
  assert.equal(timer.remaining(30_000), 1_498_500);
  timer.start(30_000);
  assert.equal(timer.remaining(31_000), 1_497_500);
  assert.equal(timer.finishIfDue(1_501_000), null);
  assert.deepEqual(timer.finishIfDue(1_528_500), { phase: 'work', at: 1_528_500 });
});

test('実行中に開始し直しても終了が先延ばしにならない', () => {
  const timer = new Timer();
  timer.start(0);
  timer.start(60_000);
  assert.deepEqual(timer.finishIfDue(1_500_000), { phase: 'work', at: 1_500_000 });
});

test('開始直後でも一時停止と待機を区別し、リセットで待機に戻る', () => {
  const timer = new Timer();
  timer.start(0);
  timer.pause(0);
  assert.equal(timer.remaining(60_000), 1_500_000);
  assert.equal(timer.paused, true);

  timer.start(60_000);
  assert.equal(timer.paused, false);
  timer.pause(120_000);
  timer.reset();
  assert.equal(timer.paused, false);
  assert.equal(timer.running, false);
  assert.equal(timer.remaining(180_000), 1_500_000);
});

test('期限を過ぎても完了は一度だけ返し、次のフェーズは手動で開始する', () => {
  const timer = new Timer();
  timer.start(0);
  assert.equal(timer.finishIfDue(1_499_999), null);
  assert.deepEqual(timer.finishIfDue(1_550_000), { phase: 'work', at: 1_500_000 });
  assert.equal(timer.phase, 'break');
  assert.equal(timer.running, false);
  assert.equal(timer.finishIfDue(1_550_001), null);
  assert.equal(timer.remaining(1_550_001), 300_000);

  timer.start(1_600_000);
  assert.deepEqual(timer.finishIfDue(1_900_000), { phase: 'break', at: 1_900_000 });
  assert.equal(timer.phase, 'work');
  assert.equal(timer.remaining(1_900_000), 1_500_000);
});

test('リセットは現在のフェーズを停止して初期時間に戻す', () => {
  const timer = new Timer();
  timer.start(0);
  timer.finishIfDue(1_500_000);
  timer.start(1_500_000);
  timer.reset();
  assert.equal(timer.running, false);
  assert.equal(timer.phase, 'break');
  assert.equal(timer.remaining(2_000_000), 300_000);
  assert.equal(timer.finishIfDue(2_000_000), null);
});
