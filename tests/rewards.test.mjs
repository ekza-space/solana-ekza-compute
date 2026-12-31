import test from "node:test";
import assert from "node:assert/strict";
import { allocation, limit } from "../cli/contribution.mjs";
import { parseReport } from "../cli/period.mjs";
import demo from "../examples/donation.json" with { type: "json" };
import paid from "../examples/kitten.json" with { type: "json" };

test("only donated work is eligible for the two-round test mint", () => {
  assert.throws(() => allocation([paid, demo[1]]));
  assert.throws(() => parseReport(demo[0]));
  for (const change of [
    { format: "personal" },
    { creator: "owner-a" },
    { agent: "other" },
    { fee: 0 },
    { wallet: "visitor" },
    { period: "x" },
    { operators: [] },
  ])
    assert.throws(() => allocation([{ ...demo[0], ...change }, demo[1]]));
});
test("duplicate periods, excess work and unknown operators fail closed", () => {
  assert.throws(() => allocation([demo[0], demo[0]]));
  assert.throws(() => allocation([...demo, demo[0]]));
  for (const change of [
    { count: 2 },
    { count: 1.5 },
    { count: 0 },
    { count: -1 },
    { operator: "unmapped" },
    { amount: 100 },
  ])
    assert.throws(() =>
      allocation([{ ...demo[0], operators: [{ ...demo[0].operators[0], ...change }] }, demo[1]])
    );
});
test("a confirmed reply credits its operator and creator equally within the cap", () => {
  const results = allocation(demo);
  assert.deepEqual(
    results.map((r) => r.amounts),
    [
      [50, 0, 50],
      [50, 0, 50],
    ]
  );
  assert.equal(
    results.flatMap((r) => r.amounts).reduce((a, b) => a + b),
    limit
  );
  const second = structuredClone(demo);
  second[1].operators[0].operator = "owner-b";
  assert.deepEqual(allocation(second)[1].amounts, [0, 50, 50]);
});
