import type { StreakInfo } from "../domain/streak";
import { Icon } from "./icons";

/** 무지출 스트릭 배너 — 매일 돌아오게 만드는 재방문 훅 */
export function StreakBanner({ streak, onCheckIn }: { streak: StreakInfo; onCheckIn: () => void }) {
  const { current, best, checkedToday } = streak;

  return (
    <div className="gd-streak">
      <span className="gd-streak__ic">
        <Icon name="flame" size={22} stroke={1.8} />
      </span>
      <div className="gd-streak__txt">
        <div className="gd-streak__main">
          <b>{current}</b>일 연속 무지출
        </div>
        <div className="gd-streak__sub">{current > 0 ? `최고 ${best}일` : "오늘부터 시작해봐요"}</div>
      </div>
      {checkedToday ? (
        <span className="gd-streak__done">
          <Icon name="check" size={15} stroke={2.2} /> 오늘 완료
        </span>
      ) : (
        <button className="gd-streak__btn" onClick={onCheckIn}>
          오늘도 안 샀어요
        </button>
      )}
    </div>
  );
}
