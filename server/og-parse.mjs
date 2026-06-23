// 그돈씨 상품 파서 백엔드 (Node, 의존성 0)
//
// 왜 백엔드인가: 클라이언트(WebView)에서 쿠팡/네이버를 직접 fetch하면 CORS로 막힌다.
// 서버가 대신 HTML을 받아 가격·제목·이미지를 추출한다. 추출 전략은 3단계:
//   1) 정적 HTML  — OG / JSON-LD / 임베디드 JSON (빠르고 무료, 무신사·네이버 등)
//   2) 헤드리스 렌더 — JS로 가격을 그리는 쇼핑몰(쿠팡 등)은 설치된 Chrome으로 실제 렌더 후 추출
//
//   서버:  node server/og-parse.mjs                  (GET :8787/parse?url=...)
//   CLI :  node server/og-parse.mjs <url> [--no-render]
//
// 운영 배포: 1단계만 쓰면 일반 HTTPS 서버로 충분. 헤드리스까지 쓰려면 Chrome이 있는
// 환경(Cloud Run + chromium 버킷, 또는 외부 스크래핑 API)이 필요하다.

import { createServer } from "node:http";
import { realpathSync, existsSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { execFile } from "node:child_process";

const UA_MOBILE =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1";
const UA_DESKTOP =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";

const SHOP_BY_HOST = [
  [/coupang\.com$/i, "coupang"],
  [/naver\.com$/i, "naver"],
  [/musinsa\.com$/i, "musinsa"],
  [/oliveyoung\.co\.kr$/i, "oliveyoung"],
  [/29cm\.co\.kr$/i, "29cm"],
  [/kurly\.com$/i, "kurly"],
  [/gmarket\.co\.kr$/i, "gmarket"],
  [/11st\.co\.kr$/i, "11st"],
  [/aliexpress\.(com|us)$/i, "aliexpress"],
];

function detectShop(url) {
  try {
    const host = new URL(url).hostname;
    for (const [re, shop] of SHOP_BY_HOST) if (re.test(host)) return shop;
  } catch {}
  return "unknown";
}

function metaContent(html, attrs) {
  for (const a of attrs) {
    const re = new RegExp(
      `<meta[^>]+(?:property|name|itemprop)=["']${a.replace(/[:]/g, "\\$&")}["'][^>]*>`,
      "i",
    );
    const tag = html.match(re)?.[0];
    if (tag) {
      const c = tag.match(/content=["']([^"']*)["']/i)?.[1];
      if (c) return decodeEntities(c.trim());
    }
  }
  return undefined;
}

function firstNumber(s) {
  if (s == null) return undefined;
  const digits = String(s).replace(/[^\d]/g, "");
  if (!digits) return undefined;
  const n = parseInt(digits, 10);
  return Number.isFinite(n) ? n : undefined;
}

/** 가격으로 그럴듯한 범위인지 (100원 ~ 2천만원) */
function plausiblePrice(n) {
  return typeof n === "number" && n >= 100 && n <= 20_000_000;
}

function fromJsonLd(html) {
  const blocks = [...html.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)];
  for (const b of blocks) {
    try {
      const json = JSON.parse(b[1].trim());
      const nodes = Array.isArray(json) ? json : (json["@graph"] ?? [json]);
      for (const node of nodes) {
        const offers = node?.offers;
        const offer = Array.isArray(offers) ? offers[0] : offers;
        const price = firstNumber(offer?.price ?? offer?.lowPrice);
        if (plausiblePrice(price)) {
          return {
            title: typeof node?.name === "string" ? node.name : undefined,
            price,
            image: pickImage(node?.image),
          };
        }
      }
    } catch {}
  }
  return undefined;
}

/** 임베디드 JSON(__PRELOADED_STATE__, __NEXT_DATA__, 인라인 상태)에서 할인가 우선 추출 */
function extractEmbedded(html) {
  // 할인가 → 정가 순으로 우선순위. 첫 plausible 매치 사용.
  const keys = [
    "discountedSalePrice",
    "couponDiscountedPrice",
    "finalPrice",
    "salePrice",
    "dealPrice",
    "lastPrice",
    "sellPrice",
    "lowPrice",
    "price",
  ];
  for (const k of keys) {
    const re = new RegExp(`"${k}"\\s*:\\s*"?(\\d{3,9})"?`, "g");
    let m;
    while ((m = re.exec(html)) !== null) {
      const n = parseInt(m[1], 10);
      if (plausiblePrice(n)) return { price: n };
    }
  }
  return undefined;
}

