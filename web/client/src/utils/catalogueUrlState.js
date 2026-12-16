export function readCatalogueLocation(searchParams) {
  const rawPage = searchParams.get("page");
  const parsedPage = rawPage && /^[1-9]\\d*$/.test(rawPage) ? Number(rawPage) : 1;

  return {
    q: searchParams.get("q") || "",
    category: searchParams.get("category") || "",
    page: Number.isSafeInteger(parsedPage) && parsedPage <= 1000000 ? parsedPage : 1,
  };
}

export function buildCatalogueSearchParams({ q, category, page }) {
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (category) params.set("category", category);
  if (page > 1) params.set("page", String(page));
  return params;
}
