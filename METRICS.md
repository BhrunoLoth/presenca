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
| Primeiro `ctg deploy` bem-sucedido | _pendente_ | será preenchido com o log em `ops/logs/` |

**Tempo até o primeiro `ctg deploy`:** _pendente_ (cronômetro iniciado em 17:26:46 BRT; o deploy depende da Stellar CLI instalada e de uma identidade financiada na testnet).

## Template inicial

`ctg init presenca --minimal` (scaffold mínimo: contrato `app` com `hello()` e `version()`, sem frontend). Escolhido porque a trilha não avalia frontend e o template padrão `react-vite-counter` não tem `upgrade()`.

## Versões

| Ferramenta | Versão | Como foi obtida |
|---|---|---|
| `@caatinga/cli` | 3.14.1 | `npx ctg version` (dist-tags `latest` e `next` = 3.14.1 no npm em 09/12) |
| `@caatinga/core` | 3.14.1 | `package-lock.json` |
| Node.js | 22.23.5 | `ctg doctor` |
| npm | 10.9.9 | `npm --version` |
| rustc / cargo | 1.97.0 | `ctg doctor`, `cargo --version` |
| Target WASM | `wasm32v1-none` | `ctg doctor` |
| soroban-sdk | 27.0.6 | `contracts/app/Cargo.toml` (gerado pelo scaffold) |
| `@stellar/stellar-sdk` | 17.5.0 | `ctg doctor` (aviso: testado até 16.0.1) |
| Stellar CLI | _pendente_ | ausente no ambiente do doctor inicial |

## Comandos do Caatinga

Meta da equipe: usar o máximo possível do kit em cada etapa, com evidência.

| Comando | Status | Etapa | Observação |
|---|---|---|---|
| `ctg init --minimal` | usado | 0 | scaffold do repo |
| `ctg version` | usado | 0 | versão registrada acima |
| `ctg doctor --network --all-networks` | usado | 0 | `ops/doctor-inicial.txt` |
| `ctg build` | tentado | 0 | bloqueado por falta de Stellar CLI (erro `CAATINGA_STELLAR_CLI_NOT_FOUND`) |
| `ctg doctor --source --strict` | planejado | 1 e 4 | doctor com identidade e doctor final |
| `ctg estimate deploy` | planejado | 1 | estimativa de taxa antes do deploy |
| `ctg deploy` (com `deployArgs`, `postDeploy`, `postDeployRead`) | planejado | 1 | deploy v1 com seed |
| `ctg smoke` | planejado | 1 e 2 | verificação com expect DSL |
| `ctg status` / `ctg inspect` | planejado | 1 e 2 | evidência de mesmo `contractId` |
| `ctg identity export/import` | planejado | 1 | identidade de CI sem poder de admin |
| `ctg ci run --strict` | planejado | 1 | GitHub Actions |
| `ctg upgrade --expected-hash --generate` | planejado | 2 | v1 → v2 in-place |
| `ctg invoke` | planejado | 2 e 3 | `migrate()` e rollback de código |
| `ctg read --expect` | planejado | 2 | leituras pontuais com asserção |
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
