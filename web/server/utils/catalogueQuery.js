"use strict";

const MAX_QUERY_LENGTH = 200;
const MAX_CATEGORY_LENGTH = 100;
const MAX_PAGE = 1_000_000;
const MAX_LIMIT = 100;

function parsePositiveInteger(value, fallback, maximum, field) {
  if (value === undefined || value === "") return { value: fallback };
  if (typeof value !== "string" || !/^[1-9]\\d*$/.test(value)) {
    return { error: `${field} must be a positive integer.` };
  }
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed > maximum) {
    return { error: `${field} must be no greater than ${maximum}.` };
  }
  return { value: parsed };
}

function validateCatalogueQuery(query) {
  if (!query || typeof query !== "object" || Array.isArray(query)) {
    return { error: "Query parameters must be an object." };
  }

  const { q = "", category = "", page, limit } = query;
  if (typeof q !== "string") return { error: "q must be a string." };
  if (q.length > MAX_QUERY_LENGTH) {
    return { error: `q must be ${MAX_QUERY_LENGTH} characters or fewer.` };
  }
  if (typeof category !== "string") return { error: "category must be a string." };
  if (category.length > MAX_CATEGORY_LENGTH) {
    return { error: `category must be ${MAX_CATEGORY_LENGTH} characters or fewer.` };
  }

  const parsedPage = parsePositiveInteger(page, 1, MAX_PAGE, "page");
  if (parsedPage.error) return parsedPage;
  const parsedLimit = parsePositiveInteger(limit, 20, MAX_LIMIT, "limit");
  if (parsedLimit.error) return parsedLimit;

  return {
    value: {
      q: q.trim(),
      category: category.trim(),
      page: parsedPage.value,
      limit: parsedLimit.value,
    },
  };
}

module.exports = { validateCatalogueQuery };
