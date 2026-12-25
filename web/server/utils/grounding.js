"use strict";

function normalize(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, " ")
    .replace(/\\s+/g, " ")
    .trim();
}

/**
 * Select the most relevant chunk within a standard.
 * Return null when the question has no lexical overlap; never silently
 * substitute the first chunk as unrelated evidence.
 */
function selectBestChunk(standardChunks, question) {
  if (!Array.isArray(standardChunks) || standardChunks.length === 0) return null;
  if (typeof question !== "string" || !question.trim()) return null;

  const tokens = normalize(question).split(" ").filter((token) => token.length > 2);
  if (tokens.length === 0) return null;

  let best = null;
  let bestScore = 0;

  for (const chunk of standardChunks) {
    if (!chunk || typeof chunk.text !== "string") continue;
    const content = normalize(chunk.text);
    const score = tokens.reduce((total, token) => total + (content.includes(token) ? 1 : 0), 0);
    if (score > bestScore) {
      best = chunk;
      bestScore = score;
    }
  }

  return best;
}

module.exports = { selectBestChunk };
