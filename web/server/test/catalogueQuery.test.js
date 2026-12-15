"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { validateCatalogueQuery } = require("../utils/catalogueQuery");

test("applies defaults and trims catalogue filters", () => {
  assert.deepEqual(validateCatalogueQuery({ q: "  cement  ", category: " Cement " }), {
    value: { q: "cement", category: "Cement", page: 1, limit: 20 },
  });
});

test("accepts bounded positive pagination values", () => {
  assert.deepEqual(validateCatalogueQuery({ q: "", category: "", page: "3", limit: "100" }), {
    value: { q: "", category: "", page: 3, limit: 100 },
  });
});

test("rejects malformed pagination instead of allowing NaN slices", () => {
  for (const page of ["0", "-1", "1.5", "2x", "1e2", " 2", ["2"], "9007199254740992"]) {
    assert.match(validateCatalogueQuery({ page }).error, /page/);
  }
  for (const limit of ["0", "-1", "101", "3.5", "20x", ["20"]]) {
    assert.match(validateCatalogueQuery({ limit }).error, /limit/);
  }
});

test("rejects non-string and oversized filters", () => {
  assert.match(validateCatalogueQuery({ q: ["cement"] }).error, /q must be a string/);
  assert.match(validateCatalogueQuery({ category: ["cement"] }).error, /category must be a string/);
  assert.match(validateCatalogueQuery({ q: "x".repeat(201) }).error, /200/);
  assert.match(validateCatalogueQuery({ category: "x".repeat(101) }).error, /100/);
});

test("accepts empty query and missing parameters", () => {
  assert.deepEqual(validateCatalogueQuery({}).value, {
    q: "", category: "", page: 1, limit: 20,
  });
});
