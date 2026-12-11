import { cards } from "./list-fields";

// Home-page showcase and product-page recommendations, both derived from the
// published catalog at build time. A pick that is later unpublished simply
// drops out; nothing here needs maintaining when the catalog changes.

const HOME_PICKS = [
  { id: "LONGINES-L38094936" },
  { id: "RADO-R32137203" },
  { brand: "Mido", match: /Multifort/i },
  { brand: "Oris", match: /./ },
  { id: "BALL-NM3000C-S11C-BE" },
  { id: "LONGINES-L37694066" },
  { id: "RADO-R27073012" },
  { id: "BALL-DT3050B-S6-BEF" },
];

const showable = (p) => p.images.length > 0 && !p.id.startsWith("TEST-");

export function getHomeFeatured() {
  const chosen = [];
  const used = new Set();
  for (const pick of HOME_PICKS) {
    const found = pick.id
      ? cards.find((p) => p.id === pick.id && showable(p))
      : cards.find((p) => p.brand === pick.brand && pick.match.test(p.line) && showable(p) && /\d/.test(p.price) && !used.has(p.id));
    if (found && !used.has(found.id)) {
      used.add(found.id);
      chosen.push(found);
    }
  }
  return chosen;
}

export function getBrandCounts() {
  const counts = {};
  for (const p of cards) counts[p.brand] = (counts[p.brand] || 0) + 1;
  return counts;
}

// Same series first, then the rest of the brand. The window starts just after
// the current watch so neighbouring pages recommend different pieces.
export function getRelated(id, limit = 4) {
  const index = cards.findIndex((p) => p.id === id);
  if (index < 0) return [];
  const current = cards[index];
  const rotated = [...cards.slice(index + 1), ...cards.slice(0, index)].filter(showable);
  const sameSeries = current.series ? rotated.filter((p) => p.brand === current.brand && p.series === current.series) : [];
  const sameBrand = rotated.filter((p) => p.brand === current.brand && !sameSeries.includes(p));
  return [...sameSeries, ...sameBrand].slice(0, limit);
}