/** JSON이 아니라 HTML 텍스트로 가격을 그리는 쇼핑몰(올리브영 등 Next.js)용 추출기 */
function fromPriceText(html) {
  // 1) data-qa 컨벤션의 판매/할인가 (올영류)
  const qa = html.match(
    /data-qa-name="text-product-(?:discount-)?price"[^>]*>\s*(?:<[^>]*>\s*)?([\d,]{3,})/i,
  );
  if (qa) {
    const n = firstNumber(qa[1]);
    if (plausiblePrice(n)) return n;
  }
  // 2) class에 price가 든 엘리먼트 안의 "N,NNN원" (혜택/포인트/배송 등은 제외)
  const re = /class="([^"]*price[^"]*)"[^>]*>\s*(?:<[^>]*>\s*)?([\d,]{3,})\s*(?:<[^>]*>\s*)?원/gi;
  let m;
  while ((m = re.exec(html)) !== null) {
    if (/(benefit|point|skeleton|popup|coupon|delivery|ship|reward|mileage)/i.test(m[1])) continue;
    const n = firstNumber(m[2]);
    if (plausiblePrice(n)) return n;
  }
  return undefined;
}

function pickImage(image) {
  if (!image) return undefined;
  if (typeof image === "string") return image;
  if (Array.isArray(image)) return typeof image[0] === "string" ? image[0] : image[0]?.url;
  return image.url;
}

function decodeEntities(s) {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d));
}

// ── 네이버 쇼핑 검색 폴백 (제목 → 키워드 검색 → 퍼지매칭 최저가) ───────────
const NAVER_ID = process.env.NAVER_CLIENT_ID;
const NAVER_SECRET = process.env.NAVER_CLIENT_SECRET;
export const hasNaver = () => Boolean(NAVER_ID && NAVER_SECRET);

const NOISE =
  /(정품|무료배송|무료|단독|기획|세트|증정|사은품|할인|특가|이벤트|국내배송|당일발송|오늘출발|최저가|official)/gi;

