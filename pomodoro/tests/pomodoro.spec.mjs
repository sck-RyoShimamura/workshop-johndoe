import { expect, test } from '@playwright/test';

async function openAt(page, time = new Date('2026-12-11T12:00:00+09:00')) {
  await page.clock.install({ time: new Date(time.getTime() - 60_000) });
  await page.clock.pauseAt(time);
  await page.goto('/');
}

test('作業タイマーを停止・再開し、リセットで残り時間とゲージが戻る', async ({ page }) => {
  await openAt(page);
  const timer = page.getByRole('timer');
  const dial = page.locator('#dial');
  await expect(timer).toHaveText('25:00');
  await page.getByRole('button', { name: '開始' }).click();
  await page.clock.fastForward(60_000);
  await expect(timer).toHaveText('24:00');
  await expect(dial).toHaveCSS('--remaining', '96%');

  await page.getByRole('button', { name: '一時停止' }).click();
  await page.clock.fastForward(60_000);
  await expect(timer).toHaveText('24:00');
  await page.getByRole('button', { name: '再開' }).click();
  await page.clock.fastForward(60_000);
  await expect(timer).toHaveText('23:00');

  await page.getByRole('button', { name: 'リセット' }).click();
  await expect(page.getByRole('button', { name: '開始' })).toBeVisible();
  await page.clock.fastForward(60_000);
  await expect(timer).toHaveText('25:00');
  await expect(dial).toHaveCSS('--remaining', '100%');
});

test('作業と休憩は期限ちょうどに切り替わり、次は手動で開始する', async ({ page }) => {
  await openAt(page);
  const timer = page.getByRole('timer');
  const phase = page.locator('#phase');
  const start = page.getByRole('button', { name: '開始' });

  await start.click();
  await page.clock.fastForward(25 * 60_000 - 200);
  await expect(timer).toHaveText('00:01');
  await expect(phase).toContainText('作業');
  await page.clock.fastForward(200);
  await expect(timer).toHaveText('05:00');
  await expect(phase).toContainText('休憩');
  await expect(start).toBeVisible();

  await page.clock.fastForward(6 * 60_000);
  await expect(timer).toHaveText('05:00');
  await start.click();
  await page.clock.fastForward(5 * 60_000);
  await expect(timer).toHaveText('25:00');
  await expect(phase).toContainText('作業');
  await expect(start).toBeVisible();
});

test('表示再開時に終了予定時刻から再計算し、期限後も一度だけ完了する', async ({ page }) => {
  await openAt(page);
  await page.getByRole('button', { name: '開始' }).click();
  await page.clock.setSystemTime(new Date('2026-12-11T12:10:00+09:00'));
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await expect(page.getByRole('timer')).toHaveText('15:00');

  await page.clock.setSystemTime(new Date('2026-12-11T12:40:00+09:00'));
  await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })));
  await expect(page.getByRole('timer')).toHaveText('05:00');
  await expect(page.locator('#completed')).toHaveText('1');
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await page.clock.fastForward(1_000);
  await expect(page.getByRole('timer')).toHaveText('05:00');
  await expect(page.locator('#completed')).toHaveText('1');
});

test('完了した作業4回だけを集計し、リセットしても進捗を残す', async ({ page }) => {
  await openAt(page);
  const start = page.getByRole('button', { name: '開始' });
  const completed = page.locator('#completed');
  for (let count = 1; count <= 4; count++) {
    await start.click();
    await page.clock.fastForward(25 * 60_000);
    await expect(completed).toHaveText(String(count));
    await start.click();
    await page.clock.fastForward(5 * 60_000);
    await expect(completed).toHaveText(String(count));
  }
  await expect(page.locator('#focused')).toHaveText('1時間40分');

  await start.click();
  await page.clock.fastForward(60_000);
  await page.getByRole('button', { name: 'リセット' }).click();
  await page.clock.fastForward(25 * 60_000);
  await expect(completed).toHaveText('4');
  await expect(page.locator('#focused')).toHaveText('1時間40分');
});

test('年をまたぐ作業は現地の終了予定日にだけ計上する', async ({ page }) => {
  await openAt(page, new Date('2026-12-31T22:35:00+09:00'));
  const start = page.getByRole('button', { name: '開始' });
  const completed = page.locator('#completed');

  for (let count = 1; count <= 2; count++) {
    await start.click();
    await page.clock.fastForward(25 * 60_000);
    await expect(completed).toHaveText(String(count));
    await start.click();
    await page.clock.fastForward(5 * 60_000);
  }
  await start.click();
  await page.clock.fastForward(25 * 60_000);

  await expect(completed).toHaveText('1');
  await expect(page.locator('#focused')).toHaveText('25分');
  await expect(page.getByRole('timer')).toHaveText('05:00');
});

