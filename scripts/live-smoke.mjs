import assert from "node:assert/strict";
import { getReceipt, readCheckpoint, readPlan } from "../src/chain.js";
import { CONTRACT } from "../src/domain.js";

const hash =
  "0xba3f5994457eba1ca98dc8e47eefa702be0db0ea49f750300a4f0e04a2825f3a";
const [root, plan, receipt] = await Promise.all([
  readCheckpoint(7230),
  readPlan(7230),
  getReceipt(hash),
]);
assert.equal(root.rfc, 7230);
assert.ok(root.revision > 0);
assert.equal(plan.status, "review_split");
assert.deepEqual(plan.terminal_candidates, [9110, 9112]);
assert.ok(plan.observed["7230"].updated_by.includes(8615));
assert.deepEqual(plan.missing, []);
assert.equal(receipt.recipient.toLowerCase(), CONTRACT.toLowerCase());
assert.ok(receipt.finalized && receipt.success);
const stale = await readPlan(7230, root.checked_at + 1);
assert.equal(stale.status, "incomplete");
assert.deepEqual(stale.stale, [7230]);
console.log(
  "Studio Dev finalized receipt, RFC 7230's two terminals, amendment and age threshold verified.",
);
