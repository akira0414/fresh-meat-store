# 鮮肉選物電商系統

> **[開啟線上展示 →](https://akira0414.github.io/fresh-meat-store/)**
>
> GitHub Pages 靜態展示版，可瀏覽 15 項示範肉品、操作購物車、使用示範會員體驗結帳，以及預覽管理後台。展示資料僅保存在目前瀏覽器分頁，不提供實際交易。後台為唯讀；商品上架與圖片上傳請使用本機完整版本。

這是一個以台灣一般消費者為對象的肉品電商展示專案，使用 React、TypeScript、Tailwind CSS、Vite 與 Express 建立。首頁集中呈現品牌與商品，另設商品詳情、會員中心、結帳及店家營運後台。

商品採固定包裝、固定售價與新台幣計價，提供冷藏／冷凍分溫層結帳、配送運費試算、訂單價格快照，以及付款與電子發票的模擬操作。

> 品牌名稱、商品照片與文案、價格、產地、保存資訊及物流費率均為示範或待確認資料。登入、付款、寄信與電子發票尚未接入正式服務。請勿在公開展示版填寫真實個資或信用卡資料。

## 畫面預覽

![商店首頁](docs/screenshots/storefront.png)

![營運管理後台](docs/screenshots/admin.png)

## 功能特色

- 繁體中文與 RWD 響應式介面，沿用灰白底色、酒紅按鈕與商品照片導向版型。
- 15 項示範肉品，支援商品分類、冷藏／冷凍篩選及獨立詳情頁。
- 購物車新增、修改數量、移除及缺貨限制。
- 冷藏與冷凍分開結帳，依配送區域計算運費、免運門檻與附加費。
- Email 會員註冊／登入、模擬信箱驗證與密碼重設。
- 會員基本資料、常用地址、歷史訂單與出貨狀態查詢。
- 信用卡付款成功、失敗、取消、逾時、重複與延遲通知的模擬情境。
- 個人發票、手機載具、統編發票與開票失敗的示範流程。
- 商品、價格、上下架、庫存異動、訂單、退款、出貨及發票管理。
- 商品與首頁圖片上傳，支援 3MB 以內 JPG、PNG、WebP。
- 首頁文案、FAQ、客服、政策、配送設定與角色權限管理。
- 商品／訂單價格快照、管理紀錄及 CSV 匯出。
- 頁面標題、描述、canonical、商品結構化資料與 sitemap 設定。
- GitHub Actions 自動檢查、建置並部署 Pages 展示版。

## 線上展示與本機版本

| 項目 | GitHub Pages | 本機 Express 版本 |
| --- | --- | --- |
| 商品與圖片 | 靜態示範商品 | 讀取本機商店資料 |
| 路由 | Hash 網址，可重新整理與分享 | 一般路徑，如 `/products/<slug>` |
| 會員 | 一鍵切換展示角色 | 帳密登入、註冊及模擬驗證／重設 |
| 購物車與結帳 | 瀏覽器內模擬 | 本機 API 建立示範訂單 |
| 付款與發票 | 瀏覽器模擬，無實際扣款或開票 | 本機 API 模擬，無正式金流或開票 |
| 管理後台 | 唯讀畫面與示範資料匯出 | 可修改商品、庫存、內容與營運資料 |
| 圖片上傳 | 不提供 | 本機檔案上傳與保存 |
| 資料保存 | 分頁 sessionStorage，關閉後不保證保留 | `data/store.json` 與 `data/uploads/` |
| 服務端 | 不需要、不部署 Express | Node.js 與 Express |

GitHub Pages 為靜態託管服務，無法執行 Express API，因此展示版透過獨立的瀏覽器資料介面操作，並與本機 API 模式分開。[GitHub Pages 官方說明](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages)

## 系統架構

```mermaid
flowchart LR
    UI[React 商店與管理介面] --> Mode{執行模式}
    Mode -->|本機完整版| API[Express API]
    API --> Store[(JSON 商店資料)]
    API --> Images[本機圖片檔案]
    API --> Simulation[會員與金流發票模擬]
    Mode -->|GitHub Pages| Demo[瀏覽器展示介面]
    Demo --> Tab[(分頁 sessionStorage)]
```

### 訂單與庫存

建立訂單時保存品名、規格、單價及配送資訊快照；後台改價不會改變歷史成交資料。付款、發票與出貨狀態分開追蹤。

```text
建立訂單           → 待付款；目前不保留庫存
模擬付款成功       → 再次檢查庫存 → 扣庫存 → 模擬開票 → 備貨
付款失敗／取消     → 不扣庫存、不開票
重複成功通知       → 略過重複處理
逾時後收到成功通知 → 標記衝突，待人工處理
```

目前是單程序 JSON 示範儲存，沒有資料庫交易、資料列鎖、待付款庫存保留及自動逾時排程，不能直接作為正式電商交易系統。

## 使用技術

- Node.js 22.12 以上；GitHub Actions 使用 Node.js 24。
- React 19、TypeScript 7。
- Vite 8、Tailwind CSS 4。
- Express 4、tsx、dotenv。
- Lucide React 圖示。
- 本機 JSON 資料保存與瀏覽器 sessionStorage 展示資料。

實際安裝版本以 `package-lock.json` 為準。

## 快速開始

### Windows PowerShell

```powershell
git clone https://github.com/akira0414/fresh-meat-store.git
cd fresh-meat-store
npm.cmd ci --ignore-scripts
Copy-Item .env.example .env
npm.cmd run dev
```

### macOS／Linux

```bash
git clone https://github.com/akira0414/fresh-meat-store.git
cd fresh-meat-store
npm ci --ignore-scripts
cp .env.example .env
npm run dev
```

開啟 [本機商店](http://127.0.0.1:4310)。本專案不需要 Gemini 或其他 AI API 金鑰。

| 頁面 | 本機網址 |
| --- | --- |
| 商店首頁 | <http://127.0.0.1:4310/> |
| 會員中心 | <http://127.0.0.1:4310/member> |
| 店家後台 | <http://127.0.0.1:4310/admin> |
| 專案規格與平台比較 | <http://127.0.0.1:4310/specs> |

結帳請從購物車選擇配送溫層後進入。

### 建置與執行

```bash
npm run lint
npm run build
npm start
```

`npm start` 使用 Express 提供 `dist/` 與 API。`npm run preview` 只提供前端靜態資源，無法取代完整 API 服務。

### 預覽 GitHub Pages 版本

```bash
npm run build:pages
npm run preview:pages
```

使用終端機顯示的預覽位址，開啟 `/fresh-meat-store/`。展示版採 Hash 路由，例如：

- [會員展示](https://akira0414.github.io/fresh-meat-store/#/member)
- [管理後台展示](https://akira0414.github.io/fresh-meat-store/#/admin)
- [專案規格](https://akira0414.github.io/fresh-meat-store/#/specs)

## 展示帳號

不需要共用密碼，使用介面的一鍵展示入口：

| 角色 | 入口 | 用途 |
| --- | --- | --- |
| 一般會員 | 會員中心的「示範會員一鍵登入」 | 購物、結帳、訂單與地址畫面 |
| 店長 | 後台的「以最高管理員（店長）檢視後台」 | 完整後台預覽；本機版可管理資料 |
| 營運人員 | 後台的「以營運／倉管人員檢視後台」 | 營運角色畫面與功能範圍 |

這些入口只用於展示，不是正式身分驗證。預設本機服務只監聽 `127.0.0.1`，請勿直接將示範 Express 服務公開。

## 資料與環境設定

```env
HOST=127.0.0.1
PORT=4310
APP_URL=http://127.0.0.1:4310
ENABLE_INDEXING=false
VITE_ENABLE_INDEXING=false
```

- 商店資料：`data/store.json`；上傳圖片：`data/uploads/`。
- 備份與還原時必須同時保留 JSON 與圖片。
- 登入狀態於同一分頁重新整理後恢復；本機伺服器重啟後需重新登入。
- `.env`、本機營運資料、圖片上傳、日誌、`node_modules/` 與建置輸出不提交至 Git。
- `.env.pages` 僅含公開的展示旗標，沒有金鑰，可以提交。
- 展示預設關閉搜尋收錄；正式上線前另確認 SEO 與索引設定。

詳細本機操作請見 [LOCAL_SETUP.md](LOCAL_SETUP.md)。

會員驗證、訂單、出貨與退款等通知文案請見 [電商郵件範本](docs/email-templates.md)。

## API 概覽

以下僅為本機 API；GitHub Pages 不提供遠端 API。

| 方法 | 路徑 | 用途 |
| --- | --- | --- |
| GET | `/api/store/bootstrap` | 公開商品、分類、配送與內容 |
| POST | `/api/shipping/calculate` | 配送與運費試算 |
| POST | `/api/auth/register`、`/api/auth/login` | 示範會員註冊與登入 |
| GET | `/api/member/orders` | 會員本人訂單 |
| POST | `/api/orders` | 建立訂單快照 |
| POST | `/api/payments/webhook-simulate` | 模擬付款結果 |
| GET | `/api/admin/overview` | 管理資料總覽 |
| POST | `/api/admin/products`、`/api/admin/uploads` | 商品建檔、圖片上傳 |
| PUT | `/api/admin/products/:id`、`/api/admin/cms` | 商品與內容維護 |

需登入的 API 使用 Bearer token；本機模擬付款端點不可當成正式金流 webhook。

## GitHub Pages 部署

工作流程：[`.github/workflows/pages.yml`](.github/workflows/pages.yml)。

1. 在儲存庫的 **Settings → Pages → Source** 選擇 **GitHub Actions**。
2. 推送至 `main` 後，自動安裝依賴、執行型別檢查並建置本機版與 Pages 版。
3. 將 `dist-pages/` 作為 Pages artifact 部署。
4. 在 [Actions](https://github.com/akira0414/fresh-meat-store/actions) 查看執行結果。

目前 Pages base path 為 `/fresh-meat-store/`。若更名儲存庫，須同步調整 `vite.config.ts`、README 與 sitemap 的展示網址。

## 驗證與功能界線

已於本機驗證商品展示、手機／平板／桌機排版、購物車、會員狀態恢復、後台圖片上傳、模擬付款及訂單價格快照。Pages 展示另驗證子目錄圖片載入、Hash 路由、重新整理與無 API 伺服器的購物流程。

正式上線仍需完成：

- 真實品牌、商品、食品標示、圖片使用權、物流與政策確認。
- 正式會員驗證、工作階段到期、寄信與帳號管理。
- 信用卡收單及電子發票服務商申請與正式介接。
- 資料庫、庫存保留、交易一致性、自動逾時及背景工作。
- 正式退款、發票作廢／折讓、對帳、備份復原與完整驗收。

儲存庫目前未宣告開源授權；程式與圖片的再利用權限請另行確認。
