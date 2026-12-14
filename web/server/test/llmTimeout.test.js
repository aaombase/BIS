"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { generateExplanation } = require("../services/llmService");

test("Groq request uses an abort signal and keeps the standard fallback on timeout", async (t) => {
  const originalFetch = global.fetch;
  const originalKey = process.env.GROQ_API_KEY;
  process.env.GROQ_API_KEY = "test-key";
  let signal;
  global.fetch = async (_url, options) => {
    signal = options.signal;
    throw new DOMException("The operation was aborted", "AbortError");
  };
  t.after(() => {
    global.fetch = originalFetch;
    if (originalKey === undefined) delete process.env.GROQ_API_KEY;
    else process.env.GROQ_API_KEY = originalKey;
  });

  const fallback = await generateExplanation({
    standard_id: "IS 269: 1989",
    title: "Ordinary Portland Cement",
    summary: "Defines requirements for ordinary Portland cement.",
  });

  assert.ok(signal instanceof AbortSignal);
  assert.equal(fallback, "Defines requirements for ordinary Portland cement.");
});
