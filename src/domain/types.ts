// 그돈씨 도메인 타입 — 충동구매 숙려(soft cooldown) 모델의 핵심 데이터 구조

/** 지원하는 쇼핑몰 식별자 */
export type Shop =
  | "coupang"
  | "naver"
  | "musinsa"
  | "oliveyoung"
  | "29cm"
  | "kurly"
  | "gmarket"
  | "11st"
  | "aliexpress"
  | "unknown";

/** 고민함 아이템의 상태 (soft cooldown 상태머신) */
export type WishStatus =
  | "thinking" // 24시간 숙려 중
  | "ready" // 숙려 끝남, 결정 대기
  | "resisted" // 안 사기로 함 → 절약 적립
  | "bought"; // 그래도 사기로 함 → 원래몰 딥링크

/** 상품 정보 (URL 파서가 채워줌). price 0 = 못 찾음 → 수기 입력 유도 */
export interface ProductInfo {
  url: string;
  shop: Shop;
  title: string;
  price: number; // KRW, 정수. 0이면 미확인
  imageUrl?: string;
  /** 네이버 유사상품 최저가 등 추정값일 때 true (정확가 아님) */
  approx?: boolean;
}

/** 고민함에 담긴 한 건 */
export interface WishItem extends ProductInfo {
  id: string;
  createdAt: number; // epoch ms
  cooldownEndsAt: number; // epoch ms
  status: WishStatus;
  decidedAt?: number; // resisted/bought 확정 시각
  updatedAt?: number; // 마지막 변경 시각 (서버 동기화 LWW 병합용)
}

/** "이 돈이면 커피 N잔" 환산 한 줄 */
export interface ConversionResult {
  id: string;
  label: string;
  /** 라인 아이콘 이름 (components/icons 의 IconName) */
  icon: string;
  count: number;
  unit: string;
  /** "커피 18잔" 같은 표시 문자열 (공유 메시지용) */
  text: string;
}
