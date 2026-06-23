// 실제 앱 클릭 데모: URL 타이핑 → 담기 클릭 → 자동 기입 → 참기 → 카드 생성
import puppeteer from "puppeteer-core";

const URL_APP = "http://localhost:5191/";
const PRODUCT_URL = "https://www.musinsa.com/products/3348473";

const clickByText = (text) => `
  (() => { const b=[...document.querySelectorAll('button')].find(x=>x.textContent.includes(${JSON.stringify(text)}) && !x.disabled); if(b){b.click();return true;} return false; })()
`;

const browser = await puppeteer.launch({
  executablePath: "/usr/bin/google-chrome",
  headless: "new",
  args: ["--no-sandbox", "--disable-gpu", "--hide-scrollbars"],
  defaultViewport: { width: 440, height: 920, deviceScaleFactor: 2 },
});
const page = await browser.newPage();
await page.goto(URL_APP, { waitUntil: "networkidle2" });
await page.evaluate(() => localStorage.clear());
await page.reload({ waitUntil: "networkidle2" });

// 1) URL 타이핑 (SegmentedControl 라디오 말고 링크 입력칸을 정확히 선택)
const urlField = 'input[placeholder*="링크"]';
await page.waitForSelector(urlField);
await page.click(urlField);
await page.type(urlField, PRODUCT_URL, { delay: 8 });

// 2) "고민함에 담기" 클릭
await page.evaluate(clickByText("고민함에 담기"));

// 3) 자동 기입 대기 (파서가 가격 채울 때까지)
await page.waitForFunction(
  () => /자동으로 불러왔어요|이 돈이면/.test(document.body.innerText),
  { timeout: 20000 },
);
await new Promise((r) => setTimeout(r, 600));
await page.screenshot({ path: "/tmp/gd-demo-autofill.png" });
const filledPrice = await page.$$eval("input", (els) => els.map((e) => e.value).find((v) => /[\d,]{3,}/.test(v)) || "");
console.log("AUTOFILLED price field:", filledPrice);

// 4) "일단 24시간 참기" 클릭 → 카드 생성
await page.evaluate(clickByText("일단 24시간 참기"));
await page.waitForFunction(() => /텅장 방지 중/.test(document.body.innerText), { timeout: 8000 });
await new Promise((r) => setTimeout(r, 600));
await page.screenshot({ path: "/tmp/gd-demo-card.png" });
console.log("CARD created:", await page.evaluate(() => /텅장 방지 중/.test(document.body.innerText)));

await browser.close();
console.log("done");
