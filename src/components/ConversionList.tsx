import { convert } from "../domain/conversion";
import { Icon, type IconName } from "./icons";

/** "이 돈이면 — 커피 19잔" 환산 리스트. 토스풍 정렬 로우 + 라인 아이콘 */
export function ConversionList({ price, limit = 4 }: { price: number; limit?: number }) {
  const items = convert(price, limit);
  if (items.length === 0) return null;
  return (
    <div className="gd-conv">
      <div className="gd-conv__head">이 돈이면</div>
      {items.map((c) => (
        <div key={c.id} className="gd-conv__row">
          <span className="gd-conv__ic">
            <Icon name={c.icon as IconName} size={17} stroke={1.8} />
          </span>
          <span className="gd-conv__label">{c.label}</span>
          <span className="gd-conv__count">
            {c.count.toLocaleString("en-US")}
            <em>{c.unit}</em>
          </span>
        </div>
      ))}
    </div>
  );
}
