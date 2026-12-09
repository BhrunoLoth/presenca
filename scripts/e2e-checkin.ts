// Teste ponta a ponta do check-in pelo mesmo caminho do front: @caatinga/client `invoke`
// com um CaatingaWalletAdapter. Em vez de Freighter/xBull, o adapter assina com uma conta
// DESCARTÁVEL criada em memória (Keypair.random), financiada pelo friendbot da testnet.
// A chave nunca é gravada em disco nem impressa; some quando o processo termina.
//
// Uso: npx tsx scripts/e2e-checkin.ts
// Efeito on-chain: +1 check-in no contrato (total cresce), por isso smoke/verify usam total >= 4.
import { readFileSync } from "node:fs";
import { createCaatingaClient, type CaatingaWalletAdapter } from "@caatinga/client";
import type { CaatingaArtifacts } from "@caatinga/core/browser";
import { Keypair, TransactionBuilder } from "@stellar/stellar-sdk";
import * as Presenca from "../bindings/presenca/index.js";

const NETWORK = {
  name: "testnet",
  rpcUrl: "https://soroban-testnet.stellar.org",
  networkPassphrase: "Test SDF Network ; September 2015"
};

const artifacts = JSON.parse(
  readFileSync(new URL("../caatinga.artifacts.json", import.meta.url), "utf8")
) as CaatingaArtifacts;

const kp = Keypair.random();
const pub = kp.publicKey();
console.log(`conta descartável: ${pub}`);

const fund = await fetch(`https://friendbot.stellar.org/?addr=${pub}`);
if (!fund.ok) throw new Error(`friendbot falhou: HTTP ${fund.status}`);
console.log("friendbot: conta financiada");

const wallet: CaatingaWalletAdapter = {
  async getPublicKey() {
    return pub;
  },
  async getNetworkPassphrase() {
    return NETWORK.networkPassphrase;
  },
  async signTransaction({ xdr, networkPassphrase }) {
    const tx = TransactionBuilder.fromXDR(xdr, networkPassphrase);
    tx.sign(kp);
    return tx.toXDR();
  }
};

const client = createCaatingaClient({
  network: NETWORK,
  artifacts,
  wallet,
  contracts: { presenca: { binding: Presenca } }
});
const presenca = client.contract("presenca");

const failures: string[] = [];
function check(name: string, ok: boolean, detail: string) {
  console.log(`${ok ? "OK  " : "FAIL"} ${name}: ${detail}`);
  if (!ok) failures.push(name);
}

const totalBefore = Number(await presenca.read<number>("total"));
console.log(`total antes: ${totalBefore}`);

const res = await presenca.invoke<number | { value: number }>("check_in", { attendee: pub });
// O contrato devolve Result<u32, Error>. Aqui o invoke entrega o Ok embrulhado ({ value }), enquanto
// read() já entrega o valor desembrulhado (ver FRICTION-LOG #22). Aceita os dois formatos.
const ret = typeof res.result === "object" && res.result !== null ? res.result.value : res.result;
check("invoke check_in", res.status === "confirmed", `status=${res.status} hash=${res.transactionHash ?? "?"}`);
check("retorno do check_in", Number(ret) === 1, `result=${JSON.stringify(res.result)}`);

const a = await presenca.read<{ checkins: number; points: number; last_ledger: number }>("attendee", {
  attendee: pub
});
check("attendee(conta nova)", a.checkins === 1 && a.points === 10 && a.last_ledger > 0, JSON.stringify(a));

const totalAfter = Number(await presenca.read<number>("total"));
check("total +1", totalAfter === totalBefore + 1, `${totalBefore} -> ${totalAfter}`);

if (failures.length > 0) {
  console.error(`e2e-checkin: ${failures.length} falha(s): ${failures.join(", ")}`);
  process.exit(1);
}
console.log("e2e-checkin: check-in assinado e confirmado via @caatinga/client invoke");
