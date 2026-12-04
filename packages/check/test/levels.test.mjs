// Default severities are part of the checker contract.
import assert from "node:assert/strict";
import { test } from "node:test";
import { resolveLevels } from "../src/rules.mjs";

test("focus-kept blocks; focus-ring, inner-scroll and axe warn", () => {
  const levels = resolveLevels();
  assert.deepEqual(["focus-kept", "focus-ring", "inner-scroll", "axe"].map((id) => levels[id]), ["block", "warn", "warn", "warn"]);
});

test("one-line-rows warns: a wrapped description shows every word, so it is a layout preference ", () => {
  assert.equal(resolveLevels()["one-line-rows"], "warn");
});
