// 붙여넣은 쇼핑 URL 판별·정규화 — 그돈씨의 진입점
import type { Shop } from "./types";

const SHOP_BY_HOST: Array<[RegExp, Shop]> = [
  [/(^|\.)coupang\.com$/i, "coupang"],
  [/(^|\.)(shopping\.)?naver\.com$/i, "naver"],
  [/(^|\.)smartstore\.naver\.com$/i, "naver"],
  [/(^|\.)musinsa\.com$/i, "musinsa"],
  [/(^|\.)oliveyoung\.co\.kr$/i, "oliveyoung"],
  [/(^|\.)29cm\.co\.kr$/i, "29cm"],
  [/(^|\.)kurly\.com$/i, "kurly"],
  [/(^|\.)gmarket\.co\.kr$/i, "gmarket"],
  [/(^|\.)11st\.co\.kr$/i, "11st"],
  [/(^|\.)aliexpress\.(com|us)$/i, "aliexpress"],
];

const SHOP_LABEL: Record<Shop, string> = {
  coupang: "쿠팡",
  naver: "네이버쇼핑",
  musinsa: "무신사",
  oliveyoung: "올리브영",
  "29cm": "29CM",
  kurly: "마켓컬리",
  gmarket: "G마켓",
  "11st": "11번가",
  aliexpress: "알리익스프레스",
  unknown: "쇼핑몰",
};

/** 추적용 쿼리 파라미터 (제거 대상) */
const TRACKING_PARAMS = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_term",
  "utm_content",
  "itime",
  "src",
  "spec",
  "ctag",
  "lptag",
  "wPcid",
  "wRef",
  "traceid",
  "from",
  "gad_source",
];

export function isValidHttpUrl(s: string): boolean {
  try {
    const u = new URL(s.trim());
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

export function detectShop(rawUrl: string): Shop {
  try {
    const host = new URL(rawUrl.trim()).hostname;
    for (const [re, shop] of SHOP_BY_HOST) {
      if (re.test(host)) return shop;
    }
    return "unknown";
  } catch {
    return "unknown";
  }
}

export function shopLabel(shop: Shop): string {
  return SHOP_LABEL[shop];
}

/** 추적 파라미터를 떼고 깔끔한 URL로 정규화 (딥링크/중복판별용) */
export function normalizeShoppingUrl(rawUrl: string): string {
  try {
    const u = new URL(rawUrl.trim());
    for (const p of TRACKING_PARAMS) u.searchParams.delete(p);
    u.hash = "";
    // 끝의 빈 '?' 제거
    return u.toString().replace(/\?$/, "");
  } catch {
    return rawUrl.trim();
  }
}

/** 붙여넣은 텍스트(공유 메시지 등)에서 첫 번째 URL만 추출 */
export function extractFirstUrl(text: string): string | null {
  const m = text.match(/https?:\/\/[^\s"'<>]+/i);
  return m ? m[0] : null;
}
