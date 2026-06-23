// 프리뷰 갤러리 — 실제 TDS 컴포넌트를 모든 핵심 상태로 렌더해 스크린샷용으로 보여준다.
// (운영 앱과 무관, 미리보기 전용 엔트리)
import { TDSMobileAITProvider } from "@toss/tds-mobile-ait";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import config from "../granite.config.ts";
import "./App.css";
import { BrandHeader } from "./components/BrandHeader";
import { ProductPreview } from "./components/ProductPreview";
import { SavingsView } from "./components/SavingsView";
import { ShareCardCanvas } from "./components/ShareCardCanvas";
import { StreakBanner } from "./components/StreakBanner";
import { WishCard } from "./components/WishCard";
import { buildItemShareCard, buildSavingsShareCard } from "./domain/actions";
import type { WishItem } from "./domain/types";

const now = Date.now();
const noop = () => {};

const sampleProduct = {
  url: "https://www.musinsa.com/products/3348473",
  shop: "musinsa" as const,
  title: "글랙(GLACK) 카밋 나일론 쇼츠 (BLUE)",
  price: 89000,
};

const thinking: WishItem = {
  id: "1",
  url: "https://www.coupang.com/vp/products/1",
  shop: "coupang",
  title: "무선 이어폰 노이즈캔슬링 블루투스 5.3",
  price: 49900,
  imageUrl: undefined,
  createdAt: now - 60 * 60 * 1000, // 1시간 전 시작
  cooldownEndsAt: now + 23 * 60 * 60 * 1000, // 23시간 남음
  status: "thinking",
};

const ready: WishItem = {
  id: "2",
  url: "https://www.musinsa.com/products/2",
  shop: "musinsa",
  title: "오버핏 후드 집업 (차콜)",
  price: 79000,
  imageUrl: undefined,
  createdAt: now - 25 * 60 * 60 * 1000,
  cooldownEndsAt: now - 60 * 1000, // 숙려 끝남 → 결정 대기
  status: "thinking",
};

const resisted: WishItem[] = [
  { ...thinking, id: "3", price: 120000, status: "resisted", decidedAt: now },
  { ...thinking, id: "4", price: 49900, status: "resisted", decidedAt: now },
  { ...thinking, id: "5", price: 38000, status: "resisted", decidedAt: now },
];

function Gallery() {
  return (
    <div className="gd-app">
      <BrandHeader />

      <SectionLabel>⓪ 무지출 스트릭 (재방문 훅)</SectionLabel>
      <StreakBanner streak={{ current: 7, best: 12, checkedToday: false }} onCheckIn={noop} />
      <StreakBanner streak={{ current: 7, best: 12, checkedToday: true }} onCheckIn={noop} />

      <SectionLabel>① URL 파싱 성공 — 자동 기입 (수정 가능)</SectionLabel>
      <ProductPreview product={{ ...sampleProduct, price: 89000 }} onStart={noop} onCancel={noop} />

      <SectionLabel>①-2 못 찾으면 — 수기 입력</SectionLabel>
      <ProductPreview
        product={{ url: "https://www.coupang.com/vp/products/1", shop: "coupang", title: "", price: 0 }}
        onStart={noop}
        onCancel={noop}
      />

      <SectionLabel>② 텅장 방지 중 (23시간 남음)</SectionLabel>
      <WishCard item={thinking} now={now} onResist={noop} onBuy={noop} onShare={noop} onRemove={noop} />

      <SectionLabel>③ 하루 지남 — 결정할 시간</SectionLabel>
      <WishCard item={ready} now={now} onResist={noop} onBuy={noop} onShare={noop} onRemove={noop} />

      <SectionLabel>④ 절약 대시보드</SectionLabel>
      <SavingsView items={resisted} now={now} onShare={noop} />

      <SectionLabel>⑤ 공유 카드 (이미지 저장/공유)</SectionLabel>
      <div style={{ display: "flex", justifyContent: "center", padding: "4px 20px 24px" }}>
        <ShareCardCanvas data={buildItemShareCard(sampleProduct)} width={300} />
      </div>
    </div>
  );
}

function SectionLabel({ children }: { children: string }) {
  return (
    <div
      style={{
        margin: "28px 20px 4px",
        fontSize: 13,
        fontWeight: 700,
        color: "var(--gd-accent)",
      }}
    >
      {children}
    </div>
  );
}

/** ?card=1 이면 공유 카드만 크게 (스크린샷 클로즈업용) */
function CardsOnly() {
  return (
    <div style={{ background: "#f2f4f6", minHeight: "100vh", padding: 24, display: "grid", gap: 24, justifyItems: "center" }}>
      <ShareCardCanvas data={buildItemShareCard(sampleProduct)} width={360} />
      <ShareCardCanvas data={buildSavingsShareCard(207900)} width={360} />
    </div>
  );
}

const onlyCard = typeof location !== "undefined" && new URLSearchParams(location.search).has("card");

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <TDSMobileAITProvider brandPrimaryColor={config.brand.primaryColor}>
      {onlyCard ? <CardsOnly /> : <Gallery />}
    </TDSMobileAITProvider>
  </StrictMode>,
);
