import test from "node:test";
import assert from "node:assert/strict";
import { buildCatalogueSearchParams, readCatalogueLocation } from "../src/utils/catalogueUrlState.js";

test("reads search, category and a valid page from the URL", () => {
  const params = new URLSearchParams("q=cement&category=Cement+and+Concrete&page=4");
  assert.deepEqual(readCatalogueLocation(params), {
    q: "cement",
    category: "Cement and Concrete",
    page: 4,
  });
});

test("falls back to page one for malformed or unsafe page values", () => {
  for (const page of ["0", "-2", "1.5", "2x", "1e2", "9007199254740992", "1000001"]) {
    assert.equal(readCatalogueLocation(new URLSearchParams(`page=${page}`)).page, 1);
  }
});

test("omits default and empty values when building a catalogue URL", () => {
  assert.equal(buildCatalogueSearchParams({ q: "", category: "", page: 1 }).toString(), "");
});

test("serializes active filters and non-default pages", () => {
  assert.equal(
    buildCatalogueSearchParams({ q: "cement", category: "Cement", page: 3 }).toString(),
    "q=cement&category=Cement&page=3",
  );
});
