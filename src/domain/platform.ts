// 토스 네이티브 브릿지 안전 래퍼.
// 정적 import가 빌드를 깨지 않도록 동적 import로 감싸고, 웹 표준으로 폴백한다.

// 실제 SDK 시그니처: openURL(url), share({message}), saveBase64Data({data,fileName,mimeType})
interface AitBridge {
  openURL?: (url: string) => Promise<unknown>;
  share?: (args: { message: string }) => Promise<unknown>;
  saveBase64Data?: (args: { data: string; fileName: string; mimeType: string }) => Promise<unknown>;
}

async function loadBridge(): Promise<AitBridge | null> {
  try {
    return (await import("@apps-in-toss/web-framework")) as unknown as AitBridge;
  } catch {
    return null;
  }
}

/** 외부 쇼핑몰 URL 열기 (구매 확정 = 원래몰 딥링크) */
export async function openExternal(url: string): Promise<void> {
  const bridge = await loadBridge();
  if (bridge && typeof bridge.openURL === "function") {
    await bridge.openURL(url);
    return;
  }
  if (typeof window !== "undefined") {
    window.open(url, "_blank", "noopener,noreferrer");
  }
}

/** 절약 결과 공유 (바이럴 K-factor). 토스 share → navigator.share → 클립보드 순 폴백 */
export async function shareText(message: string): Promise<"shared" | "copied" | "none"> {
  const bridge = await loadBridge();
  if (bridge && typeof bridge.share === "function") {
    await bridge.share({ message });
    return "shared";
  }
  try {
    if (typeof navigator !== "undefined" && navigator.share) {
      await navigator.share({ text: message });
      return "shared";
    }
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      await navigator.clipboard.writeText(message);
      return "copied";
    }
  } catch {
    /* noop */
  }
  return "none";
}

/** 공유 카드 PNG(dataURL)를 기기에 저장. 토스 saveBase64Data → 브라우저 다운로드 폴백 */
export async function saveImage(dataUrl: string, fileName = "그돈씨.png"): Promise<"saved" | "downloaded" | "none"> {
  const data = dataUrl.includes(",") ? dataUrl.split(",")[1] : dataUrl;
  const bridge = await loadBridge();
  if (bridge && typeof bridge.saveBase64Data === "function") {
    await bridge.saveBase64Data({ data, fileName, mimeType: "image/png" });
    return "saved";
  }
  if (typeof document !== "undefined") {
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = fileName;
    a.click();
    return "downloaded";
  }
  return "none";
}
