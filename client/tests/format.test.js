import test from "node:test";
import assert from "node:assert/strict";
import { formatViews, timeAgo } from "../src/utils/format.js";

test("formatViews formats counts into compact strings", () => {
  assert.equal(formatViews(0), "0");
  assert.equal(formatViews(450), "450");
  assert.equal(formatViews(1500), "1.5K");
  assert.equal(formatViews(12000), "12K");
  assert.equal(formatViews(2500000), "2.5M");
});

test("timeAgo handles invalid dates and recent timestamps", () => {
  assert.equal(timeAgo(null), "");
  assert.equal(timeAgo("not-a-date"), "");
  assert.equal(timeAgo(new Date(Date.now() - 10 * 1000).toISOString()), "Just now");
  assert.equal(timeAgo(new Date(Date.now() - 3 * 3600 * 1000).toISOString()), "3 hours ago");
});
