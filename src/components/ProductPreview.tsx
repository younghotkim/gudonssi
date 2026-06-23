import { Button, TextField } from "@toss/tds-mobile";
import { useState } from "react";
import { commaize } from "../domain/format";
import type { ProductInfo } from "../domain/types";
import { shopLabel } from "../domain/url";
import { ConversionList } from "./ConversionList";
import { Thumb } from "./Thumb";

interface Props {
  product: ProductInfo;
  onStart: (p: ProductInfo) => void;
  onCancel: () => void;
}

/**
 * URL 파싱 결과 확인/수정 폼.
 * - 자동으로 불러온 값(상품명·가격)을 미리 채우고 항상 수정 가능
 * - 못 불러오면 빈 칸 → 직접 입력
 * - 가격이 들어와야 "이 돈이면…" 환산 + 숙성 시작
 */
export function ProductPreview({ product, onStart, onCancel }: Props) {
  const [title, setTitle] = useState(product.title);
  const [priceStr, setPriceStr] = useState(product.price > 0 ? String(product.price) : "");
  const price = parseInt(priceStr || "0", 10) || 0;

  const found = product.price > 0;
  const note = !found
    ? "가격을 못 불러왔어요. 직접 입력해주세요."
    : product.approx
      ? "네이버 유사상품 최저가예요. 맞는지 확인하고 고쳐주세요."
      : "자동으로 불러왔어요. 확인해주세요.";

  const canStart = title.trim().length > 0 && price > 0;

  return (
    <div className="gd-card gd-card--accent">
      <div className="gd-row">
        <Thumb src={product.imageUrl} shop={product.shop} />
        <div className="gd-grow">
          <div className="gd-meta">
            <span className="gd-muted">{shopLabel(product.shop)}</span>
          </div>
          <div className={`gd-note${found && !product.approx ? "" : " gd-note--warn"}`}>{note}</div>
        </div>
      </div>

      <div className="gd-fields">
        <TextField
          variant="box"
          label="상품명"
          labelOption="sustain"
          placeholder="예) 무선 이어폰"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <TextField
          variant="box"
          label="가격"
          labelOption="sustain"
          placeholder="0"
          suffix="원"
          value={priceStr ? commaize(price) : ""}
          onChange={(e) => setPriceStr(e.target.value.replace(/[^\d]/g, "").slice(0, 9))}
        />
      </div>

      {price > 0 && <ConversionList price={price} limit={4} />}

      <div className="gd-stack">
        <Button
          color="primary"
          variant="fill"
          size="xlarge"
          display="full"
          disabled={!canStart}
          onClick={() => onStart({ ...product, title: title.trim(), price, approx: false })}
        >
          일단 24시간 참기
        </Button>
        <button className="gd-textbtn gd-textbtn--center gd-textbtn--mute" onClick={onCancel}>
          취소
        </button>
      </div>
    </div>
  );
}
