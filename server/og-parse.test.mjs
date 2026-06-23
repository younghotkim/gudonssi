import { describe, expect, it } from "vitest";
import { cleanQuery, extractFromHtml, matchProduct, stripTags } from "./og-parse.mjs";

describe("og-parse extractor", () => {
  it("OG 메타에서 제목·가격·이미지를 뽑는다 (쿠팡류)", () => {
    const html = `
      <html><head>
        <meta property="og:title" content="삼다수 2L x 6개" />
        <meta property="og:image" content="https://img.coupangcdn.com/x.jpg" />
        <meta property="product:price:amount" content="6,980" />
        <title>쿠팡!</title>
      </head></html>`;
    const r = extractFromHtml(html, "https://www.coupang.com/vp/products/1");
    expect(r.title).toBe("삼다수 2L x 6개");
    expect(r.price).toBe(6980);
    expect(r.imageUrl).toContain("coupangcdn");
    expect(r.shop).toBe("coupang");
  });

  it("JSON-LD offers.price에서 가격을 뽑는다 (네이버/무신사류)", () => {
    const html = `
      <html><head>
        <meta property="og:title" content="나이키 운동화" />
        <script type="application/ld+json">
        {"@context":"https://schema.org","@type":"Product","name":"나이키 운동화",
         "image":["https://img/x.jpg"],"offers":{"@type":"Offer","price":"89000","priceCurrency":"KRW"}}
        </script>
      </head></html>`;
    const r = extractFromHtml(html, "https://www.musinsa.com/app/goods/1");
    expect(r.price).toBe(89000);
    expect(r.title).toBe("나이키 운동화");
    expect(r.shop).toBe("musinsa");
  });

  it("HTML 엔티티를 디코드한다", () => {
    const html = `<meta property="og:title" content="아디다스 &amp; 퓨마 &#39;콜라보&#39;" />`;
    const r = extractFromHtml(html, "https://example.com");
    expect(r.title).toBe("아디다스 & 퓨마 '콜라보'");
  });

  it("임베디드 JSON에서 할인가 우선 추출 (네이버 __PRELOADED_STATE__류)", () => {
    const html = `
      <meta property="og:title" content="스마트스토어 셔츠" />
      <script>window.__PRELOADED_STATE__ = {"product":{"salePrice":59000,"discountedSalePrice":47200,"stock":12}}</script>`;
    const r = extractFromHtml(html, "https://smartstore.naver.com/x/products/1");
    // 정가(59000)보다 할인가(47200)를 우선
    expect(r.price).toBe(47200);
    expect(r.shop).toBe("naver");
  });

  it("HTML 텍스트 가격(올영류 data-qa)에서 추출", () => {
    const html = `<meta property="og:title" content="시카 크림"/>
      <span class="GoodsDetailInfo_price__x" data-qa-name="text-product-discount-price"><span>29,000</span><span class="unit">원</span></span>`;
    const r = extractFromHtml(html, "https://www.oliveyoung.co.kr/store/goods/getGoodsDetail.do?goodsNo=A1");
    expect(r.price).toBe(29000);
    expect(r.shop).toBe("oliveyoung");
  });

  it("비상식적 숫자는 가격으로 인정하지 않는다", () => {
    const html = `<script>{"price":12}</script><meta property="og:title" content="x"/>`;
    const r = extractFromHtml(html, "https://example.com");
    expect(r.price).toBeNull(); // 12원은 plausiblePrice 범위 밖
  });

  it("가격을 못 찾으면 price=null (폴백 신호)", () => {
    const html = `<meta property="og:title" content="가격없음 상품" />`;
    const r = extractFromHtml(html, "https://example.com");
    expect(r.price).toBeNull();
    expect(r.title).toBe("가격없음 상품");
  });
});

describe("naver fuzzy match", () => {
  it("cleanQuery: 괄호/노이즈/태그 제거 + 앞 8토큰", () => {
    const q = cleanQuery("글랙(GLACK) GHP001 카밋 나일론 쇼츠 (BLUE) - 사이즈 & 후기 | 무신사");
    expect(q).not.toMatch(/[()[\]|]/);
    expect(q.toLowerCase()).toContain("ghp001");
    expect(q.split(" ").length).toBeLessThanOrEqual(8);
  });

  it("stripTags: <b> 태그·엔티티 제거", () => {
    expect(stripTags("나이키 <b>운동화</b> &amp; 양말").replace(/\s+/g, " ").trim()).toBe(
      "나이키 운동화 양말",
    );
  });

  it("matchProduct: 토큰 유사도로 베스트 후보 선택", () => {
    const items = [
      { title: "전혀 다른 무선 청소기", lprice: "199000" },
      { title: "글랙 GHP001 카밋 나일론 쇼츠 블루", lprice: "14700" },
      { title: "글랙 반바지 블랙", lprice: "12000" },
    ];
    const m = matchProduct("글랙 GHP001 카밋 나일론 쇼츠 블루", items);
    expect(m?.item.lprice).toBe("14700");
    expect(m?.score).toBeGreaterThan(0.34);
  });

  it("matchProduct: 후보 없음/빈 입력 → null", () => {
    expect(matchProduct("", [])).toBeNull();
    expect(matchProduct("아무거나", [])).toBeNull();
  });
});
