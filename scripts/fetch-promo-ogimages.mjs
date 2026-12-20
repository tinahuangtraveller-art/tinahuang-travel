// Build-time script: for each sidebar-promo missing a manual `image`,
// fetch the page's og:image (following redirects), resize/compress via sharp,
// and save to public/images/promos/_auto/{slug}.webp. Writes a manifest so
// the component can fall back from manual → auto → emoji → text.
//
// Why a manifest instead of writing back to the YAML: the YAML is edited
// through Keystatic; auto-fetched images are build artifacts (idempotent,
// regenerable) and shouldn't appear as spurious diffs in the content source.

import { readdir, readFile, writeFile, mkdir, stat } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parse as parseYaml } from "yaml";
import sharp from "sharp";

const __dirname = resolve(fileURLToPath(import.meta.url), "..");
const projectRoot = resolve(__dirname, "..");
const PROMOS_DIR = resolve(projectRoot, "src/content/sidebar-promos");
const AUTO_DIR = resolve(projectRoot, "public/images/promos/_auto");
const MANIFEST = resolve(projectRoot, "src/data/promo-image-manifest.json");

const MAX_WIDTH = 800;
const QUALITY = 78;
const UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36";

async function loadPromos() {
  if (!existsSync(PROMOS_DIR)) return [];
  const files = (await readdir(PROMOS_DIR)).filter((f) => f.endsWith(".yaml"));
  const out = [];
  for (const file of files) {
    const slug = file.slice(0, -".yaml".length).toLowerCase();
    const raw = await readFile(join(PROMOS_DIR, file), "utf8");
    out.push({ slug, data: parseYaml(raw) ?? {} });
  }
  return out;
}

async function loadManifest() {
  try {
    return JSON.parse(await readFile(MANIFEST, "utf8"));
  } catch {
    return {};
  }
}

function pickOgImage(html) {
  // Grab the first og:image; order-independent attribute match.
  const re =
    /<meta\s+[^>]*?(?:property|name)=["']og:image(?::secure_url)?["'][^>]*>/gi;
  for (const m of html.matchAll(re)) {
    const tag = m[0];
    const content = tag.match(/content=["']([^"']+)["']/i);
    if (content?.[1]) return content[1];
  }
  return null;
}

async function fetchOgImage(url) {
  const res = await fetch(url, {
    headers: { "user-agent": UA, accept: "text/html,*/*" },
    redirect: "follow",
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const html = await res.text();
  const og = pickOgImage(html);
  if (!og) throw new Error("no og:image");
  // Resolve relative og:image against final URL
  return new URL(og, res.url).toString();
}

async function downloadToWebp(imgUrl, outPath) {
  const res = await fetch(imgUrl, { headers: { "user-agent": UA } });
  if (!res.ok) throw new Error(`image HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  await sharp(buf)
    .rotate()
    .resize({ width: MAX_WIDTH, withoutEnlargement: true, fit: "inside" })
    .webp({ quality: QUALITY, effort: 5 })
    .toFile(outPath);
  return (await stat(outPath)).size;
}

async function main() {
  const promos = await loadPromos();
  if (promos.length === 0) {
    console.log("ℹ️  No sidebar-promos yet — skipping og:image fetch.");
    return;
  }

  await mkdir(AUTO_DIR, { recursive: true });
  const manifest = await loadManifest();
  let fetched = 0;
  let skipped = 0;
  let failed = 0;

  for (const { slug, data } of promos) {
    if (data?.active === false) continue;
    // Manual image set → nothing to do.
    if (data?.image) {
      // Clean stale auto-entry so render falls through to manual.
      if (manifest[slug]) delete manifest[slug];
      skipped++;
      continue;
    }
    const outPath = join(AUTO_DIR, `${slug}.webp`);
    const publicPath = `/images/promos/_auto/${slug}.webp`;

    // Already cached in manifest and file on disk → skip.
    if (manifest[slug]?.path === publicPath && existsSync(outPath)) {
      skipped++;
      continue;
    }

    const fetchUrl = data?.productUrl || data?.url;
    if (!fetchUrl) {
      console.warn(`  ⚠️  ${slug}: no url, skipped`);
      failed++;
      continue;
    }

    try {
      const og = await fetchOgImage(fetchUrl);
      const size = await downloadToWebp(og, outPath);
      manifest[slug] = { path: publicPath, source: og, fetchedAt: new Date().toISOString() };
      console.log(
        `  ✓ ${slug} → ${(size / 1024).toFixed(0)}KB (from og:image)`
      );
      fetched++;
    } catch (err) {
      console.warn(`  ⚠️  ${slug}: ${err.message}`);
      failed++;
    }
  }

  // Drop manifest entries for promos that no longer exist.
  const liveSlugs = new Set(promos.map((p) => p.slug));
  for (const slug of Object.keys(manifest)) {
    if (!liveSlugs.has(slug)) delete manifest[slug];
  }

  await mkdir(resolve(projectRoot, "src/data"), { recursive: true });
  await writeFile(MANIFEST, JSON.stringify(manifest, null, 2) + "\n", "utf8");

  console.log(
    `\nPromo og:image: ${fetched} fetched, ${skipped} cached, ${failed} failed.`
  );

  // Surface which promos will render as emoji/text so she can decide
  // whether to upload a real image via Keystatic. Not a build failure —
  // emoji mode is a legit fallback, this is just a nudge.
  const missing = promos.filter(({ slug, data }) => {
    if (data?.active === false) return false;
    if (data?.image) return false;
    return !manifest[slug]?.path;
  });
  if (missing.length > 0) {
    console.log(
      `\nℹ️  ${missing.length} 張促銷卡沒有圖片，會 render 成 emoji / 文字模式：`
    );
    for (const { slug, data } of missing) {
      const mode = data?.emoji ? "emoji" : "text";
      console.log(
        `   · ${slug} (${mode}) — 進 Keystatic「側欄 / Mobile 推薦」上傳商品圖可改善轉換`
      );
    }
  }
}

main().catch((err) => {
  console.error("❌ Promo og:image script failed:", err);
  process.exit(0); // soft-fail: never block build on promo image fetch
});
