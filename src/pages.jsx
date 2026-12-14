import { useEffect, useState } from "react";
import {
  ArrowDownToLine,
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookOpen,
  GitFork,
  ListChecks,
  Network,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { describeError, getReceipt, readPlan } from "./chain.js";
import {
  CONTRACT,
  EXPLORER,
  SOURCE,
  blockers,
  cutoff,
  examples,
  exploreUrl,
  parseAge,
  parseRfc,
  saveFile,
  TX_HASH,
  txUrl,
} from "./domain.js";
import {
  External,
  ForkGraphic,
  LineageCards,
  SearchForm,
  Sources,
  Status,
} from "./ui.jsx";

function usePlan(number, threshold, refresh = 0) {
  const [state, setState] = useState({ loading: Boolean(number) });
  useEffect(() => {
    if (!number) return undefined;
    let current = true;
    setState({ loading: true });
    readPlan(number, threshold)
      .then((plan) => {
        if (current) setState({ plan });
      })
      .catch((error) => {
        if (current) setState({ error: describeError(error) });
      });
    return () => {
      current = false;
    };
  }, [number, threshold, refresh]);
  return state;
}

export function Home() {
  const state = usePlan(7230, 0);
  return (
    <>
      <section className="hero wrap">
        <div className="hero-copy">
          <span className="eyebrow">
            <span className="marker" /> STANDARDS MIGRATION WORKBENCH
          </span>
          <h1>
            Follow the
            <br />
            <em>RFC trail.</em>
          </h1>
          <p>
            Find out what replaced a standard, which branches need review, and
            whether the evidence is fresh enough to act on.
          </p>
          <SearchForm />
          <a className="text-link" href="/guide">
            How verification works <ArrowRight size={15} />
          </a>
        </div>
        <ForkGraphic {...state} />
      </section>
      <section className="examples">
        <div className="wrap">
          <div className="section-title">
            <div>
              <span className="eyebrow">EXPLORE THE LEDGER</span>
              <h2>Start with a standard</h2>
            </div>
            <a className="text-link" href="/watchlist">
              Open watchlist <ArrowRight size={16} />
            </a>
          </div>
          <div className="example-grid">
            {examples.map((item) => (
              <a
                key={item.number}
                className="example"
                href={exploreUrl(item.number)}
              >
                <div className="row between">
                  <span className="pill light">{item.type}</span>
                  <ArrowRight size={20} />
                </div>
                <h3>RFC {item.number}</h3>
                <strong>{item.name}</strong>
                <p>{item.detail}</p>
              </a>
            ))}
          </div>
        </div>
      </section>
      <section className="wrap home-foot">
        <Network size={22} />
        <span>
          RFC Editor and IETF Datatracker evidence, checked through GenLayer
          consensus.
        </span>
        <a href="/guide">
          Read the verification guide <ArrowRight size={15} />
        </a>
      </section>
    </>
  );
}

export function Explore({ watch, setWatch, openObservation, activity }) {
  const params = new URLSearchParams(location.search);
  const raw = params.get("rfc");
  const number = parseRfc(raw);
  const age = parseAge(params.get("age"));
  const [threshold, setThreshold] = useState(() => cutoff(age));
  const [refresh, setRefresh] = useState(0);
  const finalCount = activity.filter((entry) => entry.success).length;
  const { plan, loading, error } = usePlan(
    number,
    threshold,
    refresh + finalCount,
  );
  const saved = watch.includes(number);
  const pending = new Set(
    activity
      .filter((entry) => !entry.finalized && !entry.canceled)
      .map((entry) => entry.number),
  );
  const reload = () => {
    setThreshold(cutoff(age));
    setRefresh((value) => value + 1);
  };
  return (
    <div className="wrap page">
      <a className="text-link back" href="/">
        <ArrowLeft size={15} /> Overview
      </a>
      <div className="page-intro">
        <div>
          <span className="eyebrow">FINALIZED CONTRACT STATE</span>
          <h1>{number ? `RFC ${number}` : "Explore lineage"}</h1>
          <p>Trace replacement edges and find the next document to review.</p>
        </div>
        <SearchForm initial={raw || ""} age={age || 0} compact />
      </div>
      {raw && !number && (
        <p className="alert" role="alert">
          Enter an RFC number from 1 to 99999.
        </p>
      )}
      {age === null && (
        <p className="alert" role="alert">
          The age limit must be between 0 and 365 days. This view uses no age
          limit.
        </p>
      )}
      {!number && (
        <div className="example-grid">
          {examples.map((item) => (
            <a
              className="example"
              key={item.number}
              href={exploreUrl(item.number)}
            >
              <h3>RFC {item.number}</h3>
              <p>{item.name}</p>
            </a>
          ))}
        </div>
      )}
      {number && (
        <>
          <div className="toolbar">
            <form action="/explore" className="row">
              <input type="hidden" name="rfc" value={number} />
              <label>
                Max age in days{" "}
                <input
                  aria-label="Max age in days"
                  type="number"
                  name="age"
                  min="0"
                  max="365"
                  defaultValue={age ?? 0}
                  required
                />
              </label>
              <button className="button secondary small">Apply</button>
            </form>
            <div className="row actions">
              <button className="button secondary small" onClick={reload}>
                <RefreshCw size={15} /> Reload state
              </button>
              <button
                type="button"
                className="button secondary small"
                aria-pressed={saved}
                onClick={() =>
                  setWatch(
                    saved
                      ? watch.filter((item) => item !== number)
                      : [...watch, number],
                  )
                }
              >
                <Bookmark size={15} />
                {saved ? "Saved" : "Watch RFC"}
              </button>
            </div>
          </div>
          <p className="micro">
            {age
              ? `Evidence must have been observed in the last ${age} days.`
              : "Any finalized observation age is allowed."}
          </p>
          <Sources number={number} />
          {loading && (
            <p className="empty" role="status">
              Reading the finalized migration plan…
            </p>
          )}
          {error && (
            <p className="alert" role="alert">
              Studio Dev read failed. {error}
            </p>
          )}
          {plan && (
            <>
              <section className="result">
                <div className="row between section-title">
                  <div>
                    <Status status={plan.status} />
                    <h2>Migration frontier</h2>
                  </div>
                  <button
                    type="button"
                    className="button secondary small"
                    onClick={() =>
                      saveFile(`rfc-${number}-migration.json`, {
                        contract: CONTRACT,
                        chainId: 61997,
                        minCheckedAt: threshold,
                        plan,
                      })
                    }
                  >
                    <ArrowDownToLine size={16} /> Export plan
                  </button>
                </div>
                <div className="frontier">
                  {plan.terminal_candidates.length ? (
                    plan.terminal_candidates.map((item) => (
                      <a
                        href={exploreUrl(item, age)}
                        className="rfc-chip"
                        key={item}
                      >
                        RFC {item} <ArrowRight size={14} />
                      </a>
                    ))
                  ) : (
                    <span>No terminal candidate yet</span>
                  )}
                </div>
                {plan.splits.length > 0 && (
                  <p>
                    Review all paths from{" "}
                    {plan.splits.map((item) => `RFC ${item}`).join(", ")}.
                  </p>
                )}
                {plan.status === "incomplete" &&
                  plan.terminal_candidates.length > 0 && (
                    <p>
                      These candidates cover only the branches with fresh
                      evidence.
                    </p>
                  )}
                {plan.cycle_entries.length > 0 && (
                  <p className="alert">
                    A cycle was detected at RFC {plan.cycle_entries.join(", ")}.
                  </p>
                )}
                {plan.node_limit_reached && (
                  <p className="alert">
                    The 32-document traversal limit was reached.
                  </p>
                )}
                {blockers(plan).map((item) => (
                  <div className="blocker row between" key={item.number}>
                    <span>
                      <strong>RFC {item.number}</strong> · {item.reason}
                    </span>
                    <button
                      className="button secondary small"
                      disabled={pending.has(item.number)}
                      onClick={() => openObservation(item.number)}
                    >
                      {pending.has(item.number)
                        ? "Awaiting finalization"
                        : "Verify checkpoint"}
                      <ArrowRight size={15} />
                    </button>
                  </div>
                ))}
                {!blockers(plan).some((item) => item.number === number) && (
                  <button
                    className="button secondary small"
                    disabled={pending.has(number)}
                    onClick={() => openObservation(number)}
                  >
                    <RefreshCw size={15} />
                    {pending.has(number)
                      ? "Awaiting finalization"
                      : `Refresh RFC ${number}`}
                  </button>
                )}
              </section>
              <div className="section-title">
                <h2>Observed lineage</h2>
              </div>
              <LineageCards plan={plan} age={age} />
            </>
          )}
        </>
      )}
    </div>
  );
}

export function Watchlist({ watch, setWatch }) {
  const [input, setInput] = useState("");
  const [ageInput, setAgeInput] = useState("0");
  const [error, setError] = useState("");
  const [scan, setScan] = useState(null);
  const [busy, setBusy] = useState(false);
  async function check() {
    const age = parseAge(ageInput);
    if (age === null)
      return setError("Enter an age limit between 0 and 365 days.");
    setBusy(true);
    setError("");
    setScan(null);
    const minCheckedAt = cutoff(age);
    const results = [];
    for (let offset = 0; offset < watch.length; offset += 4) {
      results.push(
        ...(await Promise.all(
          watch.slice(offset, offset + 4).map(async (number) => {
            try {
              return { number, plan: await readPlan(number, minCheckedAt) };
            } catch (failure) {
              return { number, error: describeError(failure) };
            }
          }),
        )),
      );
    }
    setScan({
      age,
      minCheckedAt,
      results,
      generatedAt: new Date().toISOString(),
    });
    setBusy(false);
  }
  function add(event) {
    event.preventDefault();
    const number = parseRfc(input);
    if (!number) return setError("Enter a valid RFC number.");
    if (watch.includes(number))
      return setError(`RFC ${number} is already saved.`);
    setWatch([...watch, number]);
    setInput("");
    setError("");
    setScan(null);
  }
  return (
    <div className="wrap page">
      <div className="page-intro">
        <div>
          <span className="eyebrow">DEPENDENCY INVENTORY</span>
          <h1>Migration watchlist</h1>
          <p>
            Track the standards your project depends on and check them against
            one freshness policy.
          </p>
        </div>
      </div>
      <div className="toolbar">
        <form className="row" onSubmit={add}>
          <label className="sr" htmlFor="add-rfc">
            RFC to watch
          </label>
          <input
            id="add-rfc"
            placeholder="RFC number"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            required
          />
          <button
            className="button secondary small"
            disabled={busy || watch.length >= 32}
          >
            <Bookmark size={15} /> Add RFC
          </button>
        </form>
        <div className="row actions">
          <label>
            Max age in days{" "}
            <input
              aria-label="Max age in days"
              type="number"
              min="0"
              max="365"
              value={ageInput}
              disabled={busy}
              onChange={(event) => {
                setAgeInput(event.target.value);
                setScan(null);
              }}
            />
          </label>
          <button
            className="button primary small"
            disabled={!watch.length || busy}
            onClick={check}
          >
            <ListChecks size={16} />
            {busy ? "Checking…" : "Check watchlist"}
          </button>
        </div>
      </div>
      <p className="micro">
        Stored in this browser · {watch.length} of 32 RFCs · 0 days allows any
        age
      </p>
      {error && (
        <p className="alert" role="alert">
          {error}
        </p>
      )}
      {!watch.length && (
        <div className="empty">
          Add an RFC to check it against finalized GenLayer evidence.
        </div>
      )}
      {watch.map((number) => {
        const row = scan?.results.find((entry) => entry.number === number);
        return (
          <div key={number} className="data-row">
            <a href={exploreUrl(number, scan?.age ?? parseAge(ageInput))}>
              <strong>RFC {number}</strong>
              <ArrowRight size={15} />
            </a>
            <div>
              {row?.plan && (
                <>
                  <Status status={row.plan.status} />
                  <span className="micro">
                    {row.plan.terminal_candidates.length} candidate(s) ·{" "}
                    {blockers(row.plan).length} evidence gap(s)
                  </span>
                </>
              )}
              {row?.error && (
                <span className="muted" title={row.error}>
                  Studio Dev read failed
                </span>
              )}
            </div>
            <button
              className="icon-button"
              type="button"
              aria-label={`Remove RFC ${number}`}
              disabled={busy}
              onClick={() => {
                setWatch(watch.filter((item) => item !== number));
                setScan(null);
              }}
            >
              <Trash2 size={17} />
            </button>
          </div>
        );
      })}
      {scan && (
        <button
          className="button secondary export"
          onClick={() =>
            saveFile("rfc-atlas-watchlist.json", {
              contract: CONTRACT,
              chainId: 61997,
              ...scan,
            })
          }
        >
          <ArrowDownToLine size={16} /> Export watchlist report
        </button>
      )}
    </div>
  );
}

export function Activity({ activity }) {
  const [hash, setHash] = useState("");
  const [lookup, setLookup] = useState(null);
  const [loading, setLoading] = useState(false);
  async function inspect(event) {
    event.preventDefault();
    const value = hash.trim();
    if (!TX_HASH.test(value)) {
      setLookup({ error: "Enter a 32-byte transaction hash." });
      return;
    }
    setLoading(true);
    setLookup(null);
    try {
      const receipt = await getReceipt(value);
      setLookup(
        receipt.recipient.toLowerCase() === CONTRACT.toLowerCase()
          ? { hash: value, ...receipt }
          : { error: "This transaction targets another contract." },
      );
    } catch (error) {
      setLookup({ error: describeError(error) });
    } finally {
      setLoading(false);
    }
  }
  return (
    <div className="wrap page">
      <div className="page-intro">
        <div>
          <span className="eyebrow">CONSENSUS RECEIPTS</span>
          <h1>Activity</h1>
          <p>
            Resume the status of submitted observations and inspect a
            transaction hash.
          </p>
        </div>
      </div>
      <form className="toolbar lookup" onSubmit={inspect}>
        <label htmlFor="receipt">Transaction hash</label>
        <input
          id="receipt"
          value={hash}
          onChange={(event) => setHash(event.target.value)}
          placeholder="0x…"
          required
        />
        <button className="button primary small" disabled={loading}>
          {loading ? "Checking…" : "Look up"}
          <ArrowRight size={15} />
        </button>
      </form>
      {lookup?.error && (
        <p className="alert" role="alert">
          {lookup.error}
        </p>
      )}
      {lookup?.hash && <Receipt entry={lookup} />}
      <div className="section-title">
        <h2>Submitted from this browser</h2>
      </div>
      {!activity.length && (
        <div className="empty">
          Checkpoint updates you submit here appear once a hash is available.
        </div>
      )}
      {activity.map((entry) => (
        <Receipt key={entry.hash} entry={entry} />
      ))}
    </div>
  );
}

function Receipt({ entry }) {
  const status = entry.finalized
    ? entry.success
      ? "Finalized · success"
      : "Finalized · failed"
    : entry.canceled
      ? "Canceled"
      : entry.status || "Submitted";
  return (
    <div className="data-row receipt">
      <div>
        <strong>
          {entry.number ? `RFC ${entry.number}` : "Contract transaction"}
        </strong>
        <span className="micro">
          {entry.hash.slice(0, 12)}…{entry.hash.slice(-8)}
        </span>
      </div>
      <div>
        <span
          className={`pill ${entry.success ? "green" : entry.finalized || entry.canceled ? "amber" : "light"}`}
        >
          {status}
        </span>
        {entry.outcome && <span className="micro">{entry.outcome}</span>}
        {entry.warning && (
          <span className="micro">
            Receipt temporarily unavailable. Tracking will retry.
          </span>
        )}
      </div>
      <External href={txUrl(entry.hash)}>Explorer</External>
    </div>
  );
}

export function Guide() {
  return (
    <div className="wrap page guide">
      <div className="page-intro">
        <div>
          <span className="eyebrow">OPERATOR GUIDE</span>
          <h1>How verification works</h1>
          <p>
            Use finalized checkpoints to decide which RFCs need a migration
            review.
          </p>
        </div>
      </div>
      <div className="guide-grid">
        <article>
          <GitFork size={24} />
          <h2>Trace an RFC</h2>
          <p>
            Enter an RFC number. Replacement edges lead to newer documents. An
            update is shown separately because it can amend a standard without
            replacing it.
          </p>
          <a className="text-link" href="/explore?rfc=7230">
            Open the HTTP split <ArrowRight size={15} />
          </a>
        </article>
        <article>
          <RefreshCw size={24} />
          <h2>Verify evidence</h2>
          <p>
            Connect an EIP-1193 wallet on Studio Dev, prepare an observation,
            review its estimated fee and sign. The contract checks RFC Editor
            and Datatracker metadata on each validator. A successful observation
            increments the expected revision.
          </p>
        </article>
        <article>
          <ListChecks size={24} />
          <h2>Review the frontier</h2>
          <p>
            For a branch review, inspect every replacement path. Evidence
            required means at least one checkpoint is missing, stale, cyclic, or
            beyond the traversal limit. A terminal remains subject to technical
            review before migration.
          </p>
        </article>
        <article>
          <BookOpen size={24} />
          <h2>Keep a record</h2>
          <p>
            Save RFCs to the watchlist, set a maximum evidence age, and export a
            JSON report. The Activity page follows each submitted hash through
            finalization.
          </p>
          <a className="text-link" href="/watchlist">
            Open watchlist <ArrowRight size={15} />
          </a>
        </article>
      </div>
      <div className="links export">
        <External href={`${EXPLORER}/address/${CONTRACT}`}>
          Studio Dev contract
        </External>
        <External href={`${SOURCE}/tree/main/contracts`}>
          Contract source
        </External>
        <External href="https://docs.genlayer.com/api-references/genlayer-js">
          GenLayerJS reference
        </External>
      </div>
    </div>
  );
}
