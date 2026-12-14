"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { validateRecommendationInput } = require("../utils/requestValidation");

test("normalizes a valid recommendation request", () => {
  assert.deepEqual(validateRecommendationInput({ query: "  cement  " }), {
    value: { query: "cement", top_n: 5, rewrite: false },
  });
});

test("rejects empty and non-string queries", () => {
  for (const query of ["", "  ", null, 42, ["cement"]]) {
    assert.ok(validateRecommendationInput({ query }).error);
  }
});

test("rejects queries longer than 500 characters", () => {
  assert.match(validateRecommendationInput({ query: "x".repeat(501) }).error, /500/);
});

test("accepts only integer result limits from 1 through 10", () => {
  for (const top_n of [0, -1, 11, 1.5, "5", null, NaN]) {
    assert.ok(validateRecommendationInput({ query: "cement", top_n }).error);
  }
  assert.equal(validateRecommendationInput({ query: "cement", top_n: 10 }).value.top_n, 10);
});

test("requires rewrite to be a boolean", () => {
  assert.ok(validateRecommendationInput({ query: "cement", rewrite: "false" }).error);
  assert.equal(validateRecommendationInput({ query: "cement", rewrite: true }).value.rewrite, true);
});

test("rejects non-object bodies", () => {
  assert.ok(validateRecommendationInput(null).error);
  assert.ok(validateRecommendationInput([]).error);
});
