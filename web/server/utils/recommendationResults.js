"use strict";

/**
 * Add deterministic document metadata to ranked RAG hits.
 * Search results must not wait for an LLM call; grounded generation happens
 * only when the user explicitly asks a question about a standard.
 */
function buildRecommendationResults(retrieved, standardsById) {
  return retrieved.map((result) => {
    const standard = standardsById[result.standard_id] || {};
    return {
      standard_id: result.standard_id,
      title: result.title || standard.title || result.standard_id,
      category: result.category || standard.category || "",
      matched_section: result.matched_section || "",
      score: Number.isFinite(result.score) ? result.score : 0,
      summary: standard.summary || "",
      keywords: Array.isArray(standard.keywords) ? standard.keywords : [],
    };
  });
}

module.exports = { buildRecommendationResults };
