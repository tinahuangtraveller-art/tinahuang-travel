import { getCollection, type CollectionEntry } from "astro:content";
import manifest from "../data/promo-image-manifest.json";

export type PromoEntry = CollectionEntry<"sidebarPromos">;

export type ResolvedPromo = {
  slug: string;
  title: string;
  platform: PromoEntry["data"]["platform"];
  url: string;
  blurb: string;
  image: string | null;
  emoji: string | null;
  category: PromoEntry["data"]["category"];
  targetCountry: PromoEntry["data"]["targetCountry"];
  targetTags: string[];
  priority: number;
  renderMode: "image" | "emoji" | "text";
};

const imageManifest = manifest as Record<string, { path: string }>;

export const platformLabel: Record<
  PromoEntry["data"]["platform"],
  string
> = {
  klook: "Klook",
  shopee: "蝦皮",
  kkday: "KKday",
  amazon: "Amazon",
  other: "推薦",
};

export const categoryLabel: Record<
  PromoEntry["data"]["category"],
  { emoji: string; label: string }
> = {
  gear: { emoji: "🧳", label: "旅行用品" },
  tour: { emoji: "🎟️", label: "行程推薦" },
  pass: { emoji: "🚆", label: "交通票券" },
  esim: { emoji: "📱", label: "網路 eSIM" },
  other: { emoji: "✨", label: "推薦" },
};

const resolveImage = (
  slug: string,
  data: PromoEntry["data"]
): { image: string | null; renderMode: ResolvedPromo["renderMode"] } => {
  if (data.image) return { image: data.image, renderMode: "image" };
  const auto = imageManifest[slug];
  if (auto?.path) return { image: auto.path, renderMode: "image" };
  if (data.emoji) return { image: null, renderMode: "emoji" };
  return { image: null, renderMode: "text" };
};

const resolve = (entry: PromoEntry): ResolvedPromo => {
  const { image, renderMode } = resolveImage(entry.id, entry.data);
  return {
    slug: entry.id,
    title: entry.data.title,
    platform: entry.data.platform,
    url: entry.data.url,
    blurb: entry.data.blurb,
    image,
    emoji: entry.data.emoji ?? null,
    category: entry.data.category,
    targetCountry: entry.data.targetCountry,
    targetTags: entry.data.targetTags,
    priority: entry.data.priority,
    renderMode,
  };
};

export const getAllActivePromos = async (): Promise<ResolvedPromo[]> => {
  const all = await getCollection("sidebarPromos", (p) => p.data.active);
  return all.map(resolve);
};

type MatchContext = {
  country?: "japan" | "taiwan";
  tags?: string[];
  excludeSlugs?: string[];
};

// Match score: higher is better.
//   +3 country targeted at this country specifically
//   +1 country = any (still eligible)
//   +2 per tag overlap
//   priority as tiebreaker
const scorePromo = (p: ResolvedPromo, ctx: MatchContext): number => {
  let score = 0;
  if (ctx.country && p.targetCountry === ctx.country) score += 3;
  else if (p.targetCountry === "any") score += 1;
  else return -Infinity; // country mismatch disqualifies

  if (p.targetTags.length > 0) {
    const overlap = (ctx.tags ?? []).filter((t) => p.targetTags.includes(t))
      .length;
    if (overlap === 0) return -Infinity; // tag filter active but no match
    score += overlap * 2;
  }
  return score;
};

// Stable deterministic "random" pick per article: hash of article slug picks
// among top-scored candidates. Same article always gets same promo; different
// articles distribute across the pool.
const hashString = (s: string): number => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = (h * 16777619) >>> 0;
  }
  return h;
};

export const pickPromoForArticle = async (
  articleSlug: string,
  ctx: MatchContext
): Promise<ResolvedPromo | null> => {
  const all = await getAllActivePromos();
  const exclude = new Set(ctx.excludeSlugs ?? []);
  const candidates = all
    .filter((p) => !exclude.has(p.slug))
    .map((p) => ({ p, score: scorePromo(p, ctx) }))
    .filter(({ score }) => score > -Infinity);

  if (candidates.length === 0) return null;

  const maxScore = Math.max(...candidates.map((c) => c.score));
  const topScoreGroup = candidates.filter((c) => c.score === maxScore);
  const maxPriority = Math.max(...topScoreGroup.map((c) => c.p.priority));
  const topPriorityGroup = topScoreGroup.filter(
    (c) => c.p.priority === maxPriority
  );

  // Deterministic pick when multiple ties remain.
  const idx = hashString(articleSlug) % topPriorityGroup.length;
  return topPriorityGroup[idx].p;
};
