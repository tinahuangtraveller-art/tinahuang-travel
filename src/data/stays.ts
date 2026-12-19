import { getCollection } from "astro:content";
import { isListed, slugOf } from "../lib/articles";

export type Deal = {
  active: boolean;
  label: string;
  discount: string;
  code?: string;
  validUntil?: string;
  bookingUrl?: string;
};

export type Stay = {
  slug: string;
  name: string;
  location: string;
  country: "japan" | "taiwan";
  city: string;
  checkInDate?: string;
  cover?: string;
  summary: string;
  status: "experienced" | "sponsored";
  articleUrl: string;
  deal?: Deal;
};

const toISODate = (d: Date) => d.toISOString().slice(0, 10);

export const getStays = async (): Promise<Stay[]> => {
  const all = await getCollection("articles", isListed);

  return all
    .filter((a) => a.data.stay?.discriminant === true)
    .sort((a, b) => +b.data.date - +a.data.date)
    .map((a) => {
      const stayVal = a.data.stay?.value ?? undefined;
      const dealVal = a.data.deal?.discriminant ? a.data.deal.value : undefined;

      const name = stayVal?.shortName?.trim() || a.data.title;
      const location = [a.data.city, a.data.area].filter(Boolean).join(" · ");

      // Deal shows if active + (code OR bookingUrl). validUntil is optional
      // because expired deals are already filtered upstream by isListed.
      const hasActionable = !!(dealVal?.code || dealVal?.bookingUrl);
      const deal: Deal | undefined =
        dealVal && dealVal.active && hasActionable
          ? {
              active: dealVal.active,
              label: dealVal.label ?? "粉絲專屬",
              discount: dealVal.discount ?? "",
              code: dealVal.code,
              validUntil: dealVal.validUntil
                ? toISODate(dealVal.validUntil)
                : undefined,
              bookingUrl: dealVal.bookingUrl,
            }
          : undefined;

      return {
        slug: slugOf(a),
        name,
        location,
        country: a.data.country,
        city: a.data.city ?? "",
        checkInDate: stayVal?.checkInDate,
        cover: a.data.cover,
        summary: a.data.excerpt,
        status: a.data.status === "sponsored" ? "sponsored" : "experienced",
        articleUrl: `/articles/${slugOf(a)}`,
        deal,
      } satisfies Stay;
    });
};

export const getActiveDeals = async (): Promise<Stay[]> => {
  const stays = await getStays();
  // Expired deals are already filtered by isListed → surviving deals are active.
  return stays.filter((s) => s.deal?.active);
};
