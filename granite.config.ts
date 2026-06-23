import { defineConfig } from "@apps-in-toss/web-framework/config";

export default defineConfig({
  appName: "gudonssi",
  brand: {
    displayName: "그돈씨", // 그 돈이면…씨 — 충동구매를 24시간 말려주는 미니앱
    primaryColor: "#15A06A", // 그돈씨 시그니처 컬러 — 만원권 그린
    icon: "", // 콘솔에서 등록할 아이콘 이미지 주소를 넣어주세요.
  },
  web: {
    host: "localhost",
    port: 5173,
    commands: {
      dev: "vite dev",
      build: "vite build",
    },
  },
  permissions: [],
  outdir: "dist",
});
