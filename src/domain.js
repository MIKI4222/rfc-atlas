export const CONTRACT = "0x48723946846bbBbD06Cd0d174BdcC4ea2f4c70F4";
export const EXPLORER = "https://explorer-studio-next.genlayer.com";
export const SOURCE = "https://github.com/MIKI4222/rfc-atlas";
export const ADDRESS = /^0x[0-9a-f]{40}$/i;
export const TX_HASH = /^0x[0-9a-f]{64}$/i;
export const examples = [
  {
    number: 7230,
    name: "HTTP/1.1 framing",
    detail: "A standard replaced by two RFCs",
    type: "HTTP",
  },
  {
    number: 4627,
    name: "JSON media type",
    detail: "Follow a chain of successive revisions",
    type: "JSON",
  },
  {
    number: 9112,
    name: "HTTP/1.1",
    detail: "A terminal with a separate amendment",
    type: "HTTP",
  },
];
export const states = {
  complete: { label: "Verified frontier", tone: "green" },
  review_split: { label: "Branch review", tone: "violet" },
  incomplete: { label: "Evidence required", tone: "amber" },
};
export const editorUrl = (number) =>
  `https://www.rfc-editor.org/info/rfc${number}/`;
export const ietfUrl = (number) =>
  `https://datatracker.ietf.org/doc/rfc${number}/`;
export const txUrl = (hash) => `${EXPLORER}/tx/${hash}`;

export function parseRfc(value) {
  const match = /^(?:rfc[\s-]*)?([0-9]{1,5})$/i.exec(
    String(value ?? "").trim(),
  );
  return match && Number(match[1]) > 0 ? Number(match[1]) : null;
}

export function parseAge(value) {
  if (value === null || value === "" || value === undefined) return 0;
  const raw = String(value);
  return /^\d{1,3}$/.test(raw) && Number(raw) <= 365 ? Number(raw) : null;
}

export function cutoff(age, now = Date.now()) {
  return age ? Math.max(0, Math.floor(now / 1000) - age * 86400) : 0;
}

export function exploreUrl(number, age = 0) {
  const args = new URLSearchParams({ rfc: String(number) });
  if (age) args.set("age", String(age));
  return `/explore?${args}`;
}

export function parsePlan(value, number) {
  const plan = JSON.parse(value);
  if (
    plan?.rfc !== number ||
    !Object.hasOwn(states, plan.status) ||
    !plan.observed ||
    ![
      plan.terminal_candidates,
      plan.missing,
      plan.stale,
      plan.cycle_entries,
      plan.splits,
    ].every(Array.isArray)
  ) {
    throw new Error("Studio returned an unexpected migration plan.");
  }
  return plan;
}

export function blockers(plan) {
  return [
    ...plan.missing.map((number) => ({ number, reason: "Missing checkpoint" })),
    ...plan.stale.map((number) => ({ number, reason: "Checkpoint too old" })),
  ];
}

export function readLocal(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(`rfc-atlas:${key}`)) ?? fallback;
  } catch {
    return fallback;
  }
}

export function writeLocal(key, value) {
  try {
    localStorage.setItem(`rfc-atlas:${key}`, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function saveFile(name, value) {
  const href = URL.createObjectURL(
    new Blob([JSON.stringify(value, null, 2) + "\n"], {
      type: "application/json",
    }),
  );
  const anchor = document.createElement("a");
  anchor.href = href;
  anchor.download = name;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(href), 1000);
}
