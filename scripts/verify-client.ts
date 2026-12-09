// Verificação pela camada de aplicação: lê o contrato com @caatinga/client, do mesmo jeito que um
// frontend leria (bindings gerados pelo `ctg generate` + contractId do caatinga.artifacts.json).
// Prova que "a aplicação continua funcionando" depois do upgrade, sem Stellar CLI e sem chave:
// as leituras usam a conta nula (DEFAULT_READ_SOURCE_ACCOUNT) e nada é assinado.
//
// Uso: npx tsx scripts/verify-client.ts [--expect-version 2]
import { readFileSync } from "node:fs";
import { createCaatingaClient } from "@caatinga/client";
import type { CaatingaArtifacts } from "@caatinga/core/browser";
import * as Presenca from "../bindings/presenca/index.js";

const ADMIN_V1 = "GANO73BH5YVD5YKWMVMGRPD32V6RXLPDFYT3CVXW7O7DMTNXDY73BV4G";
const argIdx = process.argv.indexOf("--expect-version");
const expectedVersion = argIdx > 0 ? Number(process.argv[argIdx + 1]) : 2;

const artifacts = JSON.parse(
  readFileSync(new URL("../caatinga.artifacts.json", import.meta.url), "utf8")
) as CaatingaArtifacts;

const client = createCaatingaClient({
  network: {
    name: "testnet",
    rpcUrl: "https://soroban-testnet.stellar.org",
    networkPassphrase: "Test SDF Network ; September 2015"
  },
  artifacts,
  contracts: { presenca: { binding: Presenca } }
});

const presenca = client.contract("presenca");
const failures: string[] = [];
function check(name: string, actual: unknown, expected: unknown) {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  console.log(`${ok ? "OK  " : "FAIL"} ${name}: ${JSON.stringify(actual)}${ok ? "" : ` (esperado ${JSON.stringify(expected)})`}`);
  if (!ok) failures.push(name);
}

const meta = await presenca.simulate<number>("version");
console.log(`contractId (via artifacts): ${meta.contractId}`);
check("version", meta.result, expectedVersion);
// 3 check-ins de seed (v1) + 1 de outra conta na v2 (drill de rollback). Pode crescer com o e2e/front, então >= 4.
const total = await presenca.read<number>("total");
check("total >= 4", Number(total) >= 4, true);
console.log(`     total atual: ${total}`);
check("checkins(admin v1)", await presenca.read<number>("checkins", { attendee: ADMIN_V1 }), 3);

if (expectedVersion >= 2) {
  check("schema_version", await presenca.read<number>("schema_version"), 2);
  const a = await presenca.read<{ checkins: number; points: number; last_ledger: number }>("attendee", {
    attendee: ADMIN_V1
  });
  check("attendee(admin v1)", { checkins: a.checkins, points: a.points, last_ledger: a.last_ledger }, {
    checkins: 3,
    points: 30,
    last_ledger: 0
  });
}

if (failures.length > 0) {
  console.error(`verify-client: ${failures.length} falha(s): ${failures.join(", ")}`);
  process.exit(1);
}
console.log("verify-client: aplicação lendo o contrato normalmente via @caatinga/client");
