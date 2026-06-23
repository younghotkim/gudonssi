// 로컬 우선 + Supabase 동기화 레이어.
// - 미설정이면 전부 no-op → 앱은 localStorage로만 동작(기존과 동일).
// - 설정되면: 익명 인증으로 회원 식별, 원격↔로컬 LWW 병합, 변경 시 서버 업서트.
import { checkInStore, wishStore } from "../domain/storage";
import type { Shop, WishItem, WishStatus } from "../domain/types";
import { isSupabaseEnabled, supabase } from "./supabaseClient";

interface WishRow {
  id: string;
  url: string;
  shop: string;
  title: string;
  price: number;
  image_url: string | null;
  status: string;
  created_at: number;
  cooldown_ends_at: number;
  decided_at: number | null;
  updated_at: number;
  toss_key?: string | null;
}

function toRow(i: WishItem, uid: string, tossKey: string | null): WishRow & { user_id: string } {
  return {
    id: i.id,
    user_id: uid,
    url: i.url,
    shop: i.shop,
    title: i.title,
    price: i.price,
    image_url: i.imageUrl ?? null,
    status: i.status,
    created_at: i.createdAt,
    cooldown_ends_at: i.cooldownEndsAt,
    decided_at: i.decidedAt ?? null,
    updated_at: i.updatedAt ?? i.createdAt,
    toss_key: tossKey,
  };
}

function fromRow(r: WishRow): WishItem {
  return {
    id: r.id,
    url: r.url,
    shop: r.shop as Shop,
    title: r.title,
    price: r.price,
    imageUrl: r.image_url ?? undefined,
    status: r.status as WishStatus,
    createdAt: r.created_at,
    cooldownEndsAt: r.cooldown_ends_at,
    decidedAt: r.decided_at ?? undefined,
    updatedAt: r.updated_at,
  };
}

const stamp = (i: WishItem) => i.updatedAt ?? i.createdAt;

/** id 기준 합치고, 충돌 시 updatedAt 큰 쪽(LWW) 채택 — 순수, 테스트 가능 */
export function mergeWishItems(local: WishItem[], remote: WishItem[]): WishItem[] {
  const map = new Map<string, WishItem>();
  for (const i of remote) map.set(i.id, i);
  for (const i of local) {
    const prev = map.get(i.id);
    if (!prev || stamp(i) >= stamp(prev)) map.set(i.id, i);
  }
  return [...map.values()].sort((a, b) => b.createdAt - a.createdAt);
}

/** 날짜 합집합 — 순수, 테스트 가능 */
export function mergeCheckIns(local: string[], remote: string[]): string[] {
  return [...new Set([...local, ...remote])].sort();
}

// ── 내부: 세션/식별 ───────────────────────────────────────────────
let tossKeyCache: string | null = null;

async function getTossKey(): Promise<string | null> {
  if (tossKeyCache !== null) return tossKeyCache;
  try {
    const mod: any = await import("@apps-in-toss/web-framework");
    if (typeof mod.getAnonymousKey === "function") {
      const k = await mod.getAnonymousKey();
      tossKeyCache = typeof k === "string" ? k : (k?.key ?? k?.userKey ?? null);
      return tossKeyCache;
    }
  } catch {
    /* 토스 런타임 아님 */
  }
  tossKeyCache = null;
  return null;
}

async function ensureUid(): Promise<string | null> {
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  let session = data.session;
  if (!session) {
    const r = await supabase.auth.signInAnonymously();
    session = r.data.session;
  }
  return session?.user?.id ?? null;
}

// ── 공개 API ─────────────────────────────────────────────────────

/** 앱 시작 시 1회: 원격을 당겨 로컬과 병합하고 서버에 union 업서트. 미설정이면 null. */
export async function initSync(): Promise<{ items: WishItem[]; checkIns: string[] } | null> {
  if (!isSupabaseEnabled || !supabase) return null;
  try {
    const uid = await ensureUid();
    if (!uid) return null;
    const tossKey = await getTossKey();

    const [w, c] = await Promise.all([
      supabase.from("wish_items").select("*"),
      supabase.from("check_ins").select("day"),
    ]);
    const remoteItems = ((w.data as WishRow[]) ?? []).map(fromRow);
    const remoteCheckIns = ((c.data as { day: string }[]) ?? []).map((r) => r.day);

    const items = mergeWishItems(wishStore.all(), remoteItems);
    const checkIns = mergeCheckIns(checkInStore.all(), remoteCheckIns);

    wishStore.replaceAll(items);
    checkInStore.replaceAll(checkIns);

    // 병합 결과를 서버에 올림(첫 동기화 시 로컬 데이터 보존)
    if (items.length) {
      await supabase.from("wish_items").upsert(items.map((i) => toRow(i, uid, tossKey)));
    }
    if (checkIns.length) {
      await supabase.from("check_ins").upsert(checkIns.map((day) => ({ user_id: uid, day })));
    }
    return { items, checkIns };
  } catch {
    return null;
  }
}

/** 변경된 아이템 1건 업서트 (fire-and-forget) */
export function pushWish(item: WishItem): void {
  if (!supabase) return;
  void (async () => {
    try {
      const uid = await ensureUid();
      if (!uid) return;
      await supabase.from("wish_items").upsert(toRow(item, uid, await getTossKey()));
    } catch {
      /* 오프라인/실패 무시 — 로컬은 이미 반영됨 */
    }
  })();
}

export function removeRemoteWish(id: string): void {
  if (!supabase) return;
  void supabase
    .from("wish_items")
    .delete()
    .eq("id", id)
    .then(() => {});
}

export function pushCheckIn(day: string): void {
  if (!supabase) return;
  void (async () => {
    try {
      const uid = await ensureUid();
      if (!uid) return;
      await supabase.from("check_ins").upsert({ user_id: uid, day });
    } catch {
      /* noop */
    }
  })();
}
