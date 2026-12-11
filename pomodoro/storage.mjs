export const storageKey = 'pomodoro.dailyProgress';

function isStoredDay(day) {
  const match = typeof day === 'string' && /^(-?\d{1,6})-(\d{1,2})-(\d{1,2})$/.exec(day);
  if (!match) {
    return false;
  }
  const [year, month, date] = match.slice(1).map(Number);
  const calendarDay = new Date(0);
  calendarDay.setUTCFullYear(year, month - 1, date);
  return day === `${calendarDay.getUTCFullYear()}-${calendarDay.getUTCMonth() + 1}-${calendarDay.getUTCDate()}`;
}

export function loadProgress(storage, day) {
  const raw = storage.getItem(storageKey);
  if (raw === null) {
    return { day, count: 0 };
  }
  const stored = JSON.parse(raw);
  if (stored === null || !isStoredDay(stored.day) || !Number.isSafeInteger(stored.count) || stored.count < 0) {
    throw new Error('保存された進捗の形式が無効です。');
  }
  return stored.day === day ? stored : { day, count: 0 };
}

export function storeProgress(storage, progress) {
  storage.setItem(storageKey, JSON.stringify(progress));
}
