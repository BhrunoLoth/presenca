import { defineConfig } from "@caatinga/core";

const ADMIN_V1 = "GANO73BH5YVD5YKWMVMGRPD32V6RXLPDFYT3CVXW7O7DMTNXDY73BV4G";

// Seed determinístico: 3 check-ins do admin logo após o deploy completo.
// Cada check_in retorna a contagem do participante, então o expect valida 1, 2 e 3.
const seedCheckIns = ["1", "2", "3"].map((expected) => ({
  contract: "presenca",
  method: "check_in",
  args: { attendee: "${source.address}" },
  expect: expected
}));

export default defineConfig({
  project: "presenca",
  defaultNetwork: "testnet",
  contracts: {
    presenca: {
      path: "./contracts/presenca",
      wasm: "./contracts/presenca/target/wasm32v1-none/release/presenca.wasm",
      // Construtor: quem faz o deploy vira admin (único que pode chamar upgrade).
      deployArgs: { admin: "${source.address}" }
    }
  },
  postDeploy: seedCheckIns,
  // Conferência logo após o seed (rodada com a identidade de deploy).
  postDeployRead: [
    { contract: "presenca", method: "admin", kind: "read", expect: "\"${source.address}\"" },
    { contract: "presenca", method: "checkins", kind: "read", args: { attendee: "${source.address}" }, expect: "3" },
    { contract: "presenca", method: "total", kind: "read", expect: "3" }
  ],
  // Smoke usado no CI com uma identidade sem poder de admin.
  // Depois dos upgrades v1 -> v2 (+ migrate) -> v3: prova que os dados da v1 seguem lá no schema novo.
  // schema_version continua 2 na demo: o finalize() (schema 3, ponto sem volta) só roda no ensaio do CI.
  // ADMIN_V1 é a conta pública (G...) que fez o seed na v1; não é segredo.
  // total >= 4: 3 check-ins de seed na v1 + 1 de outra conta na v2 (ops/logs/06-rollback-drill.txt).
  // É ">= 4" e não exato porque o teste e2e do check-in (scripts/e2e-checkin.ts) e o front somam check-ins.
  smoke: {
    reads: [
      { contract: "presenca", method: "version", expect: "3" },
      { contract: "presenca", method: "schema_version", expect: "2" },
      { contract: "presenca", method: "total", expect: { matcher: "matches", value: "^([4-9]|[1-9][0-9]+)$" } },
      { contract: "presenca", method: "admin", expect: JSON.stringify(ADMIN_V1) },
      { contract: "presenca", method: "checkins", args: { attendee: ADMIN_V1 }, expect: "3" },
      {
        contract: "presenca",
        method: "attendee",
        args: { attendee: ADMIN_V1 },
        expect: { matcher: "jsonEquals", value: JSON.stringify({ checkins: 3, last_ledger: 0, points: 30 }) }
      }
    ]
  },
  // Sem frontend: bindings TS gerados pelo ctg generate (nunca editados à mão) para o doctor --strict.
  frontend: { bindingsOutput: "./bindings" },
  networks: {
    testnet: {
      rpcUrl: "https://soroban-testnet.stellar.org",
      networkPassphrase: "Test SDF Network ; September 2015"
    },
    mainnet: {
      rpcUrl: "https://mainnet.sorobanrpc.com",
      networkPassphrase: "Public Global Stellar Network ; September 2015"
    }
  }
});
