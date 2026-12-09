// Deriva on-chain x artifact: lê o hash do WASM que está ATIVO na instância do contrato
// (ledger entry ContractInstance, via Soroban RPC) e compara com o caatinga.artifacts.json.
// Complementa `ctg inspect`, que só confere artifact x WASM local (FRICTION-LOG #15).
//
// Usa o próprio @caatinga/core para carregar config, rede e artifacts: nenhum ID ou URL fixo aqui.
// Só leitura, sem chave. Sai com 1 se houver deriva (o CI falha e o RUNBOOK diz o que fazer).
//
// Uso: npx tsx scripts/drift-check.ts [--network testnet] [contrato ...]
import { loadConfig, readArtifacts, resolveNetwork } from "@caatinga/core";
import { Contract, rpc } from "@stellar/stellar-sdk";
import { classifyDrift, describeDrift, type ContractArtifactLike } from "./lib/drift.ts";

const argv = process.argv.slice(2);
const netIdx = argv.indexOf("--network");
const networkArg = netIdx >= 0 ? argv[netIdx + 1] : undefined;
const names = argv.filter((a, i) => !a.startsWith("--") && i !== netIdx + 1);

const config = await loadConfig();
const network = resolveNetwork(config, networkArg);
const artifacts = await readArtifacts();
const deployed = artifacts.networks[network.name]?.contracts ?? {};
// Só contratos que estão no config (o `app` do scaffold ficou no artifact, FRICTION-LOG #12).
const targets = names.length > 0 ? names : Object.keys(config.contracts).filter((c) => deployed[c]);
if (targets.length === 0) {
  console.error(`drift-check: nenhum contrato do config tem deploy em ${network.name}`);
  process.exit(1);
}

const server = new rpc.Server(network.config.rpcUrl);

async function onChainWasmHash(contractId: string): Promise<string> {
  const key = new Contract(contractId).getFootprint();
  // A testnet às vezes derruba a conexão (visto em 09/12: "fetch failed"); 3 tentativas com espera.
  let entries: rpc.Api.LedgerEntryResult[] = [];
  for (let attempt = 1; ; attempt++) {
    try {
      ({ entries } = await server.getLedgerEntries(key));
      break;
    } catch (err) {
      if (attempt >= 3) throw err;
      console.warn(`  RPC falhou (tentativa ${attempt}/3), repetindo: ${(err as Error).message}`);
      await new Promise((r) => setTimeout(r, 2000 * attempt));
    }
  }
  if (entries.length === 0) throw new Error(`instância de ${contractId} não encontrada (arquivada ou ID errado)`);
  const executable = entries[0].val.contractData().val().instance().executable();
  return Buffer.from(executable.wasmHash()).toString("hex");
}

console.log(`drift-check em ${network.name} (${network.config.rpcUrl})`);
let drift = 0;
for (const name of targets) {
  const artifact = deployed[name] as ContractArtifactLike | undefined;
  if (!artifact) {
    console.error(`FAIL ${name}: sem artifact em ${network.name}`);
    drift++;
    continue;
  }
  const live = await onChainWasmHash(artifact.contractId);
  const status = classifyDrift(live, artifact);
  for (const line of describeDrift(name, live, artifact, status)) console.log(`  ${line}`);
  if (status.kind !== "in-sync") drift++;
}

if (drift > 0) {
  console.error(`drift-check: ${drift} contrato(s) com deriva. Ver RUNBOOK.md, cenário F.`);
  process.exit(1);
}
console.log("drift-check: código on-chain confere com o artifact");
