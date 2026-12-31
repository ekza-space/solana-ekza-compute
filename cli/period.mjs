import { readFileSync } from "node:fs";
import assert from "node:assert/strict";

export function parseReport(data) {
  assert.equal(data.format, "ekza.kitten.shadow/v1");
  assert.equal(data.agent, "orbit-kitten");
  assert.match(data.period, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  assert.ok(
    Number.isSafeInteger(data.funded) &&
      data.funded >= 1000 &&
      data.funded <= 5000000 &&
      data.funded % 1000 === 0
  );
  assert.ok(Array.isArray(data.operators) && data.operators.length <= 2);
  const counts = [0, 0];
  for (const { operator, count, net } of data.operators) {
    const index = ["owner-a", "owner-b"].indexOf(operator);
    assert.ok(index >= 0 && counts[index] === 0, "Unknown or repeated operator");
    assert.ok(Number.isSafeInteger(count) && count > 0 && count <= 5000 && count * 900 === net);
    counts[index] = count;
  }
  const total = counts[0] + counts[1];
  assert.ok(data.remaining >= 0 && data.remaining === data.funded - total * 1000 && data.fee === total * 100);
  return { period: Buffer.from(data.period.replaceAll("-", ""), "hex"), funded: data.funded, counts };
}

export const readReport = (file) => parseReport(JSON.parse(readFileSync(file, "utf8")));

export function delta(report, state) {
  assert.ok(report.period.equals(state.period) && report.funded === state.funded, "Budget mismatch");
  assert.ok(!state.closed, "Closed period");
  const diff = report.counts.map((count, i) => count - state.paid[i]);
  assert.ok(
    diff.every((n) => n >= 0),
    "Stale report"
  );
  const [a, b] = diff;
  return { first: a * 900, second: b * 900, treasury: (a + b) * 100, gross: (a + b) * 1000 };
}
