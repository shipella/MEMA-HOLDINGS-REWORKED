/** Average capped category attainment, so one oversized result cannot hide a missed target. */
export function targetRating(rows: { target: number; achieved: number }[]) {
  const valid = rows.filter(r => Number.isFinite(r.target) && r.target > 0 && Number.isFinite(r.achieved))
  if (!valid.length) return { percent: null, stars: 0, hits: 0, total: 0 }
  const attainment = valid.reduce((sum, r) => sum + Math.min(1, Math.max(0, r.achieved / r.target)), 0) / valid.length
  return {
    percent: Math.round(attainment * 100),
    stars: Math.min(5, Math.floor((attainment + Number.EPSILON) * 5)),
    hits: valid.filter(r => r.achieved >= r.target).length,
    total: valid.length,
  }
}
