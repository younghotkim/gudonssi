// 누적 절약 대시보드 계산 — "이번 달 참은 돈 = 제주 왕복 항공권"
import type { ConversionResult, WishItem } from "./types";

/** "참아서 아낀 돈"을 큰 보상으로 환산하는 마일스톤 */
interface Milestone {
  id: string;
  label: string;
  icon: string;
  price: number;
}

const MILESTONES: Milestone[] = [
  { id: "coffee", label: "커피", icon: "coffee", price: 4500 },
  { id: "dinner", label: "근사한 저녁", icon: "utensils", price: 50000 },
  { id: "transit", label: "한 달 교통비", icon: "train", price: 70000 },
  { id: "jeju", label: "제주 왕복 항공권", icon: "plane", price: 120000 },
  { id: "concert", label: "콘서트 티켓", icon: "ticket", price: 150000 },
  { id: "airpods", label: "에어팟", icon: "headphones", price: 350000 },
  { id: "trip", label: "일본 여행", icon: "suitcase", price: 700000 },
];

const startOfMonth = (now: number): number => {
  const d = new Date(now);
  return new Date(d.getFullYear(), d.getMonth(), 1).getTime();
};

/** 안 사기로 한(resisted) 전체 절약액 합 */
export function totalResisted(items: WishItem[]): number {
  return items
    .filter((i) => i.status === "resisted")
    .reduce((sum, i) => sum + i.price, 0);
}

/** 이번 달 절약액 */
export function resistedThisMonth(items: WishItem[], now: number): number {
  const from = startOfMonth(now);
  return items
    .filter((i) => i.status === "resisted" && (i.decidedAt ?? i.createdAt) >= from)
    .reduce((sum, i) => sum + i.price, 0);
}

/** 참은 횟수 */
export function resistedCount(items: WishItem[]): number {
  return items.filter((i) => i.status === "resisted").length;
}

/**
 * 절약 금액을 "가장 큰, 그래도 1개 이상 가능한" 마일스톤으로 환산.
 * 예) 432,000원 -> "에어팟 1개"
 */
export function biggestMilestone(amount: number): ConversionResult | null {
  if (amount <= 0) return null;
  const affordable = MILESTONES.filter((m) => amount >= m.price);
  // 가장 작은 마일스톤(커피)도 못 넘으면 아직 환산할 보상이 없음
  if (affordable.length === 0) return null;
  const m = affordable[affordable.length - 1];
  const count = Math.floor(amount / m.price);
  return {
    id: m.id,
    label: m.label,
    icon: m.icon,
    count,
    unit: "개",
    text: `${m.label} ${count}개`,
  };
}
