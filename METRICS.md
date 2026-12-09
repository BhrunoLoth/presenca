# Métricas de uso do Caatinga

Métricas exigidas pela trilha, atualizadas a cada etapa. Horários em BRT (UTC-3).

## Linha do tempo

| Marco | Data/hora (BRT) | Fonte |
|---|---|---|
| Repositório criado no GitHub | 09/12/2026 17:24:15 | `created_at` da API do GitHub |
| Início do cronômetro (`ctg init`) | 09/12/2026 17:26:46 | timestamp registrado antes do comando |
| Projeto criado (`ctg init --minimal`) | 09/12/2026 17:26:51 | duração medida: ~5 s |
| `npm install` concluído | 09/12/2026 17:27 | 37 pacotes, ~2 s |
| Primeiro `ctg doctor` | 09/12/2026 17:27:18 | `ops/doctor-inicial.txt` |
| Ambiente preparado na máquina do Bruno (Windows 11 nativo) | 09/12/2026 17:37–17:44 | Node 24, Stellar CLI 30.0.1, rustup + toolchain GNU via winget/rustup |
| Identidade `admin` criada e financiada (friendbot) | 09/12/2026 17:44:51 | `stellar keys generate admin --network testnet --fund` |
| `ctg doctor --network testnet --source admin` | 09/12/2026 17:45 | `ops/doctor-com-identidade.txt` (Status: ready) |
| `ctg build app` | 09/12/2026 17:45:03–17:47:07 | `ops/logs/00-build-app.txt` (primeira compilação ~2 min) |
| Primeiro `ctg deploy` bem-sucedido | 09/12/2026 17:47:38 | `ops/logs/01-deploy-app.txt`; `deployedAt` 2026-12-09T20:47:38.753Z no artifact |

| Contrato `presenca` v1: testes unitários (5) | 09/12/2026 18:05 | `cargo test`, 5 passed |
| Deploy completo da v1 com hooks | 09/12/2026 18:10:26–18:10:58 | `ops/logs/02-deploy-presenca-v1.txt` (~32 s com 3 invokes e 3 leituras) |
| `ctg doctor --strict` = ready | 09/12/2026 18:14 | `ops/logs/02-doctor-strict-v1.txt` |

**Tempo até o primeiro `ctg deploy`:** **20 min 52 s** (17:26:46 → 17:47:38 BRT).

Composição honesta: ~10 min se perderam porque o primeiro ambiente (container Linux) não tinha Stellar CLI, e foi preciso passar para a máquina local e instalar a toolchain do zero no Windows. Do `ctg build` ao deploy confirmado foram ~2 min 35 s, dos quais ~2 min de compilação Rust a frio. O `ctg deploy` em si levou ~14 s.

