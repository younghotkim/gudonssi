# 그돈씨 (gudonssi)

> 충동구매를 24시간 말려주는 앱인토스 미니앱.
> 사고 싶은 상품 링크를 붙여넣으면 가격을 **"이 돈이면 ☕커피 N잔"** 으로 환산해 보여주고,
> **24시간 숙려(soft cooldown)** 를 건 뒤 그래도 사고 싶으면 원래 쇼핑몰로 보내준다.
> 안 사면 절약액이 쌓인다. (앱인토스 6월 바이브코딩 챌린지 출품작)

## 빠른 시작

```bash
pnpm install
pnpm dev            # granite dev → 토스 샌드박스 앱에서 QR로 미리보기 (TDS는 일반 브라우저 렌더 X)
pnpm exec vitest run   # 도메인 로직 + URL 파서 단위테스트 (20개)
pnpm exec vite build   # 웹 번들 검증 (실제 출품은 `pnpm build` = ait build → .ait)
```

상품 파서 백엔드(로컬):

```bash
node server/og-parse.mjs https://www.musinsa.com/products/3348473   # 한 건 파싱 (검증용)
node server/og-parse.mjs                                            # GET :8787/parse?url=... 서버
```

프론트가 파서를 쓰게 하려면 `.env`에 `VITE_PARSE_API=https://<배포된 파서>` 를 넣는다. 없으면 데모용 mock으로 폴백한다.

## 구조

```
src/domain/        ← 순수 로직 (테스트로 증명됨, UI/SDK 비의존)
  conversion.ts      "이 돈이면…" 환산 엔진
  cooldown.ts        24시간 soft cooldown 상태머신
  savings.ts         누적 절약 + 마일스톤 환산
  url.ts             쇼핑몰 판별 / URL 정규화
  format.ts          금액·시간 포매팅
  product.ts         URL→상품정보 (백엔드 파서 또는 mock)
  storage.ts         고민함 localStorage 영속화
  platform.ts        토스 브릿지(openURL/share) 안전 래퍼
  actions.ts         화면이 호출하는 유스케이스
src/components/    ← TDS 기반 UI (샌드박스에서 렌더)
src/App.tsx        ← 홈(고민함) / 절약 탭
server/og-parse.mjs ← 상품 파서 백엔드 (의존성 0, OG/JSON-LD 추출)
```

## 상품 파서 (다단계 전략 + 검증 결과)

`server/og-parse.mjs`는 가격을 찾을 때까지 단계적으로 시도한다:
1. **정적 HTML** — OG 메타 → JSON-LD(offers.price) → 임베디드 JSON(`salePrice` 등 할인가 우선) → HTML 텍스트(`data-qa` 가격/`class*=price`)
2. **헤드리스 렌더 폴백** — 1단계로 가격을 못 얻으면 설치된 Chrome(`--dump-dom`)으로 JS 실행 후 재추출 (403 우회 + JS렌더 대응)
3. **네이버 쇼핑 검색 폴백** — 그래도 가격이 없고 제목이 있으면, 제목을 정규화해 네이버 쇼핑검색 API로 검색 → 토큰 자카드 유사도로 퍼지매칭 → 임계값(0.34) 이상이면 최저가 채택. 정확가가 아니라 **유사상품 최저가**이므로 응답에 `approx: true`, `matched`(점수·판매처) 표시. 키는 **서버 env에서만** 읽는다(프론트/깃 노출 금지).

```bash
# 키는 server/.env 에 (NAVER_CLIENT_ID / NAVER_CLIENT_SECRET). git 제외됨.
node --env-file=server/.env server/og-parse.mjs            # 서버 (:8787/parse?url=)
node --env-file=server/.env server/og-parse.mjs <url>      # 한 건 검증
# 프론트 연결: .env에 VITE_PARSE_API=https://<배포한 파서 주소> 설정
```

실제 URL 검증 결과:

| 쇼핑몰 | 결과 |
|---|---|
| 무신사 | ✅ 14,700원 (정적, OG/JSON-LD) |
| 올리브영 | ✅ 29,000원 (정적 403 → **헤드리스 우회** + HTML 텍스트 가격 추출) |
| 쿠팡 | ❌ Access Denied (정적·헤드리스 모두 데이터센터 IP 차단) → **공식 쿠팡 파트너스 API 필요** |

`price: null`이면 그돈씨는 mock으로 폴백해 흐름이 끊기지 않는다(운영에선 "직접 입력" 폴백 권장).
헤드리스까지 쓰려면 Chrome이 있는 배포 환경이 필요하다(환경변수 `GD_CHROME`로 경로 지정 가능).

## 회원 기록 저장 (Supabase, 선택)

`localStorage` 우선 + **Supabase 동기화**(local-first). env 미설정이면 전부 no-op라 앱은 로컬로만 동작한다.

- **역할 분담**: 파서=Cloud Run/Render(무상태) · DB/Auth=Supabase. 둘은 별개 서비스.
- **식별**: Supabase 익명 인증(`auth.uid()`)으로 행 격리(RLS). 토스 식별키(`getAnonymousKey`)는 `toss_key`로 best-effort 캡처 → 향후 기기 간 연동 업그레이드용.
- **동기화**: 앱 시작 시 `initSync()`가 원격을 당겨 로컬과 **LWW 병합**(updatedAt 기준) 후 서버 업서트. 이후 담기/참기/체크인 시 fire-and-forget 업서트.
- **코드**: `src/data/supabaseClient.ts`(env), `src/data/sync.ts`(병합·동기화, 순수 merge 함수 단위테스트), `supabase/schema.sql`(테이블+RLS).

셋업:
```bash
# 1) supabase.com 프로젝트 생성 → Authentication → Providers 에서 "Anonymous sign-ins" 켜기
# 2) SQL Editor 에 supabase/schema.sql 붙여넣고 실행
# 3) .env 에 추가:
#    VITE_SUPABASE_URL=https://<ref>.supabase.co
#    VITE_SUPABASE_ANON_KEY=<anon public key>
# 4) pnpm dev 재시작 → 회원 기록이 서버에 영속
```

> ⚠️ 현재 MVP는 기기별 익명 인증이라 앱 업데이트엔 보존되지만 재설치/기기변경 시엔 토스키 기반 커스텀 JWT 연동(파서 서버에서 SUPABASE_JWT_SECRET로 발급)이 필요 — 진짜 크로스기기 멤버십은 그 업그레이드로.

## 공유 카드 (바이럴)

`src/share/shareCard.ts`가 1080×1080 PNG를 캔버스로 그린다(상품용/누적절약용). 공유 버튼 →
`ShareSheet` 바텀시트에서 카드 미리보기 + **이미지 저장**(SDK `saveBase64Data`, 미지원 시 다운로드 폴백)
+ **문구 공유**(`share`/클립보드). 금액은 오만원권 골드, 브랜드는 만원권 그린.

## 결제 정책 (중요)

구매 확정 = **원래 쇼핑몰 URL로 딥링크(`openURL`)**. 토스페이로 남의 쇼핑몰 상품을
대신 결제하는 건 결제대행(PG) 영역이라 미니앱에서 불가능하다.

## 출시 체크리스트(요약)

- 콘솔(apps-in-toss.toss.im)에 `gudonssi`로 앱 등록 (appName 변경불가)
- SDK 2.x · 비게임 **TDS 필수** · 번들 100MB 이하
- 6/30까지 첫 `.ait` 번들 등록 + 신청폼 제출, **공개 출시는 7/1**에 맞춤
- 단순 리워드성 금지 / 테마("일상이 편해지는 순간") 적합 / 상품 이미지 출처 표기
