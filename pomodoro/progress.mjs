import { workMinutes } from './timer.mjs';

export function localDay(timestamp) {
  const date = new Date(timestamp);
  return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
}

export function formatFocusedTime(count) {
  const totalMinutes = count * workMinutes;
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${hours > 0 ? `${hours}時間` : ''}${minutes}分`;
}

export function updateProgress(progress, finished, now, { read, save }) {
  const today = localDay(now);
  const current = progress.day === today ? progress : read(today);
  if (finished?.phase !== 'work') {
    return current;
  }

  const day = localDay(finished.at);
  let completedDay = current;
  if (day !== today) {
    // 保存先は1日分なので、当日の記録を過去の完了で上書きしない。
    if (current.count > 0) {
      return current;
    }
    completedDay = progress.day === day ? progress : read(day);
  }

  const updated = { day, count: completedDay.count + 1 };
  save(updated);
  return day === today ? updated : current;
}
