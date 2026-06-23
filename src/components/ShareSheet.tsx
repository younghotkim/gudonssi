import { Button, useToast } from "@toss/tds-mobile";
import { useState } from "react";
import { saveImage, shareText } from "../domain/platform";
import type { ShareCardData } from "../share/shareCard";
import { ShareCardCanvas } from "./ShareCardCanvas";

interface Props {
  data: ShareCardData;
  message: string;
  onClose: () => void;
}

/** 공유 카드 바텀시트 — 카드 미리보기 + 이미지 저장 / 문구 공유 */
export function ShareSheet({ data, message, onClose }: Props) {
  const toast = useToast();
  const [url, setUrl] = useState("");

  async function handleSave() {
    if (!url) return;
    const r = await saveImage(url, "그돈씨.png");
    if (r === "saved") toast.openToast("앨범에 저장했어요");
    else if (r === "downloaded") toast.openToast("이미지를 내려받았어요");
  }

  async function handleShare() {
    const r = await shareText(message);
    if (r === "copied") toast.openToast("공유 문구를 복사했어요");
  }

  return (
    <div className="gd-sheet" onClick={onClose}>
      <div className="gd-sheet__panel" onClick={(e) => e.stopPropagation()}>
        <div className="gd-sheet__handle" />
        <div className="gd-sheet__card">
          <ShareCardCanvas data={data} width={300} onRender={setUrl} />
        </div>
        <div className="gd-stack">
          <Button color="primary" variant="fill" size="large" display="full" onClick={handleSave}>
            이미지 저장하기
          </Button>
          <Button color="dark" variant="weak" size="large" display="full" onClick={handleShare}>
            문구 공유하기
          </Button>
        </div>
        <button
          className="gd-textbtn gd-textbtn--center gd-textbtn--mute"
          onClick={onClose}
          style={{ marginTop: 10, width: "100%", justifyContent: "center" }}
        >
          닫기
        </button>
      </div>
    </div>
  );
}
