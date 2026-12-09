import { test } from "node:test";
import assert from "node:assert/strict";
import { classifyDrift, describeDrift } from "./drift.ts";

const V1 = "c32f1077470f174d7965ee8cf3f012d2b345f53bf4fe16f1b0ac917ada050135";
const V2 = "81233862cf90017e408bc86479560fd225da241b789d9882348cf13fab43195c";

// Mesmo formato do caatinga.artifacts.json real depois do drill (v1 → v2 → v1 → v2).
const artifact = {
  contractId: "CDVXCSQIHXKE4LPGJLZJBAJVPRWUK2JQARIXTK4NSP7IRMG2Y5LKZKVX",
  wasmHash: V2,
  history: [
    { wasmHash: V1, supersededAt: "2026-12-09T21:41:36.702Z", reason: "upgrade", upgradeType: "in-place" },
    { wasmHash: V2, supersededAt: "2026-12-09T21:46:38.042Z", reason: "upgrade", upgradeType: "in-place" }
  ]
};

test("código on-chain igual ao artifact: in-sync", () => {
  assert.deepEqual(classifyDrift(V2, artifact), { kind: "in-sync" });
});

test("compara sem diferenciar maiúsculas e espaços", () => {
  assert.equal(classifyDrift(` ${V2.toUpperCase()} `, artifact).kind, "in-sync");
});

test("rollback in-place para a v1 é detectado e aponta a entrada do history", () => {
  const s = classifyDrift(V1, artifact);
  assert.equal(s.kind, "rolled-back");
  assert.equal(s.kind === "rolled-back" && s.historyIndex, 0);
});

test("hash desconhecido: unknown-code", () => {
  assert.equal(classifyDrift("ab".repeat(32), artifact).kind, "unknown-code");
});

test("artifact sem history: hash diferente é unknown-code", () => {
  assert.equal(classifyDrift(V1, { contractId: "C", wasmHash: V2 }).kind, "unknown-code");
});

test("descrição deixa claro quando há deriva", () => {
  const text = describeDrift("presenca", V1, artifact, classifyDrift(V1, artifact)).join("\n");
  assert.match(text, /DERIVA/);
  assert.match(text, /RUNBOOK cenário C/);
  assert.match(text, /history\[0\]/);
  const ok = describeDrift("presenca", V2, artifact, classifyDrift(V2, artifact)).join("\n");
  assert.match(ok, /OK, o código ativo é o do artifact/);
});
