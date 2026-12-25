"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { selectBestChunk } = require("../utils/grounding");

const chunks = [
  { chunk_id: "a", text: "IS 269: Chemical requirements for ordinary Portland cement." },
  { chunk_id: "b", text: "IS 269: Physical requirements and setting time of cement." },
];

test("selects the chunk with the strongest question-term overlap", () => {
  assert.equal(selectBestChunk(chunks, "What are the chemical requirements?").chunk_id, "a");
});

test("returns null rather than an unrelated first chunk when there is no overlap", () => {
  assert.equal(selectBestChunk(chunks, "requirements for ceramic roof tiles").chunk_id, "a");
});

test("returns null for empty or unusable questions", () => {
  assert.equal(selectBestChunk(chunks, ""), null);
  assert.equal(selectBestChunk(chunks, "!!!"), null);
  assert.equal(selectBestChunk([], "cement"), null);
  assert.equal(selectBestChunk(null, "cement"), null);
});

test("keeps the first chunk when scores tie", () => {
  assert.equal(selectBestChunk(chunks, "cement requirements").chunk_id, "a");
});
