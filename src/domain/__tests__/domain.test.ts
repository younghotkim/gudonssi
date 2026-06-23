import { describe, expect, it } from "vitest";
import { commaize, formatRemaining, won, wonKorean } from "../format";
import { convert } from "../conversion";
import { COOLDOWN_MS, cooldownEndsAt, effectiveStatus, isCooldownOver, progress, remainingMs } from "../cooldown";
import { detectShop, extractFirstUrl, isValidHttpUrl, normalizeShoppingUrl, shopLabel } from "../url";
import { biggestMilestone, resistedCount, resistedThisMonth, totalResisted } from "../savings";
import type { WishItem } from "../types";

describe("format", () => {
  it("commaize", () => {
    expect(commaize(0)).toBe("0");
    expect(commaize(1000)).toBe("1,000");
    expect(commaize(1234567)).toBe("1,234,567");
    expect(commaize(-89000)).toBe("-89,000");
  });
  it("won / wonKorean", () => {
    expect(won(89000)).toBe("89,000원");
    expect(wonKorean(89000)).toBe("8만 9,000원");
    expect(wonKorean(120000)).toBe("12만원");
    expect(wonKorean(900)).toBe("900원");
  });
  it("formatRemaining", () => {
    expect(formatRemaining(0)).toBe("방지 완료");
    expect(formatRemaining(23 * 3600_000 + 12 * 60_000)).toBe("23시간 12분");
    expect(formatRemaining(12 * 60_000)).toBe("12분");
    expect(formatRemaining(30_000)).toBe("곧 끝나요");
  });
});

describe("conversion", () => {
  it("89,000원은 와닿는 환산을 만든다", () => {
    const r = convert(89000);
    expect(r.length).toBeGreaterThan(0);
    expect(r.length).toBeLessThanOrEqual(4);
    // 모든 환산은 2개 이상 (1개짜리는 안 와닿아서 후순위)
    expect(r.every((x) => x.count >= 2)).toBe(true);
    // 수량 계산 검증: 커피 19잔 (89000/4500 = 19)
    const coffee = convert(89000, 10).find((x) => x.id === "coffee");
    expect(coffee?.count).toBe(19);
    expect(coffee?.text).toContain("커피");
  });
  it("기준가 미만/0/음수 처리", () => {
    expect(convert(0)).toEqual([]);
    expect(convert(-100)).toEqual([]);
    expect(convert(500).length).toBe(0); // 가장 싼 붕어빵(1000)도 1개 미만
  });
  it("너무 큰 수(붕어빵 수백개)는 우선순위가 밀린다", () => {
    const r = convert(50000, 4);
    expect(r[0].id).not.toBe("bungeoppang");
  });
});

describe("cooldown", () => {
  const t0 = 1_700_000_000_000;
  it("24시간 종료 시각", () => {
    expect(cooldownEndsAt(t0)).toBe(t0 + COOLDOWN_MS);
  });
  it("remaining / isOver / progress", () => {
    const end = cooldownEndsAt(t0);
    expect(remainingMs(end, t0)).toBe(COOLDOWN_MS);
    expect(remainingMs(end, end + 1000)).toBe(0);
    expect(isCooldownOver(end, t0)).toBe(false);
    expect(isCooldownOver(end, end)).toBe(true);
    expect(progress(t0, end, t0)).toBe(0);
    expect(progress(t0, end, t0 + COOLDOWN_MS / 2)).toBeCloseTo(0.5);
    expect(progress(t0, end, end + 99999)).toBe(1);
  });
  it("effectiveStatus: thinking이 시간이 지나면 ready로 승격", () => {
    const base: WishItem = {
      id: "a", url: "u", shop: "coupang", title: "t", price: 1000,
      createdAt: t0, cooldownEndsAt: cooldownEndsAt(t0), status: "thinking",
    };
    expect(effectiveStatus(base, t0 + 1000)).toBe("thinking");
    expect(effectiveStatus(base, base.cooldownEndsAt + 1)).toBe("ready");
    expect(effectiveStatus({ ...base, status: "resisted" }, base.cooldownEndsAt + 1)).toBe("resisted");
  });
});

describe("url", () => {
  it("isValidHttpUrl", () => {
    expect(isValidHttpUrl("https://coupang.com/x")).toBe(true);
    expect(isValidHttpUrl("ftp://x")).toBe(false);
    expect(isValidHttpUrl("그냥텍스트")).toBe(false);
  });
  it("detectShop", () => {
    expect(detectShop("https://www.coupang.com/vp/products/123")).toBe("coupang");
    expect(detectShop("https://smartstore.naver.com/abc/products/1")).toBe("naver");
    expect(detectShop("https://www.musinsa.com/app/goods/123")).toBe("musinsa");
    expect(detectShop("https://example.com")).toBe("unknown");
    expect(shopLabel(detectShop("https://www.coupang.com"))).toBe("쿠팡");
  });
  it("normalizeShoppingUrl: 추적 파라미터 제거", () => {
    const u = "https://www.coupang.com/vp/products/123?itemId=9&utm_source=ig&src=abc&from=home";
    const n = normalizeShoppingUrl(u);
    expect(n).toContain("itemId=9");
    expect(n).not.toContain("utm_source");
    expect(n).not.toContain("src=abc");
    expect(n).not.toContain("from=home");
  });
  it("extractFirstUrl: 공유 텍스트에서 URL만", () => {
    expect(extractFirstUrl("이거 봐 https://coupang.com/x 짱이야")).toBe("https://coupang.com/x");
    expect(extractFirstUrl("url 없음")).toBeNull();
  });
});

describe("savings", () => {
  const now = new Date(2026, 5, 17).getTime(); // 2026-06-17
  const mk = (over: Partial<WishItem>): WishItem => ({
    id: Math.random().toString(), url: "u", shop: "coupang", title: "t",
    price: 0, createdAt: now, cooldownEndsAt: now, status: "thinking", ...over,
  });
  it("totalResisted / count는 resisted만 센다", () => {
    const items = [
      mk({ price: 50000, status: "resisted", decidedAt: now }),
      mk({ price: 30000, status: "resisted", decidedAt: now }),
      mk({ price: 99999, status: "bought" }),
      mk({ price: 10000, status: "thinking" }),
    ];
    expect(totalResisted(items)).toBe(80000);
    expect(resistedCount(items)).toBe(2);
  });
  it("resistedThisMonth: 이번 달만", () => {
    const lastMonth = new Date(2026, 4, 20).getTime();
    const items = [
      mk({ price: 40000, status: "resisted", decidedAt: now }),
      mk({ price: 70000, status: "resisted", decidedAt: lastMonth, createdAt: lastMonth }),
    ];
    expect(resistedThisMonth(items, now)).toBe(40000);
  });
  it("biggestMilestone: 가장 큰(살 수 있는) 보상으로 환산", () => {
    // 432,000원이면 에어팟(350,000) 1개가 가장 큰 마일스톤
    expect(biggestMilestone(432000)?.id).toBe("airpods");
    expect(biggestMilestone(432000)?.count).toBe(1);
    // 130,000원이면 제주 왕복 항공권(120,000) 1개
    expect(biggestMilestone(130000)?.id).toBe("jeju");
    expect(biggestMilestone(3000)).toBeNull(); // 커피(4500)도 못 넘음
    expect(biggestMilestone(0)).toBeNull();
  });
});
