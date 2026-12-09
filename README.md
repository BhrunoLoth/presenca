# Presença

Contrato Soroban de check-in na **Stellar Testnet**, construído para demonstrar operação de nível produção com o [Caatinga](https://github.com/Dione-b/caatinga): deploy automatizado, **upgrade in-place com migração de dados** (mesmo `contractId`, dados da v1 preservados), verificação pós-upgrade por smoke tests, CI e runbook de recuperação.

Projeto da equipe **Valhalla/FoxCorp** para a trilha presencial **Production-Grade Soroban** do Caatinga Bounties (dez/2026).

> **Status:** Etapa 0, repositório base. O contrato ainda é o stub do scaffold (`app`: `hello`, `version`). As seções marcadas com _(em breve)_ serão preenchidas conforme as etapas forem concluídas, sempre com logs reais em `ops/`.

## O que a demo vai provar

| Etapa | O que acontece | Comandos Caatinga |
|---|---|---|
| v1 | Deploy do contrato `presenca` com admin no construtor e seed de 3 check-ins | `build`, `estimate deploy`, `deploy` (`deployArgs`, `postDeploy`, `postDeployRead`), `smoke`, `status` |
| v1 → v2 | Upload do novo WASM e troca de código **no mesmo contrato** | `upgrade --expected-hash`, `invoke presenca.migrate`, `inspect` |
| Verificação | Dados da v1 continuam lá no novo schema (`total = 3`, `points = 30`, `version = 2`) | `smoke` (expect DSL), `ci run --strict` |
| Recuperação | Volta de código para a v1 e retorno para a v2, documentado e ensaiado | `invoke presenca.upgrade`, `rollback` (drill de redeploy), `wire` |
| CI | Build, testes, doctor estrito e smoke na testnet a cada push | `ci run`, `doctor --strict`, `identity export/import` |

## Pré-requisitos

| Ferramenta | Versão usada | Observação |
|---|---|---|
| Node.js | 22+ | |
| Rust | 1.91.1+ com target `wasm32v1-none` | `rustup target add wasm32v1-none` |
| Stellar CLI | 28.x | necessário para `ctg build/deploy/upgrade` |
| Caatinga CLI | 3.14.1 | instalado via `npm install` (devDependency) |

No Windows, use **WSL/Ubuntu**. Os scripts npm usam sintaxe de shell POSIX.

## Rodando do zero

```bash
git clone https://github.com/BhrunoLoth/presenca
cd presenca
npm install
npm test                         # testes Rust do contrato
npx ctg doctor --network testnet # diagnóstico do ambiente
```

Deploy na testnet _(em breve, Etapa 1)_:

```bash
stellar keys generate admin --fund --network testnet
npx ctg build
npx ctg deploy --network testnet --source admin
npx ctg smoke --network testnet --source admin
```

Upgrade v1 → v2 _(em breve, Etapa 2)_ e procedimentos de recuperação em `RUNBOOK.md` _(em breve, Etapa 3)_.

## Estrutura

```
contracts/app/          contrato Soroban (stub do scaffold; vira contracts/presenca)
caatinga.config.ts      contratos, redes, hooks e smoke reads do Caatinga
caatinga.artifacts.json contractIds e wasmHash por rede (gerado pelo ctg, nunca editado à mão)
ops/                    evidências: saídas do ctg doctor e logs de deploy/upgrade
scripts/check-secrets.sh varredura de segredos Stellar nos arquivos versionados
FRICTION-LOG.md         atritos encontrados com o Caatinga, com horário e sugestão
METRICS.md              métricas de uso exigidas pela trilha
```

## Segurança

- Nenhuma chave, seed ou export de identidade é versionado. O `.gitignore` bloqueia `.stellar/`, `*.b64`, `.env*` e arquivos de seed; `npm run check:secrets` falha se algo parecido com uma chave secreta Stellar aparecer em arquivo versionado.
- A identidade usada no CI será separada da identidade de admin e não poderá fazer upgrade.

## Evidências

- `ops/doctor-inicial.txt`: primeira execução do `ctg doctor`, logo após o `init`.
- `ops/doctor-final.txt` _(em breve)_.
- `ops/logs/` _(em breve)_: deploy v1, upgrade v2, drill de rollback.

## Licença

[Apache-2.0](LICENSE).
