import { Timer } from './timer.mjs';
import { formatFocusedTime, localDay, updateProgress } from './progress.mjs';
import { loadProgress, storageKey, storeProgress } from './storage.mjs';

const timer = new Timer();
const phase = document.querySelector('#phase');
const dial = document.querySelector('#dial');
const time = document.querySelector('#time');
const toggle = document.querySelector('#toggle');
const reset = document.querySelector('#reset');
const completed = document.querySelector('#completed');
const focused = document.querySelector('#focused');
const storageWarning = document.querySelector('#storage-warning');

function warnStorage(error) {
  console.warn('進捗の保存先を利用できません。', error);
  storageWarning.textContent = '進捗を保存できません。このページを閉じると進捗が失われる場合があります。';
}

function readProgress(day) {
  try {
    return loadProgress(localStorage, day);
  } catch (error) {
    warnStorage(error);
    return { day, count: 0 };
  }
}

function saveProgress(progress) {
  try {
    storeProgress(localStorage, progress);
  } catch (error) {
    warnStorage(error);
    return;
  }
  storageWarning.textContent = '';
}

const progressStore = { read: readProgress, save: saveProgress };
let progress = readProgress(localDay(Date.now()));

function update(now) {
  progress = updateProgress(progress, timer.finishIfDue(now), now, progressStore);
}

function setText(element, text) {
  if (element.textContent !== text) {
    element.textContent = text;
  }
}

function render(now) {
  const remaining = timer.remaining(now);
  const seconds = Math.ceil(remaining / 1000);
  const minutesText = String(Math.floor(seconds / 60)).padStart(2, '0');
  const secondsText = String(seconds % 60).padStart(2, '0');
  const phaseName = timer.phase === 'work' ? '作業' : '休憩';
  const phaseStatus = timer.running ? '中' : timer.paused ? 'を一時停止中' : 'の開始待ち';
  setText(phase, `${phaseName}${phaseStatus}`);
  setText(time, `${minutesText}:${secondsText}`);
  dial.style.setProperty('--remaining', `${(remaining / timer.duration) * 100}%`);
  setText(toggle, timer.running ? '一時停止' : timer.paused ? '再開' : '開始');

  setText(completed, String(progress.count));
  setText(focused, formatFocusedTime(progress.count));
}

toggle.addEventListener('click', () => {
  const now = Date.now();
  const wasRunning = timer.running;
  update(now);
  if (wasRunning) {
    if (timer.running) {
      timer.pause(now);
    }
  } else {
    timer.start(now);
  }
  render(now);
});

reset.addEventListener('click', () => {
  const now = Date.now();
  update(now);
  timer.reset();
  render(now);
});

function tick() {
  const now = Date.now();
  update(now);
  render(now);
}

window.addEventListener('storage', (event) => {
  if (event.key === storageKey || event.key === null) {
    progress = readProgress(localDay(Date.now()));
    tick();
  }
});
document.addEventListener('visibilitychange', tick);
window.addEventListener('pageshow', (event) => {
  if (event.persisted) {
    tick();
  }
});
setInterval(tick, 200);
tick();
