// URL → 상품정보. 백엔드 파서(server/og-parse.mjs)가 채우고, 못 찾으면 수기 입력으로 넘긴다.
//
// ⚠️ 클라이언트(WebView)는 CORS 때문에 쿠팡/네이버를 직접 못 읽는다 → 반드시 백엔드(VITE_PARSE_API)가 파싱.
//    백엔드 미연결 또는 가격 미확인이면 price=0 으로 돌려주고, UI가 수기 입력 폼을 띄운다.
import type { ProductInfo } from "./types";
import { detectShop, normalizeShoppingUrl } from "./url";

const API_BASE = (import.meta.env?.VITE_PARSE_API as string | undefined) ?? "";

export async function parseProduct(rawUrl: string): Promise<ProductInfo> {
  const url = normalizeShoppingUrl(rawUrl);
  const shop = detectShop(url);

  if (API_BASE) {
    try {
      const res = await fetch(`${API_BASE}/parse?url=${encodeURIComponent(url)}`);
      if (res.ok) {
        const data = (await res.json()) as Partial<ProductInfo> & { price?: number | null };
        return {
          url,
          shop: data.shop ?? shop,
          title: data.title?.trim() && data.title !== "상품" ? data.title.trim() : "",
          price: typeof data.price === "number" && data.price > 0 ? Math.round(data.price) : 0,
          imageUrl: data.imageUrl,
          approx: Boolean(data.approx),
        };
      }
    } catch {
      // 네트워크/CORS 실패 → 수기 입력으로
    }
  }

  // 백엔드 미연결 또는 실패: 빈 값으로 → UI가 수기 입력 폼을 띄움
  return { url, shop, title: "", price: 0 };
}
