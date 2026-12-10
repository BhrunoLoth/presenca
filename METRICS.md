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
| Contrato v2 + 8 testes (um roda o WASM v1 real) | 09/12/2026 18:38 | `cargo test`, 8 passed |
| `ctg upgrade --expected-hash` v1 → v2 (mesmo contractId) | 09/12/2026 18:41:21 | `ops/logs/04-upgrade-v2.txt` |
| `ctg invoke presenca.migrate` (2x, idempotente) | 09/12/2026 18:41:51–18:41:56 | `ops/logs/04-upgrade-v2.txt` |
| Smoke v2 (6 leituras) verde | 09/12/2026 18:42:31 | `ops/logs/04-upgrade-v2.txt` |
| Check de aplicação com `@caatinga/client` | 09/12/2026 18:44 | `ops/logs/05-verify-client-v2.txt` |
| Drill de rollback v2 → v1 → v2 | 09/12/2026 18:44:51–18:47 | `ops/logs/06-rollback-drill.txt` |
| README testado num clone limpo | 09/12/2026 18:52–18:58 | `ops/logs/08-clean-clone-readme.txt` |
| `ops/doctor-final.txt` (strict, ready) | 09/12/2026 19:00 | `ops/doctor-final.txt` |
| Front `web/` lendo a testnet | 09/12/2026 19:09 | navegador local; build `vite` ok |
| Check-in e2e via `@caatinga/client` `invoke` + `CaatingaWalletAdapter` (conta descartável) | 09/12/2026 22:28 | `ops/logs/10-e2e-checkin-wallet-adapter.txt` (status `confirmed`, total 4 → 5 → 6) |
| `drift-check` (hash on-chain x artifact) no CI, verde | 09/12/2026 22:40 | [run 48422734606](https://github.com/BhrunoLoth/presenca/actions/runs/48422734606), com evidências baixáveis (`testnet-evidence-<sha>`) |
| Drill de detecção de deriva: rollback v1 detectado, roll-forward por `invoke` | 09/12/2026 22:42:09–22:43:09 | `ops/logs/11-drift-detection-drill.txt` (~1 min; artifact sem mudança) |
| Ensaio automatizado de upgrade (workflow `Upgrade rehearsal`) verde, contrato descartável | 09/12/2026 23:20 | [run 48425831549](https://github.com/BhrunoLoth/presenca/actions/runs/48425831549); 4 tentativas antes por cache do cargo e hash dependente do host (FRICTION #23) |
| Ensaio com redeploy + `ctg rollback --to` verde (achado FRICTION #24) | 09/12/2026 23:58 | workflow `Upgrade rehearsal`, run #7 |
| v3 (`reconcile`/`finalize`) + 13 testes | 09/12/2026 23:59 | `cargo test`; ensaio manual v2 → v3 num contrato descartável na testnet antes de tocar a demo |
| Upgrade in-place v2 → v3 da demo (mesmo contractId), smoke v3 verde | 10/12/2026 00:03:33 | `ops/logs/12-upgrade-v3.txt`, tag `v3.0.0` |
| Ensaio completo v1 → v2 → rollback com escrita → v3 → reconcile → finalize → `ctg rollback` verde | 10/12/2026 00:10 | [run 48436659859](https://github.com/BhrunoLoth/presenca/actions/runs/48436659859) |

**Do upgrade ao smoke v2 verde:** 1 min 10 s (18:41:21 → 18:42:31), incluindo a leitura que confirma o bloqueio `NotMigrated` antes do `migrate`.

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
| Node.js | 22.23.5 (container) / 24.22.1 (Windows, deploy) / 22 (CI) | `ctg doctor` |
| npm | 10.9.9 | `npm --version` |
| rustc / cargo | 1.97.0 (container) / 1.100.1 `x86_64-pc-windows-gnu` (Windows, deploy) | `ctg doctor`, `rustc --version` |
| Target WASM | `wasm32v1-none` | `ctg doctor` |
| soroban-sdk | 27.0.6 | `contracts/app/Cargo.toml` (gerado pelo scaffold) |
| `@stellar/stellar-sdk` | 16.0.1 (instalado na Etapa 2) | `ctg doctor`; antes aparecia 17.5.0 sem estar no projeto (FRICTION #18) |
| Stellar CLI | 30.0.1 | `stellar --version` (winget `Stellar.StellarCLI`; doctor avisa: testado até 28.0.0) |

## Comandos do Caatinga: auditoria comando a comando

Feita em 09/12/2026 ao fim da Etapa 2, comparando `npx ctg --help` (3.14.1) e a documentação oficial (`docs/cli.md`, `docs/config.md`, `docs/automation.md`, `docs/client.md`, `docs/tutorials/contract-upgrade.md` no commit `74b2578` do repo do Caatinga) com o que o projeto realmente executou. Cada linha aponta a evidência. "Usado" significa que rodou contra este projeto e o resultado está num log versionado.

### Usados

| Comando / recurso | Uso correto segundo a doc | Onde | Evidência |
|---|---|---|---|
| `ctg init --minimal` | scaffold sem frontend | Etapa 0 | commit `1304c56` |
| `ctg version` | versão + dist-tag | Etapas 0 e CI | METRICS (versões), passo `npx ctg version` no CI |
| `ctg doctor --network --all-networks` | diagnóstico sem RPC | Etapa 0 | `ops/doctor-inicial.txt` |
| `ctg doctor --source` | confere a identidade | Etapa 0 | `ops/doctor-com-identidade.txt` |
| `ctg doctor --strict` | bloqueia bindings não frescos e env | Etapas 1 e 2, CI | `ops/logs/02-doctor-strict-v1.txt`, `ops/logs/07-doctor-strict-v2.txt` |
| `ctg build <contrato>` | `stellar contract build` (wasm32v1-none) | todas | `ops/logs/00-build-app.txt`, `02-build-presenca-v1.txt`, CI |
| `ctg estimate deploy` | estimativa de taxa por simulação | Etapas 0 e 1 | `ops/logs/01-estimate-*`, `02-estimate-*`; falha documentada (FRICTION #6, #9) |
| `ctg deploy <contrato>` | deploy de um contrato, sem hooks | Etapa 0 | `ops/logs/01-deploy-app.txt` |
| `ctg deploy` (grafo completo) com `deployArgs` `${source.address}`, `postDeploy` com `expect`, `postDeployRead` | hooks só rodam no deploy completo | Etapa 1 | `ops/logs/02-deploy-presenca-v1.txt` (3 invokes + 3 leituras) |
| `ctg read --expect` | leitura simulada com asserção | Etapas 1 e 2 | `02-verify-*`, `04-upgrade-v2.txt`, `06-rollback-drill.txt` |
| `ctg invoke` | escrita assinada | Etapa 2 | `migrate` (2x), `check_in` do visitante, `upgrade` para o hash v1 no drill |
| `ctg smoke` com `smoke.reads` (`equals`, `matches`, `jsonEquals`) | leituras com expect DSL | Etapas 1 e 2, CI | 3 leituras na v1, 6 na v2 |
| `ctg ci run --strict` | `doctor --strict` → `smoke` | CI | runs verdes [Etapa 1](https://github.com/BhrunoLoth/presenca/actions/runs/48410594928) e [Etapa 2](https://github.com/BhrunoLoth/presenca/actions/runs/48413165799) |
| `ctg identity export` | exporta config do Stellar CLI (respeita `STELLAR_CONFIG_HOME`) | Etapa 1 | export só com `identity/ci.toml` (README, seção CI) |
| `ctg identity import` | restaura no CI a partir do secret | CI | passo "Restaurar identidade ci" |
| `ctg status` / `status --strict` | tabela de deploys e frescor de bindings | Etapas 1 e 2, CI | `02-verify-*`, `04-upgrade-v2.txt` |
| `ctg inspect` | artifact vs rede vs WASM local | Etapas 1 e 2, CI | `04-upgrade-v2.txt` (history 1), `06-rollback-drill.txt` (history 2) |
| `ctg generate` / `frontend.bindingsOutput` | bindings TS a partir do contractId | Etapa 1 | `bindings/`, `02-generate-bindings-v1.txt` |
| `ctg upgrade --expected-hash --generate` | upgrade in-place, mesmo ID, history `in-place` | Etapa 2 | `04-upgrade-v2.txt`, `caatinga.artifacts.json` |
| `ctg upgrade --no-build --expected-hash` | roll-forward com WASM já verificado | Etapa 2 | `06-rollback-drill.txt` (passo E) |
| `ctg invoke presenca.upgrade` (roll-forward) | reativa o hash do artifact sem nova entrada em `history[]` | Etapa 4 | `11-drift-detection-drill.txt` (passo D) |
| `ctg upgrade --no-build --expected-hash --generate` (v2 → v3) | segundo upgrade in-place da demo, bindings regenerados | Etapa 5 | `12-upgrade-v3.txt`, history com 3 entradas |
| `ctg invoke presenca.reconcile` / `presenca.finalize` | fase "contract" da migração | Etapa 5, ensaio do CI | `12-upgrade-v3.txt` (reconcile na demo), passo 6 do `upgrade-rehearsal.yml` (reconcile + finalize) |
| `ctg deploy presenca --upgrade` + `ctg rollback --to` | redeploy (estado perdido) e rollback lógico do artifact (estado de volta), num contrato descartável | ensaio do CI | passo 8 do `upgrade-rehearsal.yml`; achado FRICTION #24 |
| `ctg migrate artifacts` | migra só o schema do arquivo de artifacts | Etapa 2 | `07-migrate-artifacts.txt` ("already at current schema version") |
| `@caatinga/client` (`createCaatingaClient`, `read`, `simulate`) | leitura sem carteira, contractId pelo artifact | Etapa 2, CI | `scripts/verify-client.ts`, `05-verify-client-v2.txt` |
| `@caatinga/client/react` (`WalletProvider`, `useWallet`), adapter Stellar Wallets Kit, `walletStubViteAliases`, `invoke()` | front de apoio a partir do template `react-vite-counter` | Etapa 4 (`web/`, não avaliado) | leitura ao vivo conferida no navegador; `invoke` de `check_in` exercitado por `scripts/e2e-checkin.ts` com adapter de conta descartável (`10-e2e-checkin-wallet-adapter.txt`); o clique com Freighter/xBull fica como passo manual no README |
| `ctg generate` (regeneração com SDK fixado) | bindings coerentes com o SDK do projeto | Etapa 4 | `ops/logs/09-regenerate-bindings-sdk16.txt` |
| `@caatinga/core` (`defineConfig`, tipos `CaatingaArtifacts`) | config tipada | todas | `caatinga.config.ts`, `scripts/verify-client.ts` |
| `@caatinga/core` (`loadConfig`, `readArtifacts`, `resolveNetwork`) | API Node do core: mesma config, rede e artifacts que o CLI usa | Etapa 4, CI | `scripts/drift-check.ts` (deriva on-chain x artifact, FRICTION #15), `ops/logs/11-drift-detection-drill.txt` |
| `ctg status --json` | saída legível por máquina | CI | gravada em `status.json` no artifact de evidências de cada run |
| Ciclo completo automatizado: `deploy --force --no-generate --no-stale-check` (fixture v1, hooks), `build`, `upgrade --no-build --expected-hash`, `invoke migrate`, `read --expect` (`jsonEquals`), `invoke upgrade` (rollback/roll-forward), `inspect` | todo o ciclo de vida, sem secret, num contrato descartável | CI (`upgrade-rehearsal.yml`) | [run verde](https://github.com/BhrunoLoth/presenca/actions/runs/48425831549), log no artifact `upgrade-rehearsal-<run>` |
| `--no-resolve-aliases` | passar string literal que parece alias | Etapa 2 | rollback no drill (FRICTION #14) |

### Não usados, de propósito

| Comando | Motivo |
|---|---|
| `ctg regression` | Roda `deploy --if-changed`: com WASM novo cria contrato **novo e vazio** e move o artifact para ele. Incompatível com upgrade in-place preservando dados. |
| `ctg deploy --if-changed` / `--force` / `--upgrade` e `ctg rollback` **no contrato principal** | Redeploy perde o estado; o caminho para trocar código mantendo dados é `ctg upgrade` (doc `tutorials/contract-upgrade.md`), e o rollback in-place é por `invoke` (RUNBOOK C). `--force`, `--upgrade` e `rollback --to` são usados no ensaio do CI, num contrato descartável, onde se aplicam. |
| `ctg wire` | Reexecuta os hooks `postDeploy`, que fazem 3 `check_in` (escritas não idempotentes). Rodar de novo somaria check-ins e quebraria o smoke. Citado no runbook só como o que **não** fazer. |
| `ctg deploy --dry-run` | Mesma estimativa do `ctg estimate deploy`, que já usamos (e que falha pelo mesmo motivo, FRICTION #9). |
| `ctg sync-env` | O front usa o default de testnet do template e lê o artifact direto; não precisa de `.env`. |
| `ctg zk ...`, `ctg estimate verify`, `@caatinga/zk` | Fora do escopo (provas ZK). |
| `ctg dev` | Reservado, indisponível na pré-v1. |
| `@caatinga/client` `buildXdr`, `debugXdr` | Sem caso de uso: as escritas de operação são feitas pelo CLI; no front, `invoke` cobre o check-in. |

### Pedido "usar `ctg ci` para o workflow"

O `ctg ci` só oferece o subcomando `run` (`npx ctg ci --help`); não existe gerador de workflow. O workflow `.github/workflows/ci.yml` foi escrito à mão e usa `ctg ci run --strict` como passo central, além de `identity import`, `status --strict` e `inspect`.

## Testes

| Data/hora (BRT) | Comando | Resultado |
|---|---|---|
| 09/12 17:28 | `npm test` (cargo test do scaffold) | 2 passed, 0 failed (primeira compilação ~1m37s) |
| 09/12 18:05 | `cargo test` (presenca v1) | 5 passed, 0 failed (compilação a frio ~2m46s no Windows) |
| 09/12 18:38 | `cargo test` (presenca v2) | 8 passed, 0 failed |
| 09/12 22:38 | `npm run test:scripts` (lógica do drift-check, sem rede) | 6 passed, 0 failed |
| 09/12 23:59 | `cargo test` (presenca v3) | 13 passed, 0 failed (um roda o WASM v1 real, outro o v2 real) |
