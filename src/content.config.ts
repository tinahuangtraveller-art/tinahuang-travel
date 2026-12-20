import { defineCollection, z } from "astro:content";
import { glob } from "astro/loaders";

const articles = defineCollection({
  loader: glob({ pattern: "**/*.mdoc", base: "./src/content/articles" }),
  schema: z.object({
    title: z.string(),
    excerpt: z.string().max(100).optional().default(""),
    cover: z.string().optional(),
    coverFocal: z
      .enum([
        "center",
        "top",
        "bottom",
        "left",
        "right",
        "top-left",
        "top-right",
        "bottom-left",
        "bottom-right",
      ])
      .optional()
      .default("center"),
    date: z.coerce.date(),
    updated: z.coerce.date().optional(),

    country: z.enum(["japan", "taiwan"]),
    region: z.string().optional(),
    city: z.string().optional(),
    area: z.string().optional(),

    type: z.enum(["guide", "stay", "food", "tips", "transport"]),
    status: z.enum(["experienced", "researched", "sponsored"]),

    tags: z.array(z.string()).default([]),

    locationsImport: z.string().optional(),

    locations: z
      .array(
        z.object({
          id: z.string(),
          name: z.string(),
          gmaps: z.string().optional(),
          category: z
            .enum(["attraction", "food", "stay", "transport"])
            .optional(),
          lat: z.number().optional(),
          lng: z.number().optional(),
        })
      )
      .default([]),

    stay: z
      .object({
        discriminant: z.boolean(),
        value: z
          .object({
            shortName: z.string().optional(),
            checkInDate: z.string().optional(),
            rooms: z.string().optional(),
            priceRange: z.enum(["$", "$$", "$$$", "$$$$"]).optional(),
          })
          .nullable()
          .optional(),
      })
      .optional(),

    deal: z
      .object({
        discriminant: z.boolean(),
        value: z
          .object({
            active: z.boolean().optional(),
            label: z.string().optional(),
            discount: z.string().optional(),
            code: z.string().optional(),
            validUntil: z.coerce.date().optional(),
            bookingUrl: z.string().optional(),
          })
          .nullable()
          .optional(),
      })
      .optional(),

    draft: z.boolean().default(false),
    unpublished: z.boolean().default(false),
    isFeatured: z.boolean().default(false),
  }),
});

const affiliates = defineCollection({
  loader: glob({ pattern: "**/*.yaml", base: "./src/content/affiliates" }),
  schema: z.object({
    title: z.string(),
    platform: z.enum(["klook", "kkday", "travelpayouts", "other"]),
    url: z.string().url().optional(),
    note: z.string().optional(),
  }),
});

const sidebarPromos = defineCollection({
  loader: glob({
    pattern: "**/*.yaml",
    base: "./src/content/sidebar-promos",
  }),
  schema: z.object({
    title: z.string(),
    platform: z.enum(["klook", "shopee", "kkday", "amazon", "other"]),
    url: z.string().url(),
    blurb: z.string().max(80),
    image: z.string().optional(),
    emoji: z.string().optional(),
    productUrl: z.string().url().optional(),
    targetCountry: z.enum(["japan", "taiwan", "any"]).default("any"),
    targetTags: z.array(z.string()).default([]),
    category: z.enum(["gear", "tour", "pass", "esim", "other"]).default("other"),
    priority: z.number().default(0),
    active: z.boolean().default(true),
  }),
});

export const collections = { articles, affiliates, sidebarPromos };
