import { Button } from "@toss/tds-mobile";
import { effectiveStatus, progress, remainingMs } from "../domain/cooldown";
import { formatRemaining, won } from "../domain/format";
import type { WishItem } from "../domain/types";
import { shopLabel } from "../domain/url";
import { ConversionList } from "./ConversionList";
import { Icon } from "./icons";
import { Thumb } from "./Thumb";

interface Props {
  item: WishItem;
  now: number;
  onResist: (item: WishItem) => void;
  onBuy: (item: WishItem) => void;
  onShare: (item: WishItem) => void;
  onRemove: (item: WishItem) => void;
}

export function WishCard({ item, now, onResist, onBuy, onShare, onRemove }: Props) {
  const status = effectiveStatus(item, now);
  const isReady = status === "ready";

  return (
    <div className={`gd-card${isReady ? " gd-card--ready" : ""}`}>
      <div className="gd-row">
        <Thumb src={item.imageUrl} shop={item.shop} />
        <div className="gd-grow">
          <div className="gd-meta">
            <span className={`gd-pill${isReady ? " gd-pill--accent" : ""}`}>
              {isReady ? "이제 결정각" : "텅장 방지 중"}
            </span>
            <span className="gd-muted">{shopLabel(item.shop)}</span>
          </div>
          <div className="gd-title">{item.title}</div>
          <div className="gd-price">{won(item.price)}</div>
        </div>
      </div>

      {isReady ? (
        <ReadyBody item={item} onResist={onResist} onBuy={onBuy} />
      ) : (
        <ThinkingBody item={item} now={now} />
      )}

      <div className="gd-cardfoot">
        <button className="gd-textbtn" onClick={() => onShare(item)}>
          <Icon name="share" size={15} /> 공유
        </button>
        <button className="gd-textbtn gd-textbtn--mute" onClick={() => onRemove(item)}>
          삭제
        </button>
      </div>
    </div>
  );
}

function ThinkingBody({ item, now }: { item: WishItem; now: number }) {
  const p = progress(item.createdAt, item.cooldownEndsAt, now);
  const left = formatRemaining(remainingMs(item.cooldownEndsAt, now));
  return (
    <div className="gd-cooldown">
      <div className="gd-cooldown__label">
        <span className="gd-cooldown__left">
          <Icon name="clock" size={15} /> 텅장 방지 중
        </span>
        <span>{left} 남음</span>
      </div>
      <div className="gd-track">
        <div className="gd-track__fill" style={{ width: `${Math.round(p * 100)}%` }} />
      </div>
    </div>
  );
}

function ReadyBody({
  item,
  onResist,
  onBuy,
}: {
  item: WishItem;
  onResist: (i: WishItem) => void;
  onBuy: (i: WishItem) => void;
}) {
  return (
    <>
      <p className="gd-ask">24시간 지났어요. 아직도 사고 싶어요?</p>
      <ConversionList price={item.price} limit={3} />
      <div className="gd-actions">
        <Button color="primary" variant="fill" size="large" display="full" onClick={() => onResist(item)}>
          안 살래요
        </Button>
        <Button color="dark" variant="weak" size="large" display="full" onClick={() => onBuy(item)}>
          그래도 살래요
        </Button>
      </div>
    </>
  );
}
