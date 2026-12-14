import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { ArrowRight, ArrowUpRight, GitFork, Wallet, X } from "lucide-react";
import "@fontsource-variable/manrope";
import "@fontsource/ibm-plex-mono/400.css";
import {
  connectWallet,
  describeError,
  estimate,
  getReceipt,
  makeWriter,
  observation,
  quoteText,
  readCheckpoint,
  send,
  switchNetwork,
} from "./chain.js";
import {
  CONTRACT,
  EXPLORER,
  SOURCE,
  readLocal,
  txUrl,
  writeLocal,
} from "./domain.js";
import { Activity, Explore, Guide, Home, Watchlist } from "./pages.jsx";
import { External } from "./ui.jsx";
import "./style.css";

const nav = [
  ["/", "Overview"],
  ["/explore", "Explorer"],
  ["/watchlist", "Watchlist"],
  ["/activity", "Activity"],
  ["/guide", "Guide"],
];
const path = location.pathname.replace(/\/$/, "") || "/";
const providers = () =>
  [
    ["OKX Wallet", window.okxwallet?.ethereum ?? window.okxwallet],
    ...(
      window.ethereum?.providers ?? (window.ethereum ? [window.ethereum] : [])
    ).map((provider) => [
      provider.isMetaMask ? "MetaMask" : "Browser wallet",
      provider,
    ]),
  ].filter(
    ([, provider], index, all) =>
      provider?.request &&
      all.findIndex(([, item]) => item === provider) === index,
  );