Contrato `app` (stub do `--minimal`) na testnet: `CCADVQ6I3FHFKXJJCSI3JUIVHMTCY4CRK6WN2Y3OQKQTGFXCB2BDOTGU` ([stellar.expert](https://stellar.expert/explorer/testnet/contract/CCADVQ6I3FHFKXJJCSI3JUIVHMTCY4CRK6WN2Y3OQKQTGFXCB2BDOTGU)), wasmHash `bff2eeba…dc2cf`.

## Template inicial

`ctg init presenca --minimal` (scaffold mínimo: contrato `app` com `hello()` e `version()`, sem frontend). Escolhido porque a trilha não avalia frontend e o template padrão `react-vite-counter` não tem `upgrade()`.

## Versões

| Ferramenta | Versão | Como foi obtida |
|---|---|---|
| `@caatinga/cli` | 3.14.1 | `npx ctg version` (dist-tags `latest` e `next` = 3.14.1 no npm em 09/12) |
| `@caatinga/core` | 3.14.1 | `package-lock.json` |
| Node.js | 22.23.5 (container) / 24.22.1 (Windows, deploy) | `ctg doctor` |
| npm | 10.9.9 | `npm --version` |
| rustc / cargo | 1.97.0 (container) / 1.100.1 `x86_64-pc-windows-gnu` (Windows, deploy) | `ctg doctor`, `rustc --version` |
| Target WASM | `wasm32v1-none` | `ctg doctor` |
| soroban-sdk | 27.0.6 | `contracts/app/Cargo.toml` (gerado pelo scaffold) |
| `@stellar/stellar-sdk` | 17.5.0 | `ctg doctor` (aviso: testado até 16.0.1) |
| Stellar CLI | 30.0.1 | `stellar --version` (winget `Stellar.StellarCLI`; doctor avisa: testado até 28.0.0) |

## Comandos do Caatinga

Meta da equipe: usar o máximo possível do kit em cada etapa, com evidência.

| Comando | Status | Etapa | Observação |
|---|---|---|---|
| `ctg init --minimal` | usado | 0 | scaffold do repo |
| `ctg version` | usado | 0 | versão registrada acima |
| `ctg doctor --network --all-networks` | usado | 0 | `ops/doctor-inicial.txt` |
| `ctg build` | usado | 0 | falhou no container (sem Stellar CLI); ok no Windows, `ops/logs/00-build-app.txt` |
| `ctg doctor --network --source` | usado | 0 | `ops/doctor-com-identidade.txt` (Status: ready) |
| `ctg estimate deploy` | usado | 0 | rodou, mas taxa indisponível (friction #6), `ops/logs/01-estimate-deploy-app.txt` |
| `ctg deploy` | usado | 0 | primeiro deploy do stub `app`, `ops/logs/01-deploy-app.txt` |
| `ctg read` | usado | 0 | `app.version` = 1, `app.hello` = "hello", `ops/logs/01-verify-app.txt` |
| `ctg status` | usado | 0 | `ops/logs/01-verify-app.txt` |
| `ctg inspect` | usado | 0 | on-chain reachable, WASM local = artifact, `ops/logs/01-verify-app.txt` |
| `ctg identity` | avaliado | 0 | só tem `export`/`import`; não cria identidade, a chave saiu de `stellar keys generate` (friction #5) |
| `ctg deploy` (grafo completo, `deployArgs`, `postDeploy`, `postDeployRead`) | usado | 1 | v1 `CDVXCSQIHXKE4LPGJLZJBAJVPRWUK2JQARIXTK4NSP7IRMG2Y5LKZKVX`; 3 `check_in` com expect 1/2/3 e 3 leituras |
| `ctg smoke` | usado | 1 | 3 leituras (`version`, `total`, `admin` com `matches`) |
| `ctg read --expect` | usado | 1 | `checkins(admin)` = 3 |
| `ctg generate` | usado | 1 | bindings em `bindings/` para o `doctor --strict` |
| `ctg doctor --strict` | usado | 1 | ready, `ops/logs/02-doctor-strict-v1.txt`; também no CI |
| `ctg identity export` | usado | 1 | identidade `ci` exportada de diretório isolado |
| `ctg identity import` / `ctg ci run --strict` | no CI | 1 | dependem do secret no GitHub |
| `ctg upgrade --expected-hash --generate` | planejado | 2 | v1 → v2 in-place |
| `ctg invoke` | planejado | 2 e 3 | `migrate()` e rollback de código |
| `ctg generate` | planejado | 2 | bindings TS via `upgrade --generate` |
| `ctg wire` | planejado | 3 | reexecutar hooks na recuperação |
| `ctg rollback --to` | planejado | 3 | drill de redeploy (rollback lógico) |
| `ctg migrate artifacts` | planejado | 4 | checklist; esperado no-op em projeto novo |
| `ctg regression` | ignorado no contrato principal | n/a | faz `deploy --if-changed`, que cria contrato novo e perde estado |
| `ctg sync-env` | ignorado | n/a | sem frontend |
| `ctg zk ...` / `ctg estimate verify` | ignorado | n/a | fora do escopo (ZK) |
| `ctg dev` | ignorado | n/a | reservado, indisponível na pré-v1 |

## Testes

| Data/hora (BRT) | Comando | Resultado |
|---|---|---|
| 09/12 17:28 | `npm test` (cargo test do scaffold) | 2 passed, 0 failed (primeira compilação ~1m37s) |
| 09/12 18:05 | `cargo test` (presenca v1) | 5 passed, 0 failed (compilação a frio ~2m46s no Windows) |
