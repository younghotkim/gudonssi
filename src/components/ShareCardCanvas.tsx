import { useEffect, useRef } from "react";
import { drawShareCard, type ShareCardData } from "../share/shareCard";

/** 공유 카드를 캔버스에 그려 보여준다. onRender로 PNG dataURL을 넘겨준다. */
export function ShareCardCanvas({
  data,
  width = 300,
  onRender,
}: {
  data: ShareCardData;
  width?: number;
  onRender?: (dataUrl: string) => void;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const cb = useRef(onRender);
  cb.current = onRender;

  useEffect(() => {
    if (ref.current) {
      const url = drawShareCard(ref.current, data);
      cb.current?.(url);
    }
  }, [data]);

  return (
    <canvas
      ref={ref}
      width={1080}
      height={1080}
      style={{ width, height: width, maxWidth: "100%", borderRadius: 18, display: "block" }}
    />
  );
}
