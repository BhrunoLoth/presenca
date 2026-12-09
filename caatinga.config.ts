import { defineConfig } from "@caatinga/core";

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
  // Smoke usado no CI com uma identidade sem poder de admin: só lê estado global.
  smoke: {
    reads: [
      { contract: "presenca", method: "version", expect: "1" },
      { contract: "presenca", method: "total", expect: "3" },
      { contract: "presenca", method: "admin", expect: { matcher: "matches", value: "^\"G[A-Z2-7]{55}\"$" } }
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
