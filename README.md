# 曾慧青｜個人履歷一頁式網站 (Personal Portfolio & Resume)

這是一個以**行動版優先（Mobile-First）**設計的響應式一頁式個人履歷網站，完整呈現**曾慧青**的學歷養成、威剛科技技術副理實務經歷、高壓系統危機排解經驗，以及於聯成電腦進修 AI 程式設計與 Python 的學習歷程。

本專案採用純原生 HTML5、Tailwind CSS（CDN）與原生 JavaScript（Vanilla JS）開發，無依賴任何外部前端框架，並整合 **SEO / GEO / AEO 結構化資料**、**晝夜自動切換模式**、**背景音樂控制**，以及串接 **Google Apps Script（GAS）寫入 Google 試算表**的線上聯繫表單。

---

## ✨ 主要功能特色

### 1. 行動版優先響應式設計（RWD）
- 支援手機、平板與桌面各種螢幕尺寸，導覽列與操作按鈕皆針對單行排版與觸控點擊區域（最小 `44px × 44px`）進行最佳化。
- 提供行動版漢堡選單開合、平滑錨點捲動（Smooth Scroll）以及區塊漸進淡入動畫（IntersectionObserver）。

### 2. 自動晝夜雙主題與夜空星點動畫
- **自動時間偵測**：依據訪客裝置系統時間自動切換主題：
  - **白天模式（`06:00 ~ 17:59`）**：採用柔和護眼的米白色背景（`#F5F5DC`）搭配高對比深色文字。
  - **夜晚模式（`18:00 ~ 05:59`）**：切換為深邃夜空色系（`#0b1120`），自動提亮深色背景上的藍色強調文字以維持閱讀清晰度，並啟動純 CSS 驅動的閃爍星空背景圖層。
- **手動覆寫**：訪客可隨時透過導覽列的「白天 / 夜晚」按鈕手動切換並暫存於 `sessionStorage`。

### 3. SEO / GEO / AEO 搜尋與生成式引擎最佳化
- **SEO 基礎**：完整設定 `<title>`、`description`、`keywords`、`canonical`、Open Graph 與 Twitter Card 社群預覽標籤。
- **GEO 實體知識圖譜（JSON-LD）**：内嵌 Schema.org `ProfilePage` 與 `Person` 結構化資料，明確關聯學歷（育達科技大學、聯成電腦）、經歷（威剛科技股份有限公司技術副理）、核心技能與社群連結（`sameAs`）。
- **AEO 答案引擎最佳化**：內建 `FAQPage` 結構化資料與語意化 `<details>` 快問快答區塊，便於搜尋引擎與 AI 摘要直接引用精準事實。

### 4. 互動履歷與多媒體體驗
- **核心能力篩選標籤**：可依「全部核心能力」、「校內專業根基」、「程式語言拓展」即時篩選技能卡片。
- **完整自傳檢視與一鍵複製**：支援展開／收合完整自傳逐字稿，並提供一鍵複製自傳全文及 LINE ID（`@anego-zong`）。
- **背景音樂控制**：內建原生 `<audio>` 播放器控制，支援播放／暫停狀態同步與防連點機制。

### 5. 線上聯繫表單與 Google 試算表整合
- 點擊主視覺區醒目的「**與我聯繫**」按鈕可平滑跳轉至頁面下方表單並自動聚焦輸入框。
- 表單送出時自動進行欄位驗證、本機 `localStorage` 備份，並透過 `Content-Type: text/plain;charset=utf-8` 呼叫 Google Apps Script Web App 避開 CORS 預檢限制，將訪客留言即時寫入指定的 Google 試算表。

---

## 🛠️ 技術架構

| 類別 | 採用技術 | 說明 |
| :--- | :--- | :--- |
| **網頁結構** | HTML5 Semantic Tags | 語意化區塊劃分、無障礙 `aria-*` 屬性支援 |
| **樣式設計** | Tailwind CSS + 原生 CSS3 | 行動版優先斷點設計、晝夜主題覆寫、星空閃爍關鍵影格動畫 |
| **互動邏輯** | Vanilla JavaScript (ES6+) | 零外部 JS 函式庫依賴，模組化封裝選單、篩選、音訊與表單提交 |
| **結構化資料** | JSON-LD (`Schema.org`) | 支援 `ProfilePage`、`Person`、`FAQPage` |
| **後端資料儲存** | Google Apps Script + Google Sheets | 使用 `@OnlyCurrentDoc` 最小權限宣告與 `LockService` 併發寫入保護 |

---

## 📁 專案結構

```text
.
├── index.html      # 單一檔案完整網站（包含 HTML 結構、SEO/GEO/AEO JSON-LD、CSS 樣式與原生 JS）
└── README.md       # 專案說明與部署指南
```

---

## 🚀 快速開始與部署

### 本地端預覽
由於本專案為純靜態單一 HTML 檔案，無需安裝任何套件或建置工具：
1. 下載或 Clone 本儲存庫：
   ```bash
   git clone https://github.com/<your-username>/<your-repo-name>.git
   cd <your-repo-name>
   ```
2. 直接使用瀏覽器開啟 `index.html`，或透過 VS Code Live Server / Python 啟動本地伺服器預覽：
   ```bash
   python3 -m http.server 8080
   ```
   開啟瀏覽器造訪 `http://localhost:8080` 即可檢視。

### 部署至 GitHub Pages
1. 將 `index.html` 推送至您的 GitHub Public Repository。
2. 前往 GitHub 儲存庫的 **Settings** ＞ **Pages**。
3. 在 **Build and deployment** 下的 **Source** 選擇 **Deploy from a branch**，分支選擇 `main`（資料夾選擇 `/ (root)`）並點擊 **Save**。
4. 等待約 1～2 分鐘，即可透過 `https://<your-username>.github.io/<your-repo-name>/` 公開瀏覽。

---

## 📊 Google 試算表（GAS）表單串接設定

若要將線上表單資料寫入您自己的 Google 試算表，請依下列步驟設定：

1. 開啟目標 **Google 試算表**，點選上方選單 **「擴充功能」＞「Apps Script」**。
2. 貼入包含 `@OnlyCurrentDoc` 最小權限宣告的 `doPost(e)` 接收程式（限制指令碼僅能存取當前繫結的試算表）。
3. 點選右上角 **「部署」＞「新增部署作業」**，類型選擇 **「網頁應用程式」**：
   - **執行身分**：`我`
   - **誰可以存取**：`所有人`
4. 複製產生的 `/exec` 網址，更新 `index.html` 中 `initContactForm()` 內的 `GAS_WEB_APP_URL` 常數即可完成串接。

---

## 🔗 社群與聯繫方式

- **Facebook**：[曾慧青 Facebook](https://www.facebook.com/ceng.hui.jing.894389)
- **LinkedIn**：[anegozong](https://www.linkedin.com/in/anegozong)
- **Instagram**：[@jessica_tseng64](https://www.instagram.com/jessica_tseng64?dmpr=NmM3ajhscXpxcXFi&utm_source=qr)
- **LINE ID**：`@anego-zong`


## DEV server precess
- npx wrangler pages dev .