import assert from "node:assert/strict";
import { test } from "node:test";
import {
  blockers,
  cutoff,
  exploreUrl,
  parseAge,
  parsePlan,
  parseRfc,
} from "../src/domain.js";

test("identifiers and freshness parameters accept only the contract-supported range", () => {
  assert.equal(parseRfc(" RFC-7230 "), 7230);
  assert.equal(parseRfc("99999"), 99999);
  for (const input of ["0", "100000", "-1", "7e2", "7.2", "7230/9112"])
    assert.equal(parseRfc(input), null);
  assert.equal(parseAge(null), 0);
  assert.equal(parseAge("365"), 365);
  for (const input of ["-1", "366", "3.5", "Infinity"])
    assert.equal(parseAge(input), null);
  assert.equal(cutoff(2, 1_000_000_000), 827200);
  assert.equal(cutoff(0, 1_000_000_000), 0);
  assert.equal(exploreUrl(7230, 3), "/explore?rfc=7230&age=3");
});

test("plans cannot be attributed to the wrong request and blockers retain their cause", () => {
  const plan = {
    rfc: 7230,
    status: "incomplete",
    observed: {},
    terminal_candidates: [],
    missing: [9110],
    stale: [9112],
    cycle_entries: [],
    splits: [],
  };
  assert.throws(
    () => parsePlan(JSON.stringify(plan), 9110),
    /unexpected migration plan/,
  );
  assert.throws(
    () => parsePlan(JSON.stringify({ ...plan, status: "toString" }), 7230),
    /unexpected migration plan/,
  );
  assert.deepEqual(blockers(parsePlan(JSON.stringify(plan), 7230)), [
    { number: 9110, reason: "Missing checkpoint" },
    { number: 9112, reason: "Checkpoint too old" },
  ]);
});
