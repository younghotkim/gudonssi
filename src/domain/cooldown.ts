// 24시간 soft cooldown(숙려) 상태머신 — 강제 잠금이 아니라 자발적 쿨다운
import type { WishItem, WishStatus } from "./types";

export const COOLDOWN_MS = 24 * 60 * 60 * 1000;

export function cooldownEndsAt(startedAt: number): number {
  return startedAt + COOLDOWN_MS;
}

export function remainingMs(endsAt: number, now: number): number {
  return Math.max(0, endsAt - now);
}

export function isCooldownOver(endsAt: number, now: number): boolean {
  return now >= endsAt;
}

/** 0(시작)~1(완료) 진행도 */
export function progress(startedAt: number, endsAt: number, now: number): number {
  const span = endsAt - startedAt;
  if (span <= 0) return 1;
  return Math.min(1, Math.max(0, (now - startedAt) / span));
}

/**
 * 저장된 status와 현재 시각을 보고 실제 표시용 상태를 계산한다.
 * 'thinking'인데 쿨다운이 끝났으면 'ready'로 승격한다.
 */
export function effectiveStatus(item: WishItem, now: number): WishStatus {
  if (item.status === "thinking" && isCooldownOver(item.cooldownEndsAt, now)) {
    return "ready";
  }
  return item.status;
}

/** 아직 결정 안 한(고민 중 + 결정 대기) 아이템만 */
export function isOpen(status: WishStatus): boolean {
  return status === "thinking" || status === "ready";
}
