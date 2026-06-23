import { useEffect, useState } from "react";

/** 쿨다운 타이머 표시를 위해 주기적으로 현재 시각을 갱신한다 */
export function useNow(intervalMs = 30_000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}
