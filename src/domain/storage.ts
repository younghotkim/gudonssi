// 고민함 영속화 — MVP는 localStorage. (운영 단계에선 토스 로그인 + 서버로 교체)
import type { WishItem } from "./types";

const KEY = "gudonssi:wishlist:v1";

function read(): WishItem[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as WishItem[]) : [];
  } catch {
    return [];
  }
}

function write(items: WishItem[]): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(items));
  } catch {
    // 저장 실패는 조용히 무시 (사파리 프라이빗 모드 등)
  }
}

export function newId(): string {
  try {
    if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
      return crypto.randomUUID();
    }
  } catch {
    /* noop */
  }
  return `w_${Date.now().toString(36)}_${Math.floor(Math.random() * 1e6).toString(36)}`;
}

// 무지출 스트릭 체크인 날짜(YYYY-MM-DD) 저장
const CHECKIN_KEY = "gudonssi:checkins:v1";

export const checkInStore = {
  all(): string[] {
    try {
      const raw = localStorage.getItem(CHECKIN_KEY);
      const a = raw ? JSON.parse(raw) : [];
      return Array.isArray(a) ? a : [];
    } catch {
      return [];
    }
  },
  mark(dateStr: string): string[] {
    const a = this.all();
    if (!a.includes(dateStr)) {
      a.push(dateStr);
      try {
        localStorage.setItem(CHECKIN_KEY, JSON.stringify(a));
      } catch {
        /* noop */
      }
    }
    return this.all();
  },
  replaceAll(dates: string[]): string[] {
    try {
      localStorage.setItem(CHECKIN_KEY, JSON.stringify([...new Set(dates)]));
    } catch {
      /* noop */
    }
    return this.all();
  },
};

export const wishStore = {
  all(): WishItem[] {
    return read().sort((a, b) => b.createdAt - a.createdAt);
  },
  add(item: WishItem): WishItem[] {
    const items = read();
    items.push({ ...item, updatedAt: item.updatedAt ?? Date.now() });
    write(items);
    return this.all();
  },
  update(id: string, patch: Partial<WishItem>): WishItem[] {
    const items = read().map((i) => (i.id === id ? { ...i, ...patch, updatedAt: Date.now() } : i));
    write(items);
    return this.all();
  },
  remove(id: string): WishItem[] {
    write(read().filter((i) => i.id !== id));
    return this.all();
  },
  replaceAll(items: WishItem[]): WishItem[] {
    write(items);
    return this.all();
  },
};
