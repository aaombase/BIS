"use strict";

const MAX_QUERY_LENGTH = 500;
const MAX_RESULTS = 10;

function validateRecommendationInput(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { error: "Request body must be a JSON object." };
  }

  const { query, top_n = 5, rewrite = false } = body;
  if (typeof query !== "string" || !query.trim()) {
    return { error: "query is required." };
  }
  if (query.length > MAX_QUERY_LENGTH) {
    return { error: `query must be ${MAX_QUERY_LENGTH} characters or fewer.` };
  }
  if (!Number.isInteger(top_n) || top_n < 1 || top_n > MAX_RESULTS) {
    return { error: `top_n must be an integer between 1 and ${MAX_RESULTS}.` };
  }
  if (typeof rewrite !== "boolean") {
    return { error: "rewrite must be a boolean." };
  }

  return { value: { query: query.trim(), top_n, rewrite } };
}

module.exports = { validateRecommendationInput };
