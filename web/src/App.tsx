import { useCallback, useEffect, useState } from "react";
import { WalletProvider, useWallet } from "@caatinga/client/react";
import { formatCaatingaError } from "@caatinga/core/browser";
import { WalletButton } from "./components/WalletButton";
import { WalletModal } from "./components/WalletModal";
import { appNetwork } from "./network.js";
import { stellarWalletAdapter } from "./wallet.js";
import { ADMIN_V1, presenca, presencaArtifact, unwrap, type Attendee } from "./caatinga.js";

const short = (v: string, head = 4, tail = 4) => (v.length > head + tail + 1 ? `${v.slice(0, head)}…${v.slice(-tail)}` : v);
const explorer = (kind: "contract" | "tx" | "account", id: string) =>
  `https://stellar.expert/explorer/${appNetwork.name}/${kind}/${id}`;
const fmtDate = (iso: string) =>
  new Date(iso).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

interface ChainState {
  version: number;
  schema: number;
  total: number;
  seed: Attendee;
}

function useChainState() {
  const [state, setState] = useState<ChainState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [version, schema, total, seed] = await Promise.all([
        presenca.read<number>("version"),
        presenca.read<number>("schema_version"),
        presenca.read<number>("total"),
        presenca.read<Attendee>("attendee", { attendee: ADMIN_V1 }).then((a) => unwrap<Attendee>(a)),
      ]);
      setState({ version, schema, total, seed });
    } catch (caught) {
      setError(formatCaatingaError(caught));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return { state, error, loading, refresh };
}

function Stat({ label, value, hint, tone }: { label: string; value: string; hint?: string; tone?: "accent" | "gold" }) {
  return (
    <div className={`stat ${tone ? `stat--${tone}` : ""}`}>
      <span className="stat__label">{label}</span>
      <span className="stat__value">{value}</span>
      {hint ? <span className="stat__hint">{hint}</span> : null}
    </div>
  );
}

function CheckInPanel({ onDone }: { onDone: () => void }) {
  const { publicKey } = useWallet();
  const [me, setMe] = useState<Attendee | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tx, setTx] = useState<string | null>(null);

  const loadMe = useCallback(async () => {
    if (!publicKey) return setMe(null);
    try {
      setMe(unwrap<Attendee>(await presenca.read<Attendee>("attendee", { attendee: publicKey })));
    } catch (caught) {
      setError(formatCaatingaError(caught));
    }
  }, [publicKey]);

  useEffect(() => {
    void loadMe();
  }, [loadMe]);

  async function checkIn() {
    if (!publicKey) return;
    setBusy(true);
    setError(null);
    setTx(null);
    try {
      const res = await presenca.invoke("check_in", { attendee: publicKey });
      if (res.status === "confirmed") {
        setTx(res.transactionHash ?? null);
        await loadMe();
        onDone();
      } else {
        setError(res.status === "failed" ? "A transação falhou na rede." : "Transação pendente: confira no explorer.");
        if (res.transactionHash) setTx(res.transactionHash);
      }
    } catch (caught) {
      setError(formatCaatingaError(caught));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="panel" aria-labelledby="checkin-title">
      <header className="panel__head">
        <p className="eyebrow">Ação</p>
        <h2 id="checkin-title">Registrar presença</h2>
      </header>

      {publicKey ? (
        <>
          <div className="me">
            <div>
              <span className="me__label">Sua conta</span>
              <a className="mono" href={explorer("account", publicKey)} target="_blank" rel="noreferrer">
                {short(publicKey, 6, 6)}
              </a>
            </div>
            <div>
              <span className="me__label">Check-ins</span>
              <span className="mono me__num">{me ? me.checkins : "—"}</span>
            </div>
            <div>
              <span className="me__label">Pontos</span>
              <span className="mono me__num me__num--gold">{me ? me.points : "—"}</span>
            </div>
          </div>
          <button type="button" className="primary" onClick={checkIn} disabled={busy}>
            {busy ? "Assinando e enviando…" : "Fazer check-in (+10 pontos)"}
          </button>
          <p className="fine">
            Chama <code>check_in(attendee)</code> com a sua assinatura, via <code>@caatinga/client</code>. Testnet apenas.
          </p>
        </>
      ) : (
        <p className="muted">Conecte uma carteira Stellar (Freighter, xBull, Albedo…) na testnet para fazer check-in. A leitura do painel funciona sem carteira.</p>
      )}

      {tx ? (
        <p className="ok">
          Transação confirmada:{" "}
          <a className="mono" href={explorer("tx", tx)} target="_blank" rel="noreferrer">
            {short(tx, 8, 8)}
          </a>
        </p>
      ) : null}
      {error ? (
        <pre className="err" role="alert">
          {error}
        </pre>
      ) : null}
    </section>
  );
}

