import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  GitBranch,
  GitFork,
  Search,
} from "lucide-react";
import { editorUrl, exploreUrl, ietfUrl, states } from "./domain.js";

export function External({ href, children }) {
  return (
    <a className="external" href={href} target="_blank" rel="noreferrer">
      {children}
      <ArrowUpRight size={14} />
    </a>
  );
}

export function SearchForm({ initial = "", age = 0, compact = false }) {
  return (
    <form className={`search ${compact ? "compact" : ""}`} action="/explore">
      <label>
        <Search size={19} />
        <span className="sr">RFC number</span>
        <input
          name="rfc"
          defaultValue={initial}
          placeholder="Try RFC 7230"
          required
        />
      </label>
      {age > 0 && <input type="hidden" name="age" value={age} />}
      <button className="button primary">
        Trace RFC <ArrowRight size={17} />
      </button>
    </form>
  );
}

export function Status({ status }) {
  const state = states[status];
  return state ? (
    <span className={`pill ${state.tone}`}>{state.label}</span>
  ) : null;
}

export function Sources({ number }) {
  return (
    <div className="links">
      <External href={editorUrl(number)}>RFC Editor</External>
      <External href={ietfUrl(number)}>IETF Datatracker</External>
    </div>
  );
}

export function LineageCards({ plan, age }) {
  const entries = Object.entries(plan.observed).sort(([a], [b]) =>
    Number(a) === plan.rfc
      ? -1
      : Number(b) === plan.rfc
        ? 1
        : Number(a) - Number(b),
  );
  if (!entries.length)
    return (
      <p className="empty">No finalized checkpoints meet this policy yet.</p>
    );
  return (
    <div className="lineage-cards">
      {entries.map(([key, point]) => {
        const number = Number(key);
        const terminal = plan.terminal_candidates.includes(number);
        return (
          <article className="lineage-card" key={key}>
            <div className="row between">
              <h3>RFC {number}</h3>
              <span className={`pill ${terminal ? "green" : "light"}`}>
                {number === plan.rfc
                  ? "Root"
                  : terminal
                    ? "Terminal"
                    : "Branch"}
              </span>
            </div>
            <p className="micro">
              Revision {point.revision} ·{" "}
              {new Date(point.checked_at * 1000)
                .toISOString()
                .slice(0, 16)
                .replace("T", " ")}{" "}
              UTC
            </p>
            <div className="edge-row">
              <GitFork size={16} />
              <strong>Replaced by</strong>
              <div>
                {point.replaced_by.length ? (
                  point.replaced_by.map((target) => (
                    <a
                      key={target}
                      className="rfc-chip"
                      href={exploreUrl(target, age)}
                    >
                      {target}
                    </a>
                  ))
                ) : (
                  <span className="muted">None recorded</span>
                )}
              </div>
            </div>
            <div className="edge-row amendment">
              <GitBranch size={16} />
              <strong>Updated by</strong>
              <div>
                {point.updated_by.length ? (
                  point.updated_by.map((target) => (
                    <a
                      key={target}
                      className="rfc-chip"
                      href={exploreUrl(target, age)}
                    >
                      {target}
                    </a>
                  ))
                ) : (
                  <span className="muted">None recorded</span>
                )}
              </div>
            </div>
            <Sources number={number} />
          </article>
        );
      })}
    </div>
  );
}

export function ForkGraphic({ plan, loading, error }) {
  const root = plan?.rfc ?? 7230;
  const branches = plan?.observed[String(root)]?.replaced_by ?? [];
  return (
    <div className="visual" aria-label="Live HTTP example">
      <div className="row between visual-heading">
        <span>
          <GitFork size={16} /> HTTP LINEAGE
        </span>
        <span className="live">
          <i />{" "}
          {loading
            ? "CONNECTING"
            : error
              ? "RPC UNAVAILABLE"
              : "FINALIZED STATE"}
        </span>
      </div>
      {error ? (
        <div className="graph-empty">
          <p>Studio Dev is temporarily unavailable.</p>
          <a href="/explore?rfc=7230">
            Retry in the explorer <ArrowRight size={16} />
          </a>
        </div>
      ) : (
        <div className="graph">
          <a className="graph-node root-node" href={exploreUrl(root)}>
            <span>ROOT DOCUMENT</span>
            <strong>RFC {root}</strong>
          </a>
          <div
            className="graph-connector"
            style={{ "--branch-width": branches.length > 1 ? "50%" : "0%" }}
          >
            <ArrowDown size={17} />
          </div>
          {branches.length ? (
            <div className="graph-branches">
              {branches.map((number) => (
                <a
                  className="graph-node branch-node"
                  key={number}
                  href={exploreUrl(number)}
                >
                  <span>
                    {plan.terminal_candidates.includes(number)
                      ? "TERMINAL"
                      : "REPLACEMENT"}
                  </span>
                  <strong>RFC {number}</strong>
                </a>
              ))}
            </div>
          ) : (
            <p className="graph-hint">
              {loading
                ? "Reading finalized contract state…"
                : "No finalized replacements recorded."}
            </p>
          )}
        </div>
      )}
      <div className="visual-footer">
        <span>
          {plan?.observed[String(root)]?.updated_by.length
            ? `Amendment · RFC ${plan.observed[String(root)].updated_by.join(", RFC ")}`
            : "GenLayer Studio Dev"}
        </span>
        {plan && <Status status={plan.status} />}
      </div>
    </div>
  );
}
