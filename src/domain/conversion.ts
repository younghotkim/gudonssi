// "이 돈이면 커피 N잔" 환산 엔진 — 그돈씨의 바이럴 무기 (아이콘은 components/icons)
import type { ConversionResult } from "./types";

export interface ReferenceItem {
  id: string;
  label: string;
  icon: string; // IconName
  unit: string;
  unitPrice: number; // KRW
}

/** 한국인이 체감하는 일상 소비 기준 (2026 기준 대략값) */
export const REFERENCE_ITEMS: ReferenceItem[] = [
  { id: "coffee", label: "커피", icon: "coffee", unit: "잔", unitPrice: 4500 },
  { id: "gimbap", label: "김밥", icon: "plate", unit: "줄", unitPrice: 3500 },
  { id: "ramen", label: "라면", icon: "bowl", unit: "개", unitPrice: 1500 },
  { id: "lunch", label: "점심", icon: "lunchbox", unit: "끼", unitPrice: 9000 },
  { id: "chicken", label: "치킨", icon: "utensils", unit: "마리", unitPrice: 20000 },
  { id: "movie", label: "영화", icon: "film", unit: "편", unitPrice: 15000 },
  { id: "taxi", label: "택시", icon: "car", unit: "번", unitPrice: 4800 },
  { id: "netflix", label: "넷플릭스", icon: "tv", unit: "달", unitPrice: 13500 },
  { id: "subway", label: "지하철", icon: "train", unit: "번", unitPrice: 1400 },
  { id: "snack", label: "붕어빵", icon: "cookie", unit: "개", unitPrice: 1000 },
];

/** 사람이 가장 체감하는 수량(대략 8개 안팎)에 가까울수록 좋은 환산 */
const IDEAL_COUNT = 8;

function relatabilityScore(count: number): number {
  // 1개짜리("치킨 1마리")는 와닿지 않으니 큰 페널티
  if (count < 2) return 5;
  // 이상 수량과의 로그 거리 (붕어빵 50개보다 커피 11잔을 선호)
  return Math.abs(Math.log(count) - Math.log(IDEAL_COUNT));
}

/**
 * 금액을 기준 품목들로 환산해 가장 와닿는 순서로 반환.
 * @param amount KRW
 * @param limit 반환 개수 (기본 4)
 */
export function convert(amount: number, limit = 4): ConversionResult[] {
  if (!Number.isFinite(amount) || amount <= 0) return [];

  return REFERENCE_ITEMS.map((item) => {
    const count = Math.floor(amount / item.unitPrice);
    return { item, count, score: relatabilityScore(count) };
  })
    .filter((r) => r.count >= 1)
    .sort((a, b) => a.score - b.score || b.count - a.count)
    .slice(0, limit)
    .map(({ item, count }) => ({
      id: item.id,
      label: item.label,
      icon: item.icon,
      count,
      unit: item.unit,
      text: `${item.label} ${count.toLocaleString("en-US")}${item.unit}`,
    }));
}
