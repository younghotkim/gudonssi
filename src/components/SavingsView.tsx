import { Button } from "@toss/tds-mobile";
import { won } from "../domain/format";
import { biggestMilestone, resistedCount, resistedThisMonth, totalResisted } from "../domain/savings";
import type { WishItem } from "../domain/types";
import { Icon, type IconName } from "./icons";

interface Props {
  items: WishItem[];
  now: number;
  onShare: (amount: number) => void;
}

/** 누적 절약 대시보드 — "참은 행위"를 매일 보고 싶은 보상으로 */
export function SavingsView({ items, now, onShare }: Props) {
  const total = totalResisted(items);
  const month = resistedThisMonth(items, now);
  const count = resistedCount(items);
  const milestone = biggestMilestone(total);

  if (count === 0) {
    return (
      <div className="gd-empty">
        <span className="gd-empty__ic">
          <Icon name="wallet" size={30} stroke={1.6} />
        </span>
        아직 참은 기록이 없어요.
        <br />
        충동구매를 한 번 참으면 절약액이 쌓여요.
      </div>
    );
  }

  return (
    <div>
      <div className="gd-save-hero">
        <div className="gd-muted">그돈씨로 지금까지 아낀 돈</div>
        <div className="gd-save-amount">{won(total)}</div>
        {milestone && (
          <div className="gd-save-eq">
            <Icon name={milestone.icon as IconName} size={17} stroke={1.8} />
            {milestone.text}
          </div>
        )}
      </div>

      <div className="gd-card">
        <div className="gd-statrow">
          <span className="gd-muted">이번 달 절약</span>
          <strong>{won(month)}</strong>
        </div>
        <div className="gd-hr" />
        <div className="gd-statrow">
          <span className="gd-muted">참은 횟수</span>
          <strong>{count}번</strong>
        </div>
      </div>

      <div className="gd-section gd-stack">
        <Button color="primary" variant="weak" size="large" display="full" onClick={() => onShare(total)}>
          내 절약 자랑하기
        </Button>
      </div>
    </div>
  );
}
