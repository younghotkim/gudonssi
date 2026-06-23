import { describe, expect, it } from "vitest";
import { mergeCheckIns, mergeWishItems } from "../sync";
import type { WishItem } from "../../domain/types";

const item = (id: string, over: Partial<WishItem> = {}): WishItem => ({
  id,
  url: "u",
  shop: "coupang",
  title: id,
  price: 1000,
  status: "thinking",
  createdAt: 1000,
  cooldownEndsAt: 2000,
  updatedAt: 1000,
  ...over,
});

describe("mergeWishItems (LWW)", () => {
  it("로컬이 더 최신이면 로컬 채택", () => {
    const local = [item("a", { updatedAt: 200, status: "resisted" })];
    const remote = [item("a", { updatedAt: 100, status: "thinking" })];
    const r = mergeWishItems(local, remote);
    expect(r).toHaveLength(1);
    expect(r[0].status).toBe("resisted");
  });

  it("원격이 더 최신이면 원격 채택", () => {
    const local = [item("a", { updatedAt: 100, status: "thinking" })];
    const remote = [item("a", { updatedAt: 300, status: "bought" })];
    expect(mergeWishItems(local, remote)[0].status).toBe("bought");
  });

  it("양쪽 고유 항목은 합집합", () => {
    const r = mergeWishItems([item("a")], [item("b")]);
    expect(r.map((i) => i.id).sort()).toEqual(["a", "b"]);
  });

  it("createdAt 내림차순 정렬", () => {
    const r = mergeWishItems([item("a", { createdAt: 1 })], [item("b", { createdAt: 9 })]);
    expect(r[0].id).toBe("b");
  });
});

describe("mergeCheckIns", () => {
  it("합집합 + 중복 제거 + 정렬", () => {
    expect(mergeCheckIns(["2026-06-17", "2026-06-16"], ["2026-06-16", "2026-06-15"])).toEqual([
      "2026-06-15",
      "2026-06-16",
      "2026-06-17",
    ]);
  });
});
