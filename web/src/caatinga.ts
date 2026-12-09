import { createCaatingaClient } from "@caatinga/client";
import type { CaatingaArtifacts } from "@caatinga/core/browser";
// Fonte única de verdade: o mesmo artifact e os mesmos bindings que o CLI gera na raiz do repo.
// Nada aqui é copiado ou editado à mão.
import artifactsJson from "../../caatinga.artifacts.json";
import * as Presenca from "../../bindings/presenca/index.js";
import { appNetwork } from "./network.js";
import { stellarWalletAdapter } from "./wallet.js";

export const artifacts = artifactsJson as CaatingaArtifacts;

export const caatingaClient = createCaatingaClient({
  network: appNetwork,
  artifacts,
  wallet: stellarWalletAdapter,
  contracts: {
    presenca: { binding: Presenca },
  },
});

export const presenca = caatingaClient.contract("presenca");

/** Conta que fez o seed de 3 check-ins na v1 (pública, não é segredo). */
export const ADMIN_V1 = "GANO73BH5YVD5YKWMVMGRPD32V6RXLPDFYT3CVXW7O7DMTNXDY73BV4G";

export interface Attendee {
  checkins: number;
  points: number;
  last_ledger: number;
}

export interface HistoryEntry {
  contractId: string;
  wasmHash: string;
  deployedAt: string;
  supersededAt: string;
  upgradeType?: string;
}

export function presencaArtifact() {
  const entry = artifacts.networks?.[appNetwork.name]?.contracts?.presenca as
    | { contractId: string; wasmHash: string; deployedAt: string; history?: HistoryEntry[] }
    | undefined;
  return entry;
}

/** Resultados `Result<T, Error>` dos bindings podem vir embrulhados; extrai o valor. */
export function unwrap<T>(value: unknown): T {
  if (value && typeof value === "object" && "unwrap" in value && typeof (value as { unwrap: unknown }).unwrap === "function") {
    return (value as { unwrap: () => T }).unwrap();
  }
  return value as T;
}