function PreservedPanel({ state }: { state: ChainState | null }) {
  const art = presencaArtifact();
  const history = art?.history ?? [];
  const firstV1 = history.find((h) => h.upgradeType === "in-place");
  const sameId = art ? history.every((h) => h.contractId === art.contractId) : false;
  const seedOk = state ? state.seed.checkins === 3 && state.seed.points === 30 : null;

  return (
    <section className="panel panel--wide" aria-labelledby="preserved-title">
      <header className="panel__head">
        <p className="eyebrow">Prova do upgrade</p>
        <h2 id="preserved-title">Estado preservado após o upgrade</h2>
      </header>

      <div className="preserved">
        <div className="timeline" aria-label="Linha do tempo do contrato">
          <div className="tl">
            <span className="tl__dot tl__dot--past" />
            <div>
              <span className="tl__tag">v1</span>
              <span className="mono tl__hash">{firstV1 ? short(firstV1.wasmHash, 8, 4) : "—"}</span>
              <span className="tl__when">{firstV1 ? `deploy ${fmtDate(firstV1.deployedAt)} · seed de 3 check-ins` : ""}</span>
            </div>
          </div>
          <div className="tl tl--arrow">
            <span className="tl__line" />
            <span className="tl__note">
              <code>ctg upgrade --expected-hash</code> → <code>migrate()</code>
            </span>
          </div>
          <div className="tl">
            <span className="tl__dot tl__dot--now" />
            <div>
              <span className="tl__tag tl__tag--now">v{state?.version ?? "?"}</span>
              <span className="mono tl__hash">{art ? short(art.wasmHash, 8, 4) : "—"}</span>
              <span className="tl__when">{firstV1 ? `upgrade ${fmtDate(firstV1.supersededAt)} · schema ${state?.schema ?? "?"}` : ""}</span>
            </div>
          </div>
        </div>

        <div className="proof">
          <div className={`check ${sameId ? "check--ok" : ""}`}>
            <span className="check__mark">{sameId ? "✓" : "…"}</span>
            <div>
              <strong>Mesmo contractId</strong>
              <span className="mono">{art ? short(art.contractId, 6, 6) : "—"}</span>
            </div>
          </div>
          <div className={`check ${seedOk ? "check--ok" : ""}`}>
            <span className="check__mark">{seedOk ? "✓" : "…"}</span>
            <div>
              <strong>Dados da v1 no schema v2</strong>
              <span>
                admin da v1: <b className="mono">{state ? state.seed.checkins : "—"}</b> check-ins ·{" "}
                <b className="mono">{state ? state.seed.points : "—"}</b> pontos (3 × 10)
              </span>
            </div>
          </div>
          <div className={`check ${state && state.seed.last_ledger === 0 ? "check--ok" : ""}`}>
            <span className="check__mark">{state && state.seed.last_ledger === 0 ? "✓" : "·"}</span>
            <div>
              <strong>Migração preguiçosa</strong>
              <span>
                <code>last_ledger = {state ? state.seed.last_ledger : "—"}</code>: dado ainda no formato v1, convertido na leitura
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Dashboard() {
  const { state, error, loading, refresh } = useChainState();
  const art = presencaArtifact();

  return (
    <main className="shell">
      <header className="topbar">
        <div className="brand">
          <span className="brand__mark" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round">
              <path d="M12 2.5 20.5 7v10L12 21.5 3.5 17V7z" opacity="0.45" />
              <path d="M7.5 8 12 16.5 16.5 8" />
            </svg>
          </span>
          <div>
            <p className="brand__team">Valhalla / FoxCorp</p>
            <h1>Presença</h1>
          </div>
        </div>
        <div className="topbar__right">
          <span className="pill">
            <span className="pill__dot" />
            {appNetwork.name}
          </span>
          {art ? (
            <a className="pill pill--link mono" href={explorer("contract", art.contractId)} target="_blank" rel="noreferrer">
              {short(art.contractId, 5, 5)}
            </a>
          ) : null}
          <WalletButton />
        </div>
      </header>

      <section className="stats" aria-label="Estado on-chain">
        <Stat label="Versão do contrato" value={state ? `v${state.version}` : "—"} hint={state ? `schema ${state.schema}` : undefined} tone="accent" />
        <Stat label="Check-ins totais" value={state ? String(state.total) : "—"} hint="leitura de total()" />
        <Stat label="Pontos do admin v1" value={state ? String(state.seed.points) : "—"} hint="vindos da v1" tone="gold" />
        <div className="stat stat--action">
          <button type="button" className="ghost" onClick={() => void refresh()} disabled={loading}>
            {loading ? "Lendo a testnet…" : "Atualizar"}
          </button>
          <span className="stat__hint">dados reais da testnet, lidos ao vivo por simulação no Soroban RPC (sem assinar)</span>
        </div>
      </section>

      {error ? (
        <pre className="err" role="alert">
          {error}
        </pre>
      ) : null}

      <div className="grid">
        <PreservedPanel state={state} />
        <CheckInPanel onDone={() => void refresh()} />
      </div>

      <footer className="foot">
        <span>
          Lido com <code>@caatinga/client</code> + bindings do <code>ctg generate</code> + <code>caatinga.artifacts.json</code>.
        </span>
        <span>Front de apoio, fora da avaliação da trilha.</span>
      </footer>
    </main>
  );
}

export default function App() {
  return (
    <WalletProvider adapter={stellarWalletAdapter} options={{ persist: true }}>
      <Dashboard />
      <WalletModal />
    </WalletProvider>
  );
}
