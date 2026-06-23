// 화면이 호출하는 유스케이스 — 도메인 조각들을 묶는다
import { pushCheckIn, pushWish, removeRemoteWish } from "../data/sync";
import type { ShareCardData } from "../share/shareCard";
import { convert } from "./conversion";
import { cooldownEndsAt } from "./cooldown";
import { won } from "./format";
import { biggestMilestone } from "./savings";
import { checkInStore, newId, wishStore } from "./storage";
import { dayKey } from "./streak";
import type { ProductInfo, WishItem } from "./types";

/** 상품을 24시간 숙려 고민함에 담는다 */
export function startCooldown(p: ProductInfo, now: number): WishItem {
  const item: WishItem = {
    ...p,
    id: newId(),
    createdAt: now,
    cooldownEndsAt: cooldownEndsAt(now),
    status: "thinking",
    updatedAt: now,
  };
  wishStore.add(item);
  pushWish(item);
  return item;
}

/** 안 사기로 확정 → 절약 적립 + 오늘 무지출 체크인(스트릭 +) */
export function resist(id: string, now: number): WishItem[] {
  const day = dayKey(now);
  checkInStore.mark(day);
  pushCheckIn(day);
  const items = wishStore.update(id, { status: "resisted", decidedAt: now });
  syncOne(items, id);
  return items;
}

/** 오늘 무지출 체크인 (수동) → 갱신된 체크인 목록 반환 */
export function checkInToday(now: number): string[] {
  const day = dayKey(now);
  pushCheckIn(day);
  return checkInStore.mark(day);
}

/** 그래도 사기로 확정 → (호출부에서 원래몰 딥링크) */
export function buy(id: string, now: number): WishItem[] {
  const items = wishStore.update(id, { status: "bought", decidedAt: now });
  syncOne(items, id);
  return items;
}

/** 고민함에서 삭제 (로컬 + 서버) */
export function removeWish(id: string): WishItem[] {
  removeRemoteWish(id);
  return wishStore.remove(id);
}

function syncOne(items: WishItem[], id: string) {
  const it = items.find((i) => i.id === id);
  if (it) pushWish(it);
}

/** 상품 한 건의 공유 카드 문구 — "이 돈이면 …" 자랑용 */
export function buildItemShareMessage(item: ProductInfo): string {
  const lines = convert(item.price, 3).map((c) => `· ${c.text}`);
  return [
    `그돈씨가 말렸어요`,
    `${won(item.price)}짜리 안 샀더니…`,
    ...lines,
    ``,
    `충동구매는 24시간만 참아보기 — 그돈씨`,
  ].join("\n");
}

/** 누적 절약 공유 문구 */
export function buildSavingsShareMessage(amount: number): string {
  const m = biggestMilestone(amount);
  const reward = m ? `\n= ${m.text}` : "";
  return [`그돈씨로 지금까지 ${won(amount)} 아꼈어요${reward}`, ``, `나도 충동구매 참기 — 그돈씨`].join("\n");
}

/** 상품 한 건의 공유 카드 데이터 */
export function buildItemShareCard(item: ProductInfo): ShareCardData {
  return {
    lead: "이거 안 사고 아낀 돈",
    amount: item.price,
    caption: "그 돈이면",
    lines: convert(item.price, 3).map((c) => c.text),
    footer: "충동구매 24시간 참기 · 그돈씨",
  };
}

/** 누적 절약 공유 카드 데이터 */
export function buildSavingsShareCard(amount: number): ShareCardData {
  const m = biggestMilestone(amount);
  return {
    lead: "그돈씨로 지금까지 아낀 돈",
    amount,
    caption: "이 돈이면",
    lines: m ? [m.text] : convert(amount, 3).map((c) => c.text),
    footer: "텅장 방지단 · 그돈씨",
  };
}
