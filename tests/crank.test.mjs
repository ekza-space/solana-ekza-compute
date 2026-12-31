import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parseReport, delta, confirmation } from "../cli/period.mjs";

const source = JSON.parse(readFileSync(new URL("../examples/kitten.json", import.meta.url)));
const report = parseReport(source);
const budget = { period: report.period, paid: [0, 0], funded: 5000000, closed: false };
test("operator attribution does not depend on export order", () => {
  assert.deepEqual(parseReport({ ...source, operators: [...source.operators].reverse() }), report);
  const x = delta(report, budget);
  assert.equal(x.first + x.second + x.treasury, x.gross);
  assert.equal(x.gross, source.funded - source.remaining);
});
test("skips an exact retry, pays only differences and rejects regression", () => {
  assert.equal(delta(report, { ...budget, paid: report.counts }).gross, 0);
  assert.equal(delta(report, { ...budget, paid: [1, 1] }).gross, 1000);
  assert.throws(() => delta(report, { ...budget, paid: [3, 0] }));
});
test("closed, wrong period and different deposit fail closed", () => {
  for (const fields of [{ closed: true }, { period: Buffer.alloc(16) }, { funded: 4000 }])
    assert.throws(() => delta(report, { ...budget, ...fields }));
});
test("malformed reports cannot change price, agent or split", () => {
  for (const change of [
    { format: "v0" },
    { agent: "other" },
    { remaining: 0 },
    { fee: 299 },
    { funded: 5000001 },
    { period: "x" },
    { operators: [source.operators[0], source.operators[0]] },
    ...[{ count: 1.75 }, { count: -1 }, { net: 333 }, { operator: "stranger" }].map((ch) => ({
      operators: [{ ...source.operators[0], ...ch }, source.operators[1]],
    })),
  ])
    assert.throws(() => parseReport({ ...source, ...change }));
});
test("a single operator and a zero-activity period reconcile", () => {
  const base = { ...source, fee: 0, remaining: source.funded, operators: [] };
  assert.deepEqual(parseReport(base).counts, [0, 0]);
  const b = {
    ...base,
    remaining: base.funded - 1000,
    fee: 100,
    operators: [{ operator: "owner-b", net: 900, count: 1 }],
  };
  assert.deepEqual(delta(parseReport(b), budget), { first: 0, second: 900, treasury: 100, gross: 1000 });
});

test("reconciliation ties the rebate to a closed matching deposit", () => {
  const b = { ...budget, paid: report.counts };
  const open = confirmation(report, b);
  assert.equal(open.reserved, source.remaining);
  assert.equal(open.returned, 0);
  assert.equal(open.period, source.period);
  const closed = confirmation(report, { ...b, closed: true });
  assert.equal(closed.returned, source.remaining);
  assert.equal(closed.reserved, 0);
  assert.equal(
    closed.operators.reduce((n, o) => n + o.net, closed.fee + closed.returned),
    source.funded
  );
  for (const change of [{ period: Buffer.alloc(16) }, { paid: [1, 2] }, { funded: 2000 }])
    assert.throws(() => confirmation(report, { ...b, ...change }));
});

test("reconciliation rejects unexpected recipient order", async () => {
  const { destinations, verifyDestinations } = await import("../cli/client.mjs");
  verifyDestinations({ destinations });
  assert.throws(() => verifyDestinations({ destinations: [...destinations].reverse() }));
  assert.throws(() => verifyDestinations(null));
  assert.throws(() => verifyDestinations({ destinations: [] }));
});
