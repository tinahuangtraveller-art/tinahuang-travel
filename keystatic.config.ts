import { config, fields, collection, singleton } from "@keystatic/core";
import { block, inline, wrapper } from "@keystatic/core/content-components";

const isProd = process.env.NODE_ENV === "production";

export default config({
  storage: isProd
    ? {
        kind: "github",
        repo: {
          owner: "tinahuangtraveller-art",
          name: "tinahuang-travel",
        },
      }
    : {
        kind: "local",
      },
  ui: {
    brand: { name: "黃踢那後台" },
  },
  singletons: {
    homepage: singleton({
      label: "首頁開頭（Hero 文案）",
      path: "src/data/homepage/",
      format: { data: "json" },
      schema: {
        heroHeadline: fields.text({
          label: "大標",
          description:
            "首頁最上方那句粗體的話。例：每次更新，都可能是你的下一趟旅行。",
          multiline: true,
          validation: { length: { min: 1 } },
        }),
        heroSubline: fields.text({
          label: "小標",
          description:
            "大標下方的灰字補充，一到兩句話。例：日本、台灣的真實旅行體驗、自由行攻略、住宿心得與行前準備。",
          multiline: true,
          validation: { length: { min: 1 } },
        }),
      },
    }),
    author: singleton({
      label: "作者資訊（側欄 / AuthorCard）",
      path: "src/data/author/",
      format: { data: "json" },
      schema: {
        bio: fields.object(
          {
            hook: fields.text({
              label: "Hook（首頁側欄的強調標題）",
              description: "例：2026 裸辭了 👀",
              validation: { length: { min: 1 } },
            }),
            body: fields.text({
              label: "Body（首頁側欄的完整介紹）",
              description: "一到兩句話的自我介紹",
              multiline: true,
              validation: { length: { min: 1 } },
            }),
            now: fields.text({
              label: "現在",
              description: "顯示在首頁側欄的「🇯🇵 現在：」後面。例：帶媽京都 30 天",
              validation: { length: { min: 1 } },
            }),
            content: fields.text({
              label: "內容關鍵字",
              description: "顯示在首頁側欄的「🏨 內容：」後面。例：台日旅行・在地故事・實住旅宿",
              validation: { length: { min: 1 } },
            }),
            compactHook: fields.text({
              label: "Hook（文章頁側欄的強調標題）",
              description: "一句話版本的開頭，用粗體顯示。例：2026 裸辭中",
              validation: { length: { min: 1 } },
            }),
            compactBody: fields.text({
              label: "Body（文章頁側欄的完整內文）",
              description: "一句話版本，寫完整句包含現在在做什麼。例：給自己一年挑戰靠旅行與攝影養活自己。現在：帶媽京都 30 天。",
              multiline: true,
              validation: { length: { min: 1 } },
            }),
          },
          { label: "自我介紹（Bio）" }
        ),
        social: fields.object(
          {
            instagram: fields.url({
              label: "Instagram",
              description: "完整網址，例：https://www.instagram.com/tinahuang.traveller/",
            }),
            instagramDM: fields.url({
              label: "Instagram DM 快速連結",
              description: "ig.me/m/... 之類可以直開私訊的連結",
            }),
            threads: fields.url({ label: "Threads" }),
            facebook: fields.url({ label: "Facebook" }),
            lineCommunity: fields.url({
              label: "LINE 社群邀請連結",
              description: "reurl 或官方邀請網址",
            }),
            email: fields.text({
              label: "合作邀約 Email",
              description: "不是網址，就填 email 本身",
            }),
          },
          { label: "社群與聯絡" }
        ),
      },
    }),
  },

  collections: {
    sidebarPromos: collection({
      label: "側欄 / Mobile 推薦",
      slugField: "title",
      path: "src/content/sidebar-promos/*",
      format: { data: "yaml" },
      columns: ["title", "platform", "category"],
      schema: {
        title: fields.slug({
          name: {
            label: "商品名稱",
            description:
              "會顯示在側欄推薦卡與 /travel-gear 清單。例：Osprey 32L 旅行袋",
          },
          slug: {
            label: "slug（自動產生）",
            generate: (name) =>
              name
                .toLowerCase()
                .replace(/[^a-z0-9ぁ-ゟ゠-ヿ㐀-䶿一-鿿-]+/g, "-")
                .replace(/-+/g, "-")
                .replace(/^-|-$/g, ""),
          },
        }),
        platform: fields.select({
          label: "平台",
          options: [
            { label: "Klook", value: "klook" },
            { label: "蝦皮 Shopee", value: "shopee" },
            { label: "KKday", value: "kkday" },
            { label: "Amazon", value: "amazon" },
            { label: "其他", value: "other" },
          ],
          defaultValue: "klook",
        }),
        url: fields.url({
          label: "聯盟連結",
          description: "點擊會導向的 URL（通常是分潤短連結）",
        }),
        blurb: fields.text({
          label: "一句話描述",
          description: "80 字內，用編輯口氣，不要促銷字。例：我每次日本採買戰利品都塞得下",
          multiline: true,
          validation: { length: { max: 80 } },
        }),
        image: fields.image({
          label: "商品圖（可留空，自動抓 og:image）",
          description:
            "留空的話，build 時會從連結自動抓 og:image。想用更漂亮的素材再手動上傳。",
          directory: "public/images/promos",
          publicPath: "/images/promos/",
        }),
        emoji: fields.text({
          label: "Emoji（沒圖時的 fallback）",
          description: "例：🧳 🎟️ 📱。留空會用純文字卡。",
        }),
        productUrl: fields.url({
          label: "商品原始網址（可選）",
          description:
            "如果「聯盟連結」是短網址/追蹤網址抓不到 og:image，貼一個原始商品頁 URL",
        }),
        targetCountry: fields.select({
          label: "投放國家",
          description: "控制哪些國家的文章會顯示這張卡",
          options: [
            { label: "不限（所有文章）", value: "any" },
            { label: "日本", value: "japan" },
            { label: "台灣", value: "taiwan" },
          ],
          defaultValue: "any",
        }),
        targetTags: fields.array(fields.text({ label: "標籤" }), {
          label: "投放標籤（可選）",
          description:
            "只在文章 tags 包含其中之一時顯示。全空 = 不限制標籤。",
          itemLabel: (p) => p.value,
        }),
        category: fields.select({
          label: "分類（/travel-gear 分組用）",
          options: [
            { label: "🧳 旅行用品 Gear", value: "gear" },
            { label: "🎟️ 行程 Tour", value: "tour" },
            { label: "🚆 交通券 Pass", value: "pass" },
            { label: "📱 eSIM / 網路", value: "esim" },
            { label: "其他", value: "other" },
          ],
          defaultValue: "gear",
        }),
        priority: fields.integer({
          label: "優先度",
          description: "同規則下數字大的先出現",
          defaultValue: 0,
        }),
        active: fields.checkbox({
          label: "顯示",
          description: "取消勾選會整張卡下架（不會出現在任何文章或 hub 頁）",
          defaultValue: true,
        }),
      },
    }),

    affiliates: collection({
      label: "聯盟商品",
      slugField: "title",
      path: "src/content/affiliates/*",
      format: { data: "yaml" },
      columns: ["title", "platform"],
      schema: {
        title: fields.slug({
          name: {
            label: "商品名稱",
            description:
              "會顯示在文章的聯盟 CTA 連結與後台下拉選單。例：klook 嵯峨野觀光小火車預約",
          },
          slug: {
            label: "slug（自動產生，建議別手改）",
            description:
              "從商品名稱自動產生，& + ｜ 空格 ( ) 、 。等符號會換成 -。⚠️ 建立後請勿改名；改名會讓既有文章內的聯盟連結全部斷鏈。",
            generate: (name) =>
              name
                .toLowerCase()
                .replace(
                  /[^a-z0-9぀-ゟ゠-ヿ㐀-䶿一-鿿-]+/g,
                  "-"
                )
                .replace(/-+/g, "-")
                .replace(/^-|-$/g, ""),
          },
        }),
        platform: fields.select({
          label: "平台（僅後台使用，前台不顯示）",
          options: [
            { label: "Klook", value: "klook" },
            { label: "KKday", value: "kkday" },
            { label: "Travelpayouts", value: "travelpayouts" },
            { label: "其他", value: "other" },
          ],
          defaultValue: "klook",
        }),
        url: fields.url({
          label: "聯盟連結",
          description: "空白時前端會顯示「合作連結整理中」",
        }),
        note: fields.text({
          label: "內部備註（不會顯示）",
          multiline: true,
        }),
      },
    }),

    articles: collection({
      label: "攻略文章",
      slugField: "title",
      path: "src/content/articles/*",
      format: { contentField: "content" },
      entryLayout: "content",
      columns: ["title", "city", "status"],
      previewUrl: "/articles/{slug}",
      schema: {
        title: fields.slug({
          name: {
            label: "標題",
            validation: { length: { min: 1, max: 100 } },
          },
          slug: {
            label: "網址 slug（英文 kebab-case）",
          },
        }),

        excerpt: fields.text({
          label: "摘要",
          description: "80 字內，顯示在卡片與 SEO description",
          multiline: true,
          validation: { length: { max: 100 } },
        }),

        cover: fields.image({
          label: "封面圖",
          directory: "public/images/covers",
          publicPath: "/images/covers/",
        }),

        coverFocal: fields.select({
          label: "封面重點位置",
          description:
            "封面會被裁成寬扁的比例（手機 16:9、桌機 21:9）。選主體所在位置，就不會被切掉。",
          options: [
            { label: "置中（預設）", value: "center" },
            { label: "上", value: "top" },
            { label: "下", value: "bottom" },
            { label: "左", value: "left" },
            { label: "右", value: "right" },
            { label: "左上", value: "top-left" },
            { label: "右上", value: "top-right" },
            { label: "左下", value: "bottom-left" },
            { label: "右下", value: "bottom-right" },
          ],
          defaultValue: "center",
        }),

        date: fields.date({
          label: "發布日期",
          defaultValue: { kind: "today" },
        }),

        updated: fields.date({ label: "更新日期" }),

        country: fields.select({
          label: "國家",
          options: [
            { label: "日本", value: "japan" },
            { label: "台灣", value: "taiwan" },
          ],
          defaultValue: "japan",
        }),

        region: fields.text({ label: "地區（region）" }),
        city: fields.text({ label: "城市" }),
        area: fields.text({ label: "細部地區" }),

        type: fields.select({
          label: "文章類型",
          options: [
            { label: "攻略 Guide", value: "guide" },
            { label: "住宿 Stay", value: "stay" },
            { label: "美食 Food", value: "food" },
            { label: "行前知識 Tips", value: "tips" },
            { label: "交通 Transport", value: "transport" },
          ],
          defaultValue: "guide",
        }),

        status: fields.select({
          label: "內容狀態",
          options: [
            { label: "🧳 親身體驗", value: "experienced" },
            { label: "📋 資料整理", value: "researched" },
            { label: "🤝 商業合作", value: "sponsored" },
          ],
          defaultValue: "experienced",
        }),

        tags: fields.array(fields.text({ label: "標籤" }), {
          label: "標籤",
          itemLabel: (p) => p.value,
        }),

        locationsImport: fields.text({
          label: "📥 批次匯入景點（貼完存檔，30 秒後自動展開到下方景點清單）",
          description:
            "請 ChatGPT 輸出以下格式（YAML items，一個景點一個區塊，縮排用 2 空格）：\n\n- id: shirahige-shrine\n  name: 白鬚神社\n  gmaps: https://maps.app.goo.gl/XpmsSS61xbzmdm8H7\n  category: attraction\n\ncategory 可選：attraction / food / stay / transport。存檔後 CI 會自動把 items append 到景點清單、補 lat/lng、並清空本欄位。要單筆手動補的話用下方「新增景點」按鈕。",
          multiline: true,
        }),

        locations: fields.array(
          fields.object({
            id: fields.text({ label: "ID (kebab-case)" }),
            name: fields.text({ label: "地點名稱" }),
            gmaps: fields.url({
              label: "Google Maps 連結",
              description:
                "從 Google Maps app 點「分享」複製 maps.app.goo.gl/... 短網址貼進來。存檔後 CI 會自動解析座標補到 lat/lng。",
            }),
            category: fields.select({
              label: "類型",
              options: [
                { label: "📍 景點", value: "attraction" },
                { label: "🍽 美食", value: "food" },
                { label: "🏨 住宿", value: "stay" },
                { label: "🚉 交通", value: "transport" },
              ],
              defaultValue: "attraction",
            }),
            lat: fields.number({
              label: "lat（可留空，CI 自動填）",
              description: "填了 Google Maps 連結就不用自己填這個",
            }),
            lng: fields.number({
              label: "lng（可留空，CI 自動填）",
              description: "填了 Google Maps 連結就不用自己填這個",
            }),
          }),
          {
            label: "景點清單",
            itemLabel: (p) => p.fields.name.value || "新景點",
          }
        ),

        stay: fields.conditional(
          fields.checkbox({ label: "是住宿文章 (stay)" }),
          {
            true: fields.object({
              shortName: fields.text({ label: "住宿簡稱" }),
              checkInDate: fields.text({ label: "入住月份 YYYY-MM" }),
              rooms: fields.text({ label: "房型描述" }),
              priceRange: fields.select({
                label: "價位",
                options: [
                  { label: "$", value: "$" },
                  { label: "$$", value: "$$" },
                  { label: "$$$", value: "$$$" },
                  { label: "$$$$", value: "$$$$" },
                ],
                defaultValue: "$$",
              }),
            }),
            false: fields.empty(),
          }
        ),

        deal: fields.conditional(
          fields.checkbox({ label: "有商業合作優惠 (deal)" }),
          {
            true: fields.object({
              active: fields.checkbox({ label: "進行中", defaultValue: true }),
              label: fields.text({ label: "標籤 (ex: 粉絲專屬)" }),
              discount: fields.text({ label: "折扣描述" }),
              code: fields.text({ label: "折扣碼" }),
              validUntil: fields.date({ label: "到期日" }),
              bookingUrl: fields.url({ label: "訂房連結" }),
            }),
            false: fields.empty(),
          }
        ),

        draft: fields.checkbox({
          label: "草稿",
          description:
            "寫作中。列表隱藏，但 preview 按鈕還能打開預覽頁（noindex，Google 不會收錄）。發布時取消勾選。",
        }),

        unpublished: fields.checkbox({
          label: "下架",
          description:
            "團購／活動結束要關掉文章。列表隱藏，網址直接 404。已發布過的文章要下架用這個。",
        }),

        isFeatured: fields.checkbox({
          label: "首頁本月精選（整個網站只會顯示最新一篇勾選的）",
        }),

        content: fields.markdoc({
          label: "文章內文",
          extension: "mdoc",
          options: {
            image: {
              directory: "public/images",
              publicPath: "/images/",
            },
          },
          components: {
            Figure: block({
              label: "圖片",
              description: "可控制大小與對齊的圖片。小/中/靠左/靠右 時文字會自動環繞。",
              schema: {
                src: fields.image({
                  label: "圖片",
                  directory: "public/images/content",
                  publicPath: "/images/content/",
                  description: "沒傳的話會顯示「圖片待補」佔位框，不會擋 build",
                }),
                alt: fields.text({
                  label: "替代文字 (alt)",
                  description: "描述圖片內容，SEO + 無障礙都需要",
                }),
                size: fields.select({
                  label: "大小",
                  options: [
                    { label: "小 (~40%)", value: "sm" },
                    { label: "中 (~60%)", value: "md" },
                    { label: "大 (~85%)", value: "lg" },
                    { label: "滿版", value: "full" },
                  ],
                  defaultValue: "md",
                }),
                align: fields.select({
                  label: "位置",
                  options: [
                    { label: "置中", value: "center" },
                    { label: "靠左 (文繞圖右)", value: "left" },
                    { label: "靠右 (文繞圖左)", value: "right" },
                  ],
                  defaultValue: "center",
                }),
                caption: fields.text({
                  label: "圖說 (可選)",
                }),
              },
            }),
            Affiliate: inline({
              label: "聯盟商品連結",
              description: "從下拉選擇聯盟商品，會自動 render 成樣式化的 CTA 連結",
              schema: {
                slug: fields.relationship({
                  label: "聯盟商品",
                  collection: "affiliates",
                  validation: { isRequired: true },
                }),
              },
            }),
            PhotoGrid: wrapper({
              label: "照片網格（進階：wrapper 模式）",
              description:
                "舊版用法：包住 2 或 3 張並排的圖片。要插入 Figure 或 markdown 圖片當子元素。新文章建議改用「照片並排」更快。",
              schema: {
                cols: fields.select({
                  label: "欄數",
                  options: [
                    { label: "2 欄", value: "2" },
                    { label: "3 欄", value: "3" },
                  ],
                  defaultValue: "2",
                }),
              },
            }),
            PhotoRow: block({
              label: "照片並排（2–3 張）",
              description:
                "一鍵選 2–3 張圖直接並排。第 3 張留空就是 2 欄；填了就變 3 欄。",
              schema: {
                img1Src: fields.image({
                  label: "第 1 張",
                  directory: "public/images/content",
                  publicPath: "/images/content/",
                }),
                img1Alt: fields.text({
                  label: "第 1 張 alt",
                  description: "描述這張圖（SEO + 無障礙）",
                }),
                img2Src: fields.image({
                  label: "第 2 張",
                  directory: "public/images/content",
                  publicPath: "/images/content/",
                }),
                img2Alt: fields.text({
                  label: "第 2 張 alt",
                }),
                img3Src: fields.image({
                  label: "第 3 張（留空就是 2 欄）",
                  directory: "public/images/content",
                  publicPath: "/images/content/",
                }),
                img3Alt: fields.text({
                  label: "第 3 張 alt",
                }),
              },
            }),
          },
        }),
      },
    }),
  },
});
