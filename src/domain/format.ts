// 금액·시간 포매팅 유틸 (테스트 결정성을 위해 Intl 미사용, 직접 구현)

/** 1234567 -> "1,234,567" */
export function commaize(n: number): string {
  const neg = n < 0;
  const digits = Math.trunc(Math.abs(n)).toString();
  let out = "";
  for (let i = 0; i < digits.length; i++) {
    if (i > 0 && (digits.length - i) % 3 === 0) out += ",";
    out += digits[i];
  }
  return (neg ? "-" : "") + out;
}

/** 89000 -> "89,000원" */
export function won(n: number): string {
  return commaize(n) + "원";
}

/** 89000 -> "8만 9,000원" (큰 금액 가독성용, 만 단위 분리) */
export function wonKorean(n: number): string {
  if (n < 10000) return won(n);
  const man = Math.floor(n / 10000);
  const rest = n % 10000;
  if (rest === 0) return `${commaize(man)}만원`;
  return `${commaize(man)}만 ${commaize(rest)}원`;
}

/** 남은 ms -> "23시간 12분" / "12분" / "곧 끝나요" */
export function formatRemaining(ms: number): string {
  if (ms <= 0) return "방지 완료";
  const totalMin = Math.floor(ms / 60000);
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  if (h > 0) return `${h}시간 ${m}분`;
  if (m > 0) return `${m}분`;
  return "곧 끝나요";
}