function App() {
  const [watch, updateWatch] = useState(() => readLocal("watch", []));
  const [activity, setActivity] = useState(() => readLocal("activity", []));
  const activityRef = useRef(activity);
  const [wallet, setWallet] = useState(null);
  const [walletMenu, setWalletMenu] = useState(false);
  const [walletError, setWalletError] = useState("");
  const [observationRfc, setObservationRfc] = useState(null);
  const [storageError, setStorageError] = useState(false);
  const walletOptions = providers();

  function setWatch(next) {
    if (next.length > 32) return;
    updateWatch(next);
    if (!writeLocal("watch", next)) setStorageError(true);
  }
  function record(hash, changes) {
    const existing = activityRef.current.find((entry) => entry.hash === hash);
    const updated = existing
      ? activityRef.current.map((entry) =>
          entry.hash === hash ? { ...entry, ...changes } : entry,
        )
      : [{ hash, ...changes }, ...activityRef.current];
    activityRef.current = updated;
    setActivity(updated);
    if (!writeLocal("activity", updated)) setStorageError(true);
  }

  useEffect(() => {
    if (!wallet) return undefined;
    const invalidate = () => setWallet(null);
    wallet.provider.on?.("accountsChanged", invalidate);
    wallet.provider.on?.("chainChanged", invalidate);
    return () => {
      wallet.provider.removeListener?.("accountsChanged", invalidate);
      wallet.provider.removeListener?.("chainChanged", invalidate);
    };
  }, [wallet]);

  useEffect(() => {
    let stopped = false;
    const tick = async () => {
      const pending = activityRef.current.filter(
        (entry) => !entry.finalized && !entry.canceled,
      );
      await Promise.all(
        pending.map(async (entry) => {
          try {
            const receipt = await getReceipt(entry.hash);
            if (!stopped) record(entry.hash, { ...receipt, warning: false });
          } catch {
            if (!stopped && !entry.warning)
              record(entry.hash, { warning: true });
          }
        }),
      );
      if (!stopped) timer = window.setTimeout(tick, 5000);
    };
    let timer = window.setTimeout(tick, 0);
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, []);

  async function chooseWallet(provider) {
    setWalletError("");
    try {
      setWallet({ provider, account: await connectWallet(provider) });
      setWalletMenu(false);
    } catch (error) {
      setWalletError(describeError(error));
    }
  }

  const selected = nav.some(([url]) => url === path);
  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <header className="header">
        <div className="wrap head-inner">
          <a className="brand" href="/" aria-label="RFC Atlas home">
            <span className="brand-icon">
              <GitFork size={22} />
            </span>
            RFC<span className="brand-accent">Atlas</span>
          </a>
          <nav aria-label="Main navigation">
            {nav.map(([url, label]) => (
              <a
                key={url}
                href={url}
                aria-current={url === path ? "page" : undefined}
              >
                {label}
              </a>
            ))}
          </nav>
          <div className="wallet">
            <button
              className="button wallet-button"
              type="button"
              aria-expanded={walletMenu}
              onClick={() => setWalletMenu(!walletMenu)}
            >
              <Wallet size={16} />
              {wallet
                ? `${wallet.account.slice(0, 6)}…${wallet.account.slice(-4)}`
                : "Connect wallet"}
            </button>
            {walletMenu && (
              <div className="wallet-menu">
                <strong>Studio Dev wallet</strong>
                {wallet ? (
                  <button
                    className="button secondary"
                    onClick={() => {
                      setWallet(null);
                      setWalletMenu(false);
                    }}
                  >
                    Disconnect
                  </button>
                ) : walletOptions.length ? (
                  walletOptions.map(([label, provider], index) => (
                    <button
                      className="button secondary"
                      key={index}
                      onClick={() => chooseWallet(provider)}
                    >
                      {label}
                    </button>
                  ))
                ) : (
                  <p>
                    Open RFC Atlas in a browser with an EIP-1193 wallet
                    extension.
                  </p>
                )}
                {walletError && (
                  <p className="alert" role="alert">
                    {walletError}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </header>
      <main id="main">
        {storageError && (
          <p className="wrap alert" role="alert">
            Browser storage is unavailable. Save transaction links and exports
            before leaving the page.
          </p>
        )}
        {!selected && (
          <div className="wrap page">
            <h1>Page not found</h1>
            <a href="/">Back to RFC Atlas</a>
          </div>
        )}
        {path === "/" && <Home />}
        {path === "/explore" && (
          <Explore
            watch={watch}
            setWatch={setWatch}
            openObservation={setObservationRfc}
            activity={activity}
          />
        )}
        {path === "/watchlist" && (
          <Watchlist watch={watch} setWatch={setWatch} />
        )}
        {path === "/activity" && <Activity activity={activity} />}
        {path === "/guide" && <Guide />}
      </main>
      <footer className="footer">
        <div className="wrap row between">
          <div>
            <strong>RFC Atlas</strong>
            <span>GenLayer Studio Dev · 61997</span>
          </div>
          <div className="links">
            <External href={`${EXPLORER}/address/${CONTRACT}`}>
              Contract
            </External>
            <External href={SOURCE}>Source</External>
          </div>
        </div>
      </footer>
      {observationRfc && (
        <Observation
          number={observationRfc}
          wallet={wallet}
          walletOptions={walletOptions}
          chooseWallet={chooseWallet}
          walletError={walletError}
          activity={activity}
          record={record}
          close={() => setObservationRfc(null)}
        />
      )}
    </>
  );
}

function Observation({
  number,
  wallet,
  walletOptions,
  chooseWallet,
  walletError,
  activity,
  record,
  close,
}) {
  const modal = useRef(null);
  const [phase, setPhase] = useState("");
  const [quote, setQuote] = useState(null);
  const [error, setError] = useState("");
  const [hash, setHash] = useState("");
  useEffect(() => {
    modal.current.showModal();
  }, []);
  const receipt = activity.find((entry) => entry.hash === hash);
  const track = (value) => {
    setHash(value);
    record(value, { number, account: wallet.account });
  };
  async function prepare() {
    setPhase("Estimating consensus fee…");
    setError("");
    setQuote(null);
    try {
      await switchNetwork(wallet.provider);
      const point = await readCheckpoint(number);
      const call = observation(number, point.revision);
      const writer = makeWriter(wallet.account, wallet.provider, track);
      const fee = await estimate(writer, call);
      setQuote({
        writer,
        call,
        fee,
        revision: point.revision,
        account: wallet.account,
        provider: wallet.provider,
      });
    } catch (failure) {
      setError(describeError(failure));
    } finally {
      setPhase("");
    }
  }
  async function sign() {
    setError("");
    setPhase("Waiting for wallet signature…");
    try {
      const latest = await readCheckpoint(number);
      if (latest.revision !== quote.revision) {
        setQuote(null);
        throw new Error(
          "This checkpoint changed. Prepare a fresh observation.",
        );
      }
      const transactionHash = await send(quote.writer, quote.call, quote.fee);
      track(transactionHash);
    } catch (failure) {
      setError(describeError(failure));
    } finally {
      setPhase("");
    }
  }
  const ready =
    quote &&
    wallet?.account === quote.account &&
    wallet?.provider === quote.provider;
  return (
    <dialog
      ref={modal}
      className="observe-dialog"
      aria-labelledby="observe-title"
      onCancel={(event) => {
        event.preventDefault();
        if (!phase) close();
      }}
    >
      <div className="row between">
        <span className="eyebrow">STUDIO DEV · FULL CONSENSUS</span>
        <button
          className="icon-button"
          disabled={!!phase}
          onClick={close}
          aria-label="Close"
        >
          <X size={21} />
        </button>
      </div>
      <h2 id="observe-title">Verify RFC {number}</h2>
      <p>
        Ask GenLayer to compare both official indexes and update this
        checkpoint. Network fees use test GEN.
      </p>
      {hash ? (
        <div role="status" className="dialog-status">
          <strong>
            {receipt?.finalized
              ? receipt.success
                ? "Finalized successfully"
                : "Finalized with an execution error"
              : receipt?.canceled
                ? "Canceled"
                : receipt?.status || "Submitted"}
          </strong>
          <External href={txUrl(hash)}>View transaction</External>
          <a className="text-link" href="/activity">
            Track in Activity <ArrowRight size={16} />
          </a>
        </div>
      ) : !wallet ? (
        <div className="actions row">
          {walletOptions.length ? (
            walletOptions.map(([label, provider], index) => (
              <button
                className="button secondary small"
                key={index}
                onClick={() => chooseWallet(provider)}
              >
                {label}
              </button>
            ))
          ) : (
            <p>Connect a browser wallet to prepare the observation.</p>
          )}
          {walletError && (
            <p className="alert" role="alert">
              {walletError}
            </p>
          )}
        </div>
      ) : (
        <div className="dialog-status">
          <span className="micro">Sender {wallet.account}</span>
          {ready && (
            <>
              <div className="row between">
                <span>Expected revision</span>
                <strong>{quote.revision}</strong>
              </div>
              <div className="row between">
                <span>Estimated fee</span>
                <strong>{quoteText(quote.fee)}</strong>
              </div>
            </>
          )}
          <button
            className="button primary"
            disabled={!!phase}
            onClick={ready ? sign : prepare}
          >
            {phase ||
              (ready ? "Review and sign in wallet" : "Prepare observation")}
            <ArrowUpRight size={17} />
          </button>
        </div>
      )}
      {error && (
        <p className="alert" role="alert">
          {error}
          {hash ? " The transaction hash is available in Activity." : ""}
        </p>
      )}
    </dialog>
  );
}

createRoot(document.getElementById("root")).render(<App />);