test('再読み込みで進捗だけを復元し、進行中の休憩は復元しない', async ({ page }) => {
  await openAt(page);
  const start = page.getByRole('button', { name: '開始' });
  const timer = page.getByRole('timer');
  await start.click();
  await page.clock.fastForward(25 * 60_000);
  await start.click();
  await page.clock.fastForward(60_000);
  await expect(timer).toHaveText('04:00');

  await page.reload();
  await expect(page.locator('#completed')).toHaveText('1');
  await expect(page.locator('#focused')).toHaveText('25分');
  await expect(timer).toHaveText('25:00');
  await expect(start).toBeVisible();
});

test('保存済みの日付が壊れていたら警告し、次の作業は保存できる', async ({ page }) => {
  await openAt(page);
  await page.evaluate(() => {
    localStorage.setItem('pomodoro.dailyProgress', JSON.stringify({ day: '2026-2-30', count: 4 }));
  });
  await page.reload();
  const warning = page.locator('#storage-warning');
  await expect(warning).toContainText('進捗を保存できません');
  await expect(page.locator('#completed')).toHaveText('0');

  await page.getByRole('button', { name: '開始' }).click();
  await page.clock.fastForward(25 * 60_000);
  await expect(warning).toBeEmpty();
  await page.reload();
  await expect(page.locator('#completed')).toHaveText('1');
});

test('保存できないときも進捗を表示し、次に保存できれば復元する', async ({ page }) => {
  await openAt(page);
  await page.evaluate(() => {
    const setItem = Storage.prototype.setItem;
    Storage.prototype.setItem = () => {
      Storage.prototype.setItem = setItem;
      throw new DOMException('Storage quota exceeded', 'QuotaExceededError');
    };
  });
  const start = page.getByRole('button', { name: '開始' });
  const warning = page.locator('#storage-warning');
  await start.click();
  await page.clock.fastForward(25 * 60_000);
  await expect(warning).toContainText('進捗を保存できません');
  await expect(page.locator('#completed')).toHaveText('1');
  await expect(page.getByRole('timer')).toHaveText('05:00');

  await start.click();
  await page.clock.fastForward(5 * 60_000);
  await start.click();
  await page.clock.fastForward(25 * 60_000);
  await expect(warning).toBeEmpty();
  await page.reload();
  await expect(page.locator('#completed')).toHaveText('2');
});

test('幅320pxでも横にはみ出さず、キーボードだけで操作できる', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.addInitScript(() => {
    localStorage.setItem('pomodoro.dailyProgress', JSON.stringify({ day: '2026-12-11', count: 4 }));
  });
  await openAt(page);
  const start = page.getByRole('button', { name: '開始' });
  const pause = page.getByRole('button', { name: '一時停止' });
  const resume = page.getByRole('button', { name: '再開' });
  const reset = page.getByRole('button', { name: 'リセット' });
  const focusedTime = page.getByText('1時間40分');
  await expect(focusedTime).toBeInViewport();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);

  await page.keyboard.press('Tab');
  await expect(start).toBeFocused();
  await expect(start).toHaveCSS('outline-style', 'solid');
  await page.keyboard.press('Enter');
  await expect(pause).toBeFocused();
  await page.keyboard.press('Space');
  await expect(resume).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(pause).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(reset).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(start).toBeVisible();
  await expect(page.getByRole('timer')).toHaveText('25:00');
});

test('開始待ちや一時停止を文字で示し、残り時間はライブ通知しない', async ({ page }) => {
  await openAt(page);
  const phase = page.locator('#phase');
  const timer = page.getByRole('timer', { name: '残り時間' });
  const warning = page.locator('#storage-warning');
  await expect(phase).toHaveRole('status');
  await expect(phase).toHaveText('作業の開始待ち');
  await expect(timer).toHaveAttribute('aria-live', 'off');
  await expect(warning).toHaveRole('status');
  await expect(warning).not.toHaveCSS('display', 'none');

  await page.getByRole('button', { name: '開始' }).click();
  await page.clock.fastForward(1_000);
  await expect(timer).toHaveText('24:59');
  await expect(phase).toHaveText('作業中');
  await page.getByRole('button', { name: '一時停止' }).click();
  await expect(phase).toHaveText('作業を一時停止中');
  await page.getByRole('button', { name: '再開' }).click();
  await page.clock.fastForward(25 * 60_000 - 1_000);
  await expect(phase).toHaveText('休憩の開始待ち');
});
