import assert from "node:assert/strict";

// Intentionally small, fixed experiment. Count only approved donation periods.
// No wallet addresses, rates or amounts can be supplied by a report.
export const unit = 100;
export const decimals = 2;
export const limit = 2 * unit;

export function allocation(reports) {
  assert.ok(Array.isArray(reports) && reports.length === 2, "Two reviewed periods required");
  const periods = new Set();
  let total = 0;
  return reports.map((r) => {
    assert.deepEqual(Object.keys(r).sort(), ["agent", "creator", "format", "operators", "period"]);
    assert.equal(r.format, "ekza.kitten.donation/v1");
    assert.equal(r.agent, "orbit-kitten");
    assert.equal(r.creator, "studio-1");
    assert.match(r.period, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    assert.ok(!periods.has(r.period), "Repeated contribution period");
    periods.add(r.period);
    assert.ok(Array.isArray(r.operators) && r.operators.length === 1);
    const [row] = r.operators;
    assert.deepEqual(Object.keys(row).sort(), ["count", "operator"]);
    const op = ["owner-a", "owner-b"].indexOf(row.operator);
    assert.ok(op !== -1 && Number.isSafeInteger(row.count) && row.count > 0 && row.count <= limit / unit);
    const amount = row.count * unit;
    total += amount;
    assert.ok(total <= limit, "Trial reward cap exceeded");
    const amounts = [0, 0, amount / 2];
    amounts[op] = amount / 2;
    return { period: r.period, amounts };
  });
}
