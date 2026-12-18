import test from "node:test"
import assert from "node:assert/strict"
import { targetRating } from "../lib/rtm/target-rating"

test("ratings exclude missing/zero targets and never invent stars", () => {
  assert.deepEqual(targetRating([]), { percent: null, stars: 0, hits: 0, total: 0 })
  assert.equal(targetRating([{ target: 0, achieved: 100 }]).percent, null)
})
test("target attainment is capped per category with one star per completed 20%", () => {
  assert.deepEqual(targetRating([{ target: 10, achieved: 10 }, { target: 10, achieved: 0 }]),
    { percent: 50, stars: 2, hits: 1, total: 2 })
  assert.equal(targetRating([{ target: 10, achieved: 200 }]).stars, 5)
  assert.equal(targetRating([{ target: 10, achieved: -1 }]).stars, 0)
})
