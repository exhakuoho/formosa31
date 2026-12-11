import { cards, PAGE_SIZE } from "@/lib/list-fields";

export const dynamic = "force-static";

const SITE = "https://formosa31.com";

export default function sitemap() {
  const pages = Math.ceil(cards.length / PAGE_SIZE);
  return [
    { url: SITE + "/", changeFrequency: "weekly", priority: 1 },
    { url: SITE + "/watches", changeFrequency: "daily", priority: 0.9 },
    { url: SITE + "/brand", changeFrequency: "monthly", priority: 0.7 },
    { url: SITE + "/services", changeFrequency: "monthly", priority: 0.7 },
    { url: SITE + "/contact", changeFrequency: "monthly", priority: 0.7 },
    ...Array.from({ length: Math.max(0, pages - 1) }, (_, i) => ({
      url: SITE + "/watches/page/" + (i + 2),
      changeFrequency: "daily",
      priority: 0.5,
    })),
    ...cards.map((p) => ({
      url: SITE + "/watches/" + encodeURIComponent(p.id),
      changeFrequency: "weekly",
      priority: 0.6,
    })),
  ];
}
