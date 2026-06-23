import type { Shop } from "../domain/types";
import { shopLabel } from "../domain/url";
import { Icon } from "./icons";

/** 상품 썸네일 — 이미지 있으면 이미지, 없으면 깔끔한 쇼핑백 아이콘 placeholder */
export function Thumb({ src, shop }: { src?: string; shop: Shop }) {
  if (src) {
    return <img className="gd-thumb" src={src} alt="" loading="lazy" />;
  }
  return (
    <div className="gd-thumb gd-thumb--ph" role="img" aria-label={shopLabel(shop)}>
      <Icon name="bag" size={26} stroke={1.6} />
    </div>
  );
}
