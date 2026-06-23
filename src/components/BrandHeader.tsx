// 그돈씨 브랜드 헤더 — MZ 감성. 데드팬 동전 마스코트 + 포인트 워드마크 + 스티커 태그라인.

/** "그돈씨" 마스코트: 만원권 그린 칩 위 무표정의 동전 캐릭터 */
function BrandLogo({ size = 46 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 46 46" fill="none" aria-hidden="true">
      <rect width="46" height="46" rx="15" fill="#15A06A" />
      <rect width="46" height="46" rx="15" fill="url(#gd-shine)" />
      <circle cx="23" cy="22" r="12.5" fill="#fff" />
      {/* 무표정 눈 */}
      <circle cx="18.6" cy="21" r="1.9" fill="#191F28" />
      <circle cx="27.4" cy="21" r="1.9" fill="#191F28" />
      {/* 데드팬 입 */}
      <path d="M19.6 26.4h6.8" stroke="#191F28" strokeWidth="1.8" strokeLinecap="round" />
      <defs>
        <linearGradient id="gd-shine" x1="0" y1="0" x2="0" y2="46" gradientUnits="userSpaceOnUse">
          <stop stopColor="#fff" stopOpacity="0.22" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export function BrandHeader() {
  return (
    <header className="gd-brand">
      <BrandLogo />
      <div>
        <h1 className="gd-brand__name">
          그<i>돈</i>씨
        </h1>
        <span className="gd-brand__tag">텅장 방지단</span>
      </div>
    </header>
  );
}
