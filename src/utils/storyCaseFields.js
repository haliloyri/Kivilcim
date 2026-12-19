// Case-story fields (VAKA_HIKAYELERI_ENTEGRASYON_PLANI.md). Background-only:
// `is_case` and `brand_tags` drive feed mixing and analytics and are never
// rendered. `sources` is shown on the detail screen when present.

const parseJsonList = (raw) => {
  if (!raw) return [];
  try {
    const value = JSON.parse(raw);
    return Array.isArray(value) ? value.filter((v) => typeof v === 'string' && v) : [];
  } catch (e) {
    return [];
  }
};

export const storyCaseFields = (row) => ({
  is_case: Number(row?.is_case) === 1,
  brand_tags: parseJsonList(row?.brand_tags),
  sources: parseJsonList(row?.sources),
});
