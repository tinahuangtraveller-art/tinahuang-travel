// Fails the build when an article's {% Affiliate slug="..." /%} points at a
// slug that does not exist on disk in src/content/affiliates/. Catches the
// Keystatic rename footgun — renaming an affiliate entry does not update
// Markdoc references, so without this, the frontend silently falls back to
// the "合作連結整理中" pending UI.

import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const AFFILIATES_DIR = "src/content/affiliates";
const ARTICLES_DIR = "src/content/articles";
const AFFILIATE_RE = /\{%\s*Affiliate\s+slug="([^"]+)"\s*\/%\}/g;

// Astro 5 glob loader lowercases entry IDs, so comparison must also
// lowercase both sides — otherwise a filename with uppercase KIX looks
// valid to this check but fails at runtime (getEntry returns null).
const validSlugs = new Set(
  readdirSync(AFFILIATES_DIR)
    .filter((f) => f.endsWith(".yaml"))
    .map((f) => f.slice(0, -".yaml".length).toLowerCase()),
);

const broken = [];
for (const file of readdirSync(ARTICLES_DIR).filter((f) => f.endsWith(".mdoc"))) {
  const path = join(ARTICLES_DIR, file);
  const lines = readFileSync(path, "utf8").split("\n");
  for (let i = 0; i < lines.length; i++) {
    for (const m of lines[i].matchAll(AFFILIATE_RE)) {
      if (!validSlugs.has(m[1].toLowerCase())) {
        broken.push({ file, line: i + 1, slug: m[1] });
      }
    }
  }
}

if (broken.length) {
  console.error("\n❌ Markdoc {% Affiliate %} 指向不存在的 slug：\n");
  for (const b of broken) {
    console.error(`  ${b.file}:${b.line}`);
    console.error(`    slug="${b.slug}"`);
  }
  console.error(
    `\n修法：到 Keystatic 後台檢查「聯盟商品」，確認 slug 拼寫；或更新文章內的 Markdoc slug。\n`,
  );
  process.exit(1);
}

console.log(
  `✅ 聯盟連結檢查通過（${validSlugs.size} 個聯盟商品，全部文章引用皆對應到檔案）`,
);
