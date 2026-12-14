"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { buildRecommendationResults } = require("../utils/recommendationResults");

test("builds retrieval-first results from ranked hits and stored standard metadata", () => {
  const results = buildRecommendationResults(
    [{
      standard_id: "IS 269: 1989",
      title: "Ordinary Portland Cement",
      category: "Cement and Concrete",
      matched_section: "Chemical Requirements",
      score: 0.91,
    }],
    {
      "IS 269: 1989": {
        summary: "Covers the requirements for ordinary Portland cement.",
        keywords: ["cement", "portland"],
      },
    }
  );

  assert.deepEqual(results, [{
    standard_id: "IS 269: 1989",
    title: "Ordinary Portland Cement",
    category: "Cement and Concrete",
    matched_section: "Chemical Requirements",
    score: 0.91,
    summary: "Covers the requirements for ordinary Portland cement.",
    keywords: ["cement", "portland"],
  }]);
});

test("uses safe metadata defaults when a standard record is unavailable", () => {
  const [result] = buildRecommendationResults(
    [{ standard_id: "IS 999: 2000", score: "invalid" }],
    {}
  );
  assert.equal(result.title, "IS 999: 2000");
  assert.equal(result.category, "");
  assert.equal(result.summary, "");
  assert.deepEqual(result.keywords, []);
  assert.equal(result.score, 0);
});