export function stripTags(s) {
  return String(s ?? "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&[a-z#0-9]+;/gi, " ");
}

/** 상품 제목 → 네이버 검색어로 정규화 (괄호/기호/노이즈 제거, 앞 8토큰) */
export function cleanQuery(title) {
  return stripTags(title)
    .replace(/[[\](){}|*]/g, " ")
    .replace(/[-_/]+/g, " ")
    .replace(NOISE, " ")
    .replace(/\s*[·•]\s*/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .split(" ")
    .slice(0, 8)
    .join(" ");
}

function tokenize(s) {
  return stripTags(s)
    .toLowerCase()
    .replace(NOISE, " ")
    .replace(/[^0-9a-z가-힣]+/g, " ")
    .split(" ")
    .filter((t) => t.length >= 2 || /^\d+$/.test(t));
}

/** 쿼리 제목과 후보 리스트의 토큰 자카드 유사도로 베스트 매칭 (순수, 테스트 가능) */
export function matchProduct(queryTitle, items) {
  const q = new Set(tokenize(queryTitle));
  if (q.size === 0 || !Array.isArray(items)) return null;
  let best = null;
  let bestScore = 0;
  for (const it of items) {
    const c = new Set(tokenize(it.title));
    if (c.size === 0) continue;
    let inter = 0;
    for (const t of q) if (c.has(t)) inter++;
    const union = q.size + c.size - inter;
    const score = union ? inter / union : 0;
    if (score > bestScore) {
      bestScore = score;
      best = it;
    }
  }
  return best ? { item: best, score: Number(bestScore.toFixed(3)) } : null;
}

/** 네이버 쇼핑 검색 호출 → items[] */
export async function searchNaver(query) {
  if (!hasNaver() || !query) return [];
  const res = await fetch(
    `https://openapi.naver.com/v1/search/shop.json?display=20&sort=sim&query=${encodeURIComponent(query)}`,
    {
      headers: { "X-Naver-Client-Id": NAVER_ID, "X-Naver-Client-Secret": NAVER_SECRET },
      signal: AbortSignal.timeout(8000),
    },
  );
  if (!res.ok) throw new Error(`naver ${res.status}`);
  const json = await res.json();
  return Array.isArray(json.items) ? json.items : [];
}

export async function fetchHtml(url, { mobile = true } = {}) {
  const origin = (() => {
    try {
      return new URL(url).origin;
    } catch {
      return undefined;
    }
  })();
  const res = await fetch(url, {
    redirect: "follow",
    headers: {
      "User-Agent": mobile ? UA_MOBILE : UA_DESKTOP,
      Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
      "Accept-Language": "ko-KR,ko;q=0.9,en;q=0.8",
      "Upgrade-Insecure-Requests": "1",
      ...(origin ? { Referer: origin + "/" } : {}),
    },
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return await res.text();
}

/** 순수 추출기: HTML 문자열 → 상품정보 (네트워크 없음, 단위테스트 가능) */
export function extractFromHtml(html, url) {
  const ld = fromJsonLd(html);
  const emb = extractEmbedded(html);

  const title =
    metaContent(html, ["og:title", "twitter:title"]) ??
    ld?.title ??
    html.match(/<title[^>]*>([^<]+)<\/title>/i)?.[1]?.trim();

  const metaPrice = firstNumber(metaContent(html, ["product:price:amount", "og:price:amount", "price"]));
  const price = [metaPrice, ld?.price, emb?.price, fromPriceText(html)].find(plausiblePrice) ?? null;

  const imageUrl = metaContent(html, ["og:image", "twitter:image"]) ?? ld?.image;

  return { url, shop: detectShop(url), title: title || "상품", price, imageUrl };
}

// ── 헤드리스 렌더 폴백 (JS로 가격 그리는 쇼핑몰) ───────────────────────────
function findChrome() {
  const candidates = [
    process.env.GD_CHROME,
    "/usr/bin/google-chrome",
    "/usr/bin/google-chrome-stable",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  ].filter(Boolean);
  return candidates.find((p) => existsSync(p)) ?? null;
}

function renderWithChrome(url, chromePath) {
  return new Promise((resolve) => {
    execFile(
      chromePath,
      [
        "--headless=new",
        "--disable-gpu",
        "--no-sandbox",
        "--hide-scrollbars",
        "--disable-dev-shm-usage",
        `--user-agent=${UA_DESKTOP}`,
        "--virtual-time-budget=9000",
        "--dump-dom",
        url,
      ],
      { maxBuffer: 32 * 1024 * 1024, timeout: 25000 },
      (err, stdout) => resolve(err ? null : stdout),
    );
  });
}

/**
 * URL → 상품정보. 정적 추출 후 가격이 없으면 헤드리스 렌더로 재시도.
 * @param {string} url
 * @param {{headless?: boolean}} opts
 */
export async function parseProduct(url, opts = {}) {
  const headless = opts.headless !== false;
  const shop = detectShop(url);

  let info = { url, shop, title: "상품", price: null, imageUrl: undefined };
  let staticOk = false;
  try {
    const html = await fetchHtml(url, { mobile: true });
    info = extractFromHtml(html, url);
    staticOk = true;
  } catch {
    /* 403/네트워크 → 헤드리스로 폴백 */
  }

  if (info.price == null && headless) {
    const chrome = findChrome();
    if (chrome) {
      const rendered = await renderWithChrome(url, chrome);
      if (rendered) {
        const r2 = extractFromHtml(rendered, url);
        // 정적에서 못 얻은 값만 채운다
        info = {
          url,
          shop,
          title: info.title !== "상품" ? info.title : r2.title,
          price: info.price ?? r2.price,
          imageUrl: info.imageUrl ?? r2.imageUrl,
          via: staticOk ? "static+headless" : "headless",
        };
      }
    }
  } else if (staticOk) {
    info.via = "static";
  }

  // 네이버 쇼핑 검색 폴백: 페이지에서 가격을 못 얻었지만 제목은 있으면, 제목으로 검색해 최저가 추정
  const MATCH_THRESHOLD = 0.34;
  if (info.price == null && hasNaver()) {
    const title = info.title;
    const usable = title && title !== "상품" && !/access denied|forbidden|error|404|차단/i.test(title);
    if (usable) {
      try {
        const q = cleanQuery(title);
        const m = matchProduct(q, await searchNaver(q));
        const p = m && m.score >= MATCH_THRESHOLD ? firstNumber(m.item.lprice) : undefined;
        if (plausiblePrice(p)) {
          info.price = p;
          info.imageUrl = info.imageUrl ?? m.item.image;
          info.via = (info.via ? info.via + "+" : "") + "naver";
          info.matched = {
            title: stripTags(m.item.title).trim(),
            score: m.score,
            mall: m.item.mallName,
            link: m.item.link,
          };
          info.approx = true; // 유사상품 최저가(정확가 아님) 표시용
        }
      } catch {
        /* 네이버 실패 무시 */
      }
    }
  }

  return info;
}

// 직접 실행될 때만 CLI/서버 구동 (import 시에는 실행 안 함 → 테스트 안전)
const isMain = (() => {
  try {
    return process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href;
  } catch {
    return false;
  }
})();

const arg = process.argv[2];
const noRender = process.argv.includes("--no-render");

if (isMain && arg && /^https?:\/\//.test(arg)) {
  parseProduct(arg, { headless: !noRender })
    .then((r) => {
      console.log(JSON.stringify(r, null, 2));
      process.exit(0);
    })
    .catch((e) => {
      console.error("parse error:", e.message);
      process.exit(1);
    });
} else if (isMain && (arg === "--serve" || arg === undefined)) {
  const PORT = process.env.PORT || 8787;
  createServer(async (req, res) => {
    res.setHeader("Access-Control-Allow-Origin", "*");
    const u = new URL(req.url, `http://localhost:${PORT}`);
    if (u.pathname === "/" || u.pathname === "/health") {
      res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("그돈씨 parser ok");
      return;
    }
    if (u.pathname !== "/parse") {
      res.writeHead(404).end("not found");
      return;
    }
    const target = u.searchParams.get("url");
    if (!target) {
      res.writeHead(400).end('{"error":"url required"}');
      return;
    }
    try {
      const data = await parseProduct(target, { headless: u.searchParams.get("render") !== "0" });
      res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
      res.end(JSON.stringify(data));
    } catch (e) {
      res.writeHead(502, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: e.message }));
    }
  }).listen(PORT, () => console.log(`그돈씨 parser on :${PORT}`));
}
