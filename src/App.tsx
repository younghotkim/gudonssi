import { Button, SegmentedControl, TextField, useToast } from "@toss/tds-mobile";
import { useEffect, useMemo, useState } from "react";
import "./App.css";
import { BrandHeader } from "./components/BrandHeader";
import { ProductPreview } from "./components/ProductPreview";
import { SavingsView } from "./components/SavingsView";
import { ShareSheet } from "./components/ShareSheet";
import { StreakBanner } from "./components/StreakBanner";
import { WishCard } from "./components/WishCard";
import {
  buildItemShareCard,
  buildItemShareMessage,
  buildSavingsShareCard,
  buildSavingsShareMessage,
  buy,
  checkInToday,
  removeWish,
  resist,
  startCooldown,
} from "./domain/actions";
import { Icon } from "./components/icons";
import { initSync } from "./data/sync";
import { checkInStore } from "./domain/storage";
import { computeStreak } from "./domain/streak";
import { effectiveStatus, isOpen } from "./domain/cooldown";
import { won } from "./domain/format";
import { openExternal } from "./domain/platform";
import { parseProduct } from "./domain/product";
import type { ShareCardData } from "./share/shareCard";
import { wishStore } from "./domain/storage";
import type { ProductInfo, WishItem } from "./domain/types";
import { detectShop, extractFirstUrl, isValidHttpUrl } from "./domain/url";
import { useNow } from "./hooks/useNow";

function App() {
  const toast = useToast();
  const now = useNow();
  const [tab, setTab] = useState<"home" | "savings">("home");
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [preview, setPreview] = useState<ProductInfo | null>(null);
  const [items, setItems] = useState<WishItem[]>(() => wishStore.all());
  const [share, setShare] = useState<{ data: ShareCardData; message: string } | null>(null);
  const [checkIns, setCheckIns] = useState<string[]>(() => checkInStore.all());

  const streak = useMemo(() => computeStreak(checkIns, now), [checkIns, now]);
  const refresh = () => setItems(wishStore.all());

  // Supabase 설정 시: 앱 시작에 원격 회원 기록을 당겨 로컬과 병합 (미설정이면 no-op)
  useEffect(() => {
    initSync().then((res) => {
      if (res) {
        setItems(res.items);
        setCheckIns(res.checkIns);
      }
    });
  }, []);

  // 고민함(미결정) 아이템: '결정할 시간'을 먼저
  const openItems = useMemo(() => {
    return items
      .filter((i) => isOpen(effectiveStatus(i, now)))
      .sort((a, b) => {
        const ra = effectiveStatus(a, now) === "ready" ? 0 : 1;
        const rb = effectiveStatus(b, now) === "ready" ? 0 : 1;
        return ra - rb || b.createdAt - a.createdAt;
      });
  }, [items, now]);

  async function handleParse() {
    const url = extractFirstUrl(input) ?? input.trim();
    if (!isValidHttpUrl(url)) {
      toast.openToast("상품 링크(URL)를 붙여넣어 주세요");
      return;
    }
    setLoading(true);
    try {
      const product = await parseProduct(url);
      setPreview(product);
      setInput("");
      if (product.price <= 0) toast.openToast("가격을 못 불러왔어요. 직접 입력해주세요");
    } catch {
      // 파서 실패해도 수기 입력으로 진행
      setPreview({ url, shop: detectShop(url), title: "", price: 0 });
      setInput("");
    } finally {
      setLoading(false);
    }
  }

  function handleStart(p: ProductInfo) {
    startCooldown(p, Date.now());
    setPreview(null);
    refresh();
    toast.openToast("텅장 방지 시작! 24시간 뒤에 다시 물어볼게요");
  }

  function handleResist(item: WishItem) {
    setItems(resist(item.id, Date.now()));
    setCheckIns(checkInStore.all()); // resist가 오늘 무지출 체크인도 찍음
    toast.openToast(`잘 참았어요! ${won(item.price)} 절약했어요`);
  }

  function handleCheckIn() {
    setCheckIns(checkInToday(Date.now()));
    toast.openToast(`오늘도 무지출 성공! ${streak.current + 1}일째예요`);
  }

  async function handleBuy(item: WishItem) {
    setItems(buy(item.id, Date.now()));
    toast.openToast("그래도 필요하다면, 좋은 선택이에요");
    await openExternal(item.url);
  }

  function handleShareItem(item: WishItem) {
    setShare({ data: buildItemShareCard(item), message: buildItemShareMessage(item) });
  }

  function handleShareSavings(amount: number) {
    setShare({ data: buildSavingsShareCard(amount), message: buildSavingsShareMessage(amount) });
  }

  function handleRemove(item: WishItem) {
    setItems(removeWish(item.id));
  }

  return (
    <div className="gd-app">
      <BrandHeader />

      <div className="gd-section gd-tabs">
        <SegmentedControl value={tab} onChange={(v) => setTab(v as "home" | "savings")}>
          <SegmentedControl.Item value="home">고민함</SegmentedControl.Item>
          <SegmentedControl.Item value="savings">절약</SegmentedControl.Item>
        </SegmentedControl>
      </div>

      {tab === "home" ? (
        <>
          <StreakBanner streak={streak} onCheckIn={handleCheckIn} />

          <div className="gd-card">
            <TextField
              variant="box"
              label="사고 싶은 상품 링크"
              labelOption="sustain"
              placeholder="쿠팡·네이버·무신사 링크 붙여넣기"
              value={input}
              onChange={(e) => setInput(e.target.value)}
            />
            <div style={{ marginTop: 12 }}>
              <Button
                color="primary"
                variant="fill"
                size="xlarge"
                display="full"
                loading={loading}
                onClick={handleParse}
              >
                고민함에 담기
              </Button>
            </div>
          </div>

          {preview && (
            <ProductPreview
              key={preview.url}
              product={preview}
              onStart={handleStart}
              onCancel={() => setPreview(null)}
            />
          )}

          {openItems.length === 0 && !preview ? (
            <div className="gd-empty">
              <span className="gd-empty__ic">
                <Icon name="shield" size={30} stroke={1.6} />
              </span>
              사고 싶은 거 생겼어요?
              <br />
              링크 붙여넣고 딱 하루만 참아봐요.
              <br />
              그 돈이면 뭐 할 수 있는지 알려줄게요.
            </div>
          ) : (
            openItems.map((item) => (
              <WishCard
                key={item.id}
                item={item}
                now={now}
                onResist={handleResist}
                onBuy={handleBuy}
                onShare={handleShareItem}
                onRemove={handleRemove}
              />
            ))
          )}
        </>
      ) : (
        <SavingsView items={items} now={now} onShare={handleShareSavings} />
      )}

      {share && (
        <ShareSheet data={share.data} message={share.message} onClose={() => setShare(null)} />
      )}
    </div>
  );
}

export default App;
