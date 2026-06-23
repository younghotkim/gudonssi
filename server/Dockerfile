# 그돈씨 상품 파서 — Render(Docker) 배포용
# 의존성은 노드 빌트인만. 헤드리스 폴백을 위해 google-chrome-stable을 설치한다.
# (서버의 findChrome()이 /usr/bin/google-chrome-stable 을 자동으로 찾는다)
FROM node:22-bookworm-slim

# Chrome 설치
RUN apt-get update \
    && apt-get install -y --no-install-recommends \
       wget gnupg ca-certificates fonts-liberation \
    && wget -q -O - https://dl.google.com/linux/linux_signing_key.pub \
       | gpg --dearmor -o /usr/share/keyrings/google-chrome.gpg \
    && echo "deb [arch=amd64 signed-by=/usr/share/keyrings/google-chrome.gpg] http://dl.google.com/linux/chrome/deb/ stable main" \
       > /etc/apt/sources.list.d/google-chrome.list \
    && apt-get update \
    && apt-get install -y --no-install-recommends google-chrome-stable \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app
COPY og-parse.mjs ./og-parse.mjs

ENV NODE_ENV=production
# Render가 PORT를 주입한다. 로컬 docker run 시 기본값.
ENV PORT=8787
EXPOSE 8787

CMD ["node", "og-parse.mjs"]
