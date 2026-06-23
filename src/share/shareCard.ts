// 공유 카드 렌더러 — 캔버스로 1080x1080 이미지를 그린다 (의존성 0).
// 바이럴 K-factor: 무설치 1탭 공유 → 스샷/저장해서 자랑.
import { won } from "../domain/format";

export interface ShareCardData {
  lead: string; // 큰 숫자 위 설명 ("이거 안 사고 아낀 돈")
  amount: number;
  caption: string; // 리스트 헤더 ("그 돈이면")
  lines: string[]; // "커피 19잔" 등
  footer: string;
}

const ACCENT = "#15A06A";
const ACCENT_WEAK = "#E3F5EC";
const ACCENT_INK = "#0E7A4F";
const GOLD = "#B8860B";
const INK = "#191F28";
const GREY = "#8B95A1";
const LINE = "#EEF0F3";
const FONT = '"Pretendard", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';

function rr(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

/** 데드팬 동전 마스코트 (좌상단 x,y, 한 변 s) */
function drawMascot(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  ctx.fillStyle = ACCENT;
  rr(ctx, x, y, s, s, s * 0.32);
  ctx.fill();
  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.arc(x + s / 2, y + s * 0.48, s * 0.27, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = INK;
  const ey = y + s * 0.44;
  const ex = s * 0.16;
  const er = s * 0.045;
  ctx.beginPath();
  ctx.arc(x + s / 2 - ex, ey, er, 0, Math.PI * 2);
  ctx.arc(x + s / 2 + ex, ey, er, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = s * 0.045;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x + s / 2 - s * 0.13, y + s * 0.6);
  ctx.lineTo(x + s / 2 + s * 0.13, y + s * 0.6);
  ctx.stroke();
}

/** "그돈씨" 워드마크 (돈만 그린). 좌측 x, 세로 중앙 cy 기준 */
function drawWordmark(ctx: CanvasRenderingContext2D, x: number, cy: number, px: number) {
  ctx.font = `800 ${px}px ${FONT}`;
  ctx.textBaseline = "middle";
  let cx = x;
  for (const [ch, color] of [
    ["그", INK],
    ["돈", ACCENT],
    ["씨", INK],
  ] as const) {
    ctx.fillStyle = color;
    ctx.fillText(ch, cx, cy);
    cx += ctx.measureText(ch).width;
  }
}

/** 카드를 그리고 PNG dataURL을 반환 */
export function drawShareCard(canvas: HTMLCanvasElement, data: ShareCardData): string {
  const W = 1080;
  const H = 1080;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";

  // 배경
  ctx.fillStyle = "#F2F4F6";
  ctx.fillRect(0, 0, W, H);

  // 카드
  const pad = 64;
  const cw = W - pad * 2;
  const ch = H - pad * 2;
  ctx.save();
  ctx.shadowColor = "rgba(17,31,40,0.08)";
  ctx.shadowBlur = 44;
  ctx.shadowOffsetY = 14;
  ctx.fillStyle = "#fff";
  rr(ctx, pad, pad, cw, ch, 52);
  ctx.fill();
  ctx.restore();

  const ox = pad + 76;
  let y = pad + 92;

  // 브랜드
  drawMascot(ctx, ox, y, 84);
  drawWordmark(ctx, ox + 84 + 24, y + 42, 52);
  y += 84 + 78;

  // lead
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = GREY;
  ctx.font = `600 38px ${FONT}`;
  ctx.fillText(data.lead, ox, y);
  y += 116;

  // amount (gold)
  ctx.fillStyle = GOLD;
  ctx.font = `800 132px ${FONT}`;
  ctx.fillText(won(data.amount), ox, y);
  y += 72;

  // divider
  ctx.strokeStyle = LINE;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(ox, y);
  ctx.lineTo(ox + cw - 152, y);
  ctx.stroke();
  y += 66;

  // caption
  ctx.fillStyle = GREY;
  ctx.font = `600 34px ${FONT}`;
  ctx.fillText(data.caption, ox, y);
  y += 70;

  // lines
  for (const ln of data.lines) {
    ctx.font = `700 48px ${FONT}`;
    ctx.fillStyle = ACCENT;
    ctx.fillText("·", ox, y);
    ctx.fillStyle = INK;
    ctx.fillText(ln, ox + 38, y);
    y += 70;
  }

  // footer pill
  ctx.font = `700 32px ${FONT}`;
  const fw = ctx.measureText(data.footer).width + 56;
  const fy = pad + ch - 104;
  ctx.fillStyle = ACCENT_WEAK;
  rr(ctx, ox, fy, fw, 60, 30);
  ctx.fill();
  ctx.fillStyle = ACCENT_INK;
  ctx.textBaseline = "middle";
  ctx.fillText(data.footer, ox + 28, fy + 32);

  return canvas.toDataURL("image/png");
}
