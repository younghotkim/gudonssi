import { describe, expect, it } from "vitest";
import { computeStreak, dayKey } from "../streak";

const DAY = 86400000;
const NOW = new Date(2026, 5, 17, 14, 0).getTime(); // 2026-06-17 14:00
const k = (offsetDays: number) => dayKey(NOW - offsetDays * DAY);

describe("streak", () => {
  it("체크인 없음 → 0", () => {
    expect(computeStreak([], NOW)).toEqual({ current: 0, best: 0, checkedToday: false });
  });

  it("오늘만 체크 → 1, checkedToday true", () => {
    expect(computeStreak([k(0)], NOW)).toMatchObject({ current: 1, best: 1, checkedToday: true });
  });

  it("오늘+어제+그제 연속 → 3", () => {
    expect(computeStreak([k(0), k(1), k(2)], NOW)).toMatchObject({ current: 3, best: 3 });
  });

  it("오늘 미체크지만 어제까지 이어짐 → 하루 유예로 current 유지", () => {
    const r = computeStreak([k(1), k(2)], NOW);
    expect(r.current).toBe(2);
    expect(r.checkedToday).toBe(false);
  });

  it("이틀 이상 비면 끊김 → current는 오늘 기준만", () => {
    const r = computeStreak([k(0), k(3), k(4)], NOW);
    expect(r.current).toBe(1); // 오늘만 연속, 3~4일 전은 끊김
    expect(r.best).toBe(2); // 과거 최고 연속(3,4일 전)
  });

  it("중복 날짜는 한 번만 카운트", () => {
    expect(computeStreak([k(0), k(0), k(1)], NOW)).toMatchObject({ current: 2, best: 2 });
  });
});
