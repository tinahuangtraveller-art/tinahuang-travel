# 用 Claude 架一個類似的部落格

> 這份文件可以直接貼進 **Claude Code** 當作 prompt。
> 架構是實戰跑過的：Astro + Keystatic + Cloudflare Workers，零資料庫、零固定成本、商用合法。

---

## 一、動手前先搞定這 3 件事（Claude 做不了）

這些是**帳號 / 人工操作**，Claude Code 跑不動，請先自己弄好：

1. **Cloudflare 帳號**
   - 到 [dash.cloudflare.com](https://dash.cloudflare.com) 註冊
   - 建一個 Worker（隨便命名）
   - 記下 Account ID

2. **GitHub repo**
   - 先建好一個空 repo
   - 等等要把 repo 位置告訴 Claude

3. **Keystatic GitHub App**（最卡的一步）
   - 到 `github.com/settings/apps/new` 建新 app
   - Callback URL：`https://<你的domain>/api/keystatic/github/oauth/callback`
   - 拿到 **Client ID + Secret** 之後要塞進 `wrangler.jsonc` 的 vars

---

## 二、貼給你 Claude 的 prompt

複製下面整段，貼進 Claude Code：

````markdown
我想用 Astro 架一個內容導向的部落格，請你幫我從零建起來。
技術選型我已經決定，請照做，不用再提議替代方案。

## 技術堆疊

- Astro 7（SSR mode，`output: "server"`）
- React 19（只用在需要互動的 island）
- Tailwind CSS v4
- Markdoc（文章內容，不用 MDX，比較安全）
- Keystatic（Git-based CMS，絕對不要帶資料庫）
- `@astrojs/cloudflare` adapter → 部署 Cloudflare Workers
- `@astrojs/sitemap`

## 為什麼是這組

- **零資料庫**：內容存成 `.mdoc` / `.json` / `.yaml`，git 就是備份
- **零固定成本**:Cloudflare Workers 免費版明文允許商用
- **單一真實來源**：本地編輯和 Keystatic 網頁後台改的是同一份檔案

## Cloudflare 設定

- 部署到 `*.workers.dev` 子網域（免費，不用買 domain）
- `wrangler.jsonc` 加 `compatibility_flags: ["nodejs_compat"]`
- 開一個 **KV namespace** 綁定 `SESSION`，給 Keystatic 認證用
- Keystatic 用 **GitHub Storage Mode**
  （我自己會去 GitHub 註冊一個 Keystatic GitHub App，Client ID / Secret 會填進環境變數）

## 內容模型

請開這幾個 Keystatic collection / singleton：

### `articles` (collection, mdoc)

- 必要欄位：`title`, `slug`, `excerpt`, `cover`, `date`, `country`, `city`, `tags`, `draft` (checkbox), `unpublished` (checkbox)
- 自訂 Markdoc 元件：
  - **Figure**：圖片 + 大小 (sm/md/lg/full) + 對齊 (center/left/right) + 圖說
  - **PhotoRow**：2–3 張並排
  - **Affiliate**：下拉選 affiliate，自動 render 成樣式化 CTA

### `affiliates` (collection, yaml)

- 欄位：`title` (slug), `platform`, `url`, `note`

### `author` (singleton, json)

- 欄位：`bio.hook`, `bio.body`, `bio.now`, `bio.content`，加 `social` 物件

### `homepage` (singleton, json)

- 欄位：`heroHeadline`, `heroSubline`

## 圖片處理（這點很重要，請務必做）

寫一個 GitHub Actions workflow `.github/workflows/post-process.yml`：

- **Trigger**：push 到 main，路徑 `public/images/**/*.{jpg,jpeg,png}`
- 用 **sharp** 把原圖轉成 webp（max 1200px、quality 72）
- `unlink` 刪掉原圖
- 掃 `src/content/articles/**/*.mdoc` 把 `.jpg` / `.png` 引用改成 `.webp`
- 用 `github-actions[bot]` 身分自動 commit 回 main，訊息加 `[skip ci]`

這樣後台上傳 jpg 會自動壓成 webp，working tree 永遠乾淨。

## SEO 必備

- 每頁 **canonical URL**（指向 `Astro.site` 全網址）
- `og:image`、`og:title`、`og:description`
- `sitemap.xml` + `robots.txt`
- `<html lang="zh-Hant-TW">`

## 開發流程

請一步一步做，每做完一塊暫停讓我確認：

1. **Scaffold**（astro + 所有 integrations + `wrangler.jsonc`）
2. **Layout.astro**（header + footer + SEO meta）
3. **Keystatic config + collections**
4. **文章列表頁 + 單篇頁 + homepage**
5. **GitHub Actions 圖片壓縮 workflow**
6. **部署到 Cloudflare Workers**（我會提供 CF account ID）

## 需要我自己做的事

- Cloudflare 帳號 + 建 Worker + 建 KV namespace
- GitHub repo + 註冊 Keystatic GitHub App
- 填環境變數：`KEYSTATIC_GITHUB_CLIENT_ID` 等

開始吧，先用 `npm create astro@latest` 建專案，然後逐項裝上面的 integrations。
````

---

## 三、這份 prompt 的設計思路（可以自己調）

| 設計 | 為什麼這樣寫 |
|---|---|
| 「請照做，不用提議替代方案」 | 不然 Claude 每個路口都會問「要不要 Vercel？要不要 Decap CMS？」，會被問到煩 |
| 列出「為什麼是這組」 | Claude 做細節決策時知道你在乎什麼（備份、成本、單一來源），不會偷偷加 DB |
| CI 的細節寫死 | 圖片壓縮是這架構的靈魂，講不清楚 Claude 不會主動做 |
| 留兩個 singleton (`author` / `homepage`) | 常見的「後台可編輯文案」pattern，照抄就好 |

如果你是比較新手、不想自己想內容模型，可以把 `city` / `country` 這類旅遊欄位拿掉，改成你自己主題的欄位就好（例如寫美食部落格可以是 `restaurant`、`cuisine`；寫健身可以是 `muscle_group`、`difficulty`）。

---

## 四、常見會卡住的點

1. **Keystatic GitHub App 的 callback URL** 要跟實際部署的 URL 一致。先部署再回來改 App 的 callback URL 設定。
2. **Cloudflare Workers 的 KV namespace** 要在 dashboard 建好，拿到 ID 填進 `wrangler.jsonc` 的 `kv_namespaces.id`。
3. **nodejs_compat flag** 一定要開，不然 Keystatic 相關 server code 會跑不動。
4. **第一次部署 Keystatic 後台會 500**：通常是環境變數沒設齊，檢查 Cloudflare Workers 的 Variables 設定。
