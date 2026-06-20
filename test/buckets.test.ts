import test from "node:test";
import assert from "node:assert/strict";
import { monthlyBuckets, parseDate, weeklyBuckets } from "../src/buckets.js";

test("weekly buckets are consecutive", () => {
  const buckets = weeklyBuckets(parseDate("2025-12-07"), 2);
  assert.equal(buckets[0].start.toISOString(), "2025-12-07T00:00:00.000Z");
  assert.equal(buckets[0].end.toISOString(), "2025-12-14T00:00:00.000Z");
  assert.equal(buckets[1].start.toISOString(), "2025-12-14T00:00:00.000Z");
});

test("monthly buckets preserve requested day", () => {
  const buckets = monthlyBuckets(parseDate("2025-01-15"), 2);
  assert.equal(buckets[0].start.toISOString(), "2025-01-15T00:00:00.000Z");
  assert.equal(buckets[0].end.toISOString(), "2025-02-15T00:00:00.000Z");
  assert.equal(buckets[1].end.toISOString(), "2025-03-15T00:00:00.000Z");
});
