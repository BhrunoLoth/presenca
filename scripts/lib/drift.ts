// Lógica pura da checagem de deriva entre o código on-chain e o caatinga.artifacts.json.
// Separada do acesso à rede para ser testada sem testnet (scripts/lib/drift.test.ts).
//
// Motivo: `ctg inspect` e `ctg status` comparam artifact com o WASM local, mas não leem o
// hash do código que está de fato ativo na instância do contrato (FRICTION-LOG #15). Depois
// de um rollback por `ctg invoke <c>.upgrade`, o artifact diz v2 e a rede roda v1 sem alarme.

export type HistoryEntry = { wasmHash: string; supersededAt?: string; reason?: string; upgradeType?: string };
export type ContractArtifactLike = { contractId: string; wasmHash: string; history?: HistoryEntry[] };

export type DriftStatus =
  | { kind: "in-sync" }
  | { kind: "rolled-back"; historyIndex: number; supersededAt?: string }
  | { kind: "unknown-code" };

export function normalizeHash(hash: string): string {
  return hash.trim().toLowerCase();
}

/**
 * Classifica o hash on-chain em relação ao artifact:
 * - in-sync: igual ao wasmHash atual do artifact;
 * - rolled-back: igual a um hash anterior do history[] (rollback in-place que o kit não registrou);
 * - unknown-code: nenhum hash conhecido (upgrade feito fora do repo, ou artifact errado).
 */
export function classifyDrift(onChainHash: string, artifact: ContractArtifactLike): DriftStatus {
  const live = normalizeHash(onChainHash);
  if (live === normalizeHash(artifact.wasmHash)) return { kind: "in-sync" };
  const history = artifact.history ?? [];
  // O history[] cresce a cada upgrade; a entrada mais recente com o hash é a mais relevante.
  for (let i = history.length - 1; i >= 0; i--) {
    if (normalizeHash(history[i].wasmHash) === live) {
      return { kind: "rolled-back", historyIndex: i, supersededAt: history[i].supersededAt };
    }
  }
  return { kind: "unknown-code" };
}

export function describeDrift(name: string, onChainHash: string, artifact: ContractArtifactLike, status: DriftStatus): string[] {
  const short = (h: string) => `${h.slice(0, 8)}…${h.slice(-4)}`;
  const lines = [
    `contrato:         ${name} (${artifact.contractId})`,
    `artifact wasm:    ${artifact.wasmHash}`,
    `on-chain wasm:    ${normalizeHash(onChainHash)}`
  ];
  switch (status.kind) {
    case "in-sync":
      lines.push(`resultado:        OK, o código ativo é o do artifact (${short(artifact.wasmHash)})`);
      break;
    case "rolled-back":
      lines.push(
        `resultado:        DERIVA: o código ativo é o do history[${status.historyIndex}]` +
          (status.supersededAt ? ` (substituído em ${status.supersededAt})` : "") +
          ", não o wasmHash atual do artifact. Causas prováveis: rollback in-place por `ctg invoke <c>.upgrade`" +
          " (RUNBOOK cenário C) ou `ctg rollback --to` que restaurou o hash errado (FRICTION-LOG #24)."
      );
      break;
    case "unknown-code":
      lines.push("resultado:        DERIVA: o hash on-chain não está no artifact nem no history[]. Upgrade feito fora do repo?");
      break;
  }
  return lines;
}
