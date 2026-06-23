// 무지출 스트릭 — 연속으로 충동구매를 참은(체크인한) 일수. AU 재방문 루프의 핵심.
const DAY = 86400000;

export function dayKey(ms: number): string {
  const d = new Date(ms);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function keyToTime(k: string): number {
  const [y, m, d] = k.split("-").map(Number);
  return new Date(y, m - 1, d).getTime();
}

export interface StreakInfo {
  current: number; // 현재 연속 일수
  best: number; // 역대 최고 연속
  checkedToday: boolean;
}

/**
 * 체크인 날짜 목록(YYYY-MM-DD)으로 현재/최고 스트릭 계산.
 * 오늘 체크 안 했어도 어제까지 이어졌으면 current 유지(하루 유예).
 */
export function computeStreak(checkIns: string[], now: number): StreakInfo {
  const set = new Set(checkIns);
  const todayK = dayKey(now);
  const yesterdayK = dayKey(now - DAY);
  const checkedToday = set.has(todayK);

  let curK: string | null = checkedToday ? todayK : set.has(yesterdayK) ? yesterdayK : null;
  let current = 0;
  while (curK && set.has(curK)) {
    current++;
    curK = dayKey(keyToTime(curK) - DAY);
  }

  return { current, best: Math.max(current, bestRun(set)), checkedToday };
}

function bestRun(set: Set<string>): number {
  const times = [...set].map(keyToTime).sort((a, b) => a - b);
  let best = 0;
  let run = 0;
  let prev: number | null = null;
  for (const t of times) {
    if (prev !== null && Math.round((t - prev) / DAY) === 1) run++;
    else run = 1;
    prev = t;
    if (run > best) best = run;
  }
  return best;
}
