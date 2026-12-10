# Presença

Contrato Soroban de check-in na **Stellar Testnet**, construído para demonstrar operação de nível produção com o [Caatinga](https://github.com/Dione-b/caatinga): deploy automatizado, **upgrade in-place com migração de dados** (mesmo `contractId`, dados da v1 preservados), verificação pós-upgrade por smoke tests, CI e runbook de recuperação.

Projeto da equipe **Valhalla/FoxCorp** para a trilha presencial **Production-Grade Soroban** do Caatinga Bounties (dez/2026).

> **Status:** o contrato [`CDVXCSQI…KZKVX`](https://stellar.expert/explorer/testnet/contract/CDVXCSQIHXKE4LPGJLZJBAJVPRWUK2JQARIXTK4NSP7IRMG2Y5LKZKVX) já recebeu **dois upgrades in-place** (v1 → v2 com `migrate()`, v2 → v3 com `reconcile()`/`finalize()`), sempre com o mesmo contractId e os dados da v1 preservados (`checkins = 3`, `points = 30`). O rollback de código foi ensaiado duas vezes sem perda. Tags `v1.0.0`, `v2.0.0` e `v3.0.0`.

## O que a demo vai provar

| Etapa | O que acontece | Comandos Caatinga |
|---|---|---|
| v1 | Deploy do contrato `presenca` com admin no construtor e seed de 3 check-ins | `build`, `estimate deploy`, `deploy` (`deployArgs`, `postDeploy`, `postDeployRead`), `smoke`, `status` |
| v1 → v2 | Upload do novo WASM e troca de código **no mesmo contrato** | `upgrade --expected-hash`, `invoke presenca.migrate`, `inspect` |
| v2 → v3 | Fase "contract" da migração: `reconcile()` corrige escritas feitas pela v1 durante um rollback; `finalize()` aposenta as chaves v1 (ponto sem volta, só no ensaio do CI) | `upgrade --expected-hash --generate`, `invoke presenca.reconcile`, `invoke presenca.finalize` |
| Verificação | Dados da v1 continuam lá no novo schema (`total >= 4`, `points = 30`, `version = 3`) | `smoke` (expect DSL), `ci run --strict` |
| Recuperação | Volta de código para a v1 e retorno, ensaiado na demo e a cada run do CI; redeploy + `ctg rollback --to` ensaiado num contrato descartável | `invoke presenca.upgrade`, `upgrade --no-build --expected-hash`, `deploy --upgrade`, `rollback --to` |
| Deriva | Detecta quando o código **ativo on-chain** não é o do artifact (rollback esquecido, upgrade fora do repo), coisa que `ctg inspect` não compara | `scripts/drift-check.ts` com `loadConfig`/`readArtifacts`/`resolveNetwork` do `@caatinga/core` |
| CI | Build, testes, doctor estrito, smoke, deriva e evidências baixáveis da testnet a cada push | `ci run --strict`, `doctor --strict`, `status --json`, `identity import` |

## Pré-requisitos

| Ferramenta | Versão usada | Observação |
|---|---|---|
| Node.js | 22+ | |
| Rust | 1.91.1+ com target `wasm32v1-none` | `rustup target add wasm32v1-none` |
| Stellar CLI | 28.x (CI) / 30.0.1 (máquina local) | necessário para `ctg build/deploy/upgrade` |
| Caatinga CLI | 3.14.1 | instalado via `npm install` (devDependency) |

No Windows funciona nativo (testado: winget para Node e Stellar CLI, Rust com host `x86_64-pc-windows-gnu`, sem Visual Studio). Os scripts npm usam sintaxe POSIX, então no PowerShell chame `npx ctg ...` direto.

## Rodando do zero

```bash
git clone https://github.com/BhrunoLoth/presenca
cd presenca
npm install
npm test                         # testes Rust do contrato
npx ctg doctor --network testnet # diagnóstico do ambiente
```

Deploy na testnet (cria um contrato novo, com você como admin):

```bash
stellar keys generate admin --fund --network testnet   # chave fica fora do repo (~/.config/stellar)
npx ctg build presenca
npx ctg deploy --network testnet --source admin        # deploy completo: construtor + 3 check-ins (postDeploy) + conferência (postDeployRead)
npx ctg smoke --network testnet --source admin         # version = 1, total = 3, admin válido
npx ctg read presenca.checkins --network testnet --source admin --expect 3 -- --attendee admin
npx ctg status --network testnet
npx ctg inspect presenca --network testnet
```

Rode `ctg deploy` **sem** nome de contrato: só o deploy completo executa os hooks de seed.

**Num clone deste repositório** o `caatinga.artifacts.json` já aponta para o contrato da demo, então `ctg deploy` pula o contrato. Para criar um contrato seu, use `npx ctg deploy --force --network testnet --source admin` e **não** faça commit do artifact resultante. O `smoke.reads` do repo está fixado no contrato compartilhado da demo (total 4 e a conta do admin original), então rode o smoke contra ele, não contra o seu. Testado do zero num clone limpo em 09/12: `ops/logs/08-clean-clone-readme.txt` (install, 8 testes, doctor, smoke, client, build e deploy descartável com hooks, ~5 min no Windows).

Upgrade in-place v1 → v2 (mesmo `contractId`, dados preservados):

```bash
npx ctg build presenca
npx ctg upgrade presenca --network testnet --source admin --expected-hash <sha256 do WASM v2> --generate
npx ctg read presenca.attendee --network testnet --source admin -- --attendee admin   # falha com Error(Contract, #2) = NotMigrated
npx ctg invoke presenca.migrate --network testnet --source admin                     # admin, idempotente
npx ctg smoke --network testnet --source admin                                        # 6 leituras da v2
npx tsx scripts/verify-client.ts                                                      # mesma checagem via @caatinga/client
npm run drift                                                                         # hash do WASM ativo on-chain = artifact
npx ctg inspect presenca --network testnet                                            # mesmo ID, history in-place
```

Upgrade in-place v2 → v3 (feito em 10/12, `ops/logs/12-upgrade-v3.txt`):

```bash
npx ctg build presenca
npx ctg upgrade presenca --network testnet --source admin --expected-hash <sha256 do WASM v3> --generate
npx ctg invoke presenca.migrate --network testnet --source admin                     # no-op, retorna 2
npx ctg invoke presenca.reconcile --network testnet --source admin -- --attendee admin  # {"attendee_added":0,"total_added":0}
npm run drift
# finalize() (schema 3) NÃO foi rodado na demo: é o ponto sem volta (RUNBOOK cenário G); roda no ensaio do CI.
```

Procedimentos de recuperação (upgrade falho, migrate esquecido, rollback de código ensaiado, artifact corrompido, rotação da identidade de CI, deriva on-chain) estão em [`RUNBOOK.md`](RUNBOOK.md).

### Deriva on-chain x artifact (`npm run drift`)

`ctg inspect` e `ctg status` conferem o artifact contra o WASM **local**, não contra o código que está ativo no contrato. Depois de um rollback por `invoke` eles seguem dizendo que está tudo certo (FRICTION-LOG #15). O `scripts/drift-check.ts` lê a ledger entry da instância do contrato pelo Soroban RPC e compara o hash ativo com `caatinga.artifacts.json`. Se o hash bate com uma entrada antiga de `history[]`, ele diz que houve rollback; se não bate com nada, diz que houve upgrade fora do repo. Sai com 1 nos dois casos, então o CI fica vermelho enquanto a produção não estiver na versão do repo. Ensaio real na testnet: [`ops/logs/11-drift-detection-drill.txt`](ops/logs/11-drift-detection-drill.txt).

## Front de apoio (`web/`, fora da avaliação)

> O regulamento da trilha diz que frontend é opcional e **não é avaliado**. O `web/` é só uma vitrine da demo: fica isolado, tem dependências próprias e não entra no CI.

![Front do Presença lendo a testnet](docs/img/front-presenca.jpg)

React/Vite, criado a partir do template oficial `react-vite-counter` do Caatinga (carteira, modal e stubs de wallet reaproveitados). Usa `@caatinga/client` (`WalletProvider`, `read`, `invoke`) com os bindings de `bindings/presenca` e o `contractId` de `caatinga.artifacts.json` da raiz, sem cópias nem edição manual. Mostra a versão do contrato, o total de check-ins, os pontos, um botão de check-in (assinado pela carteira do usuário, na testnet) e o painel "Estado preservado após o upgrade" (mesmo contractId, dados da v1 no schema v2, migração preguiçosa).

```bash
cd web
npm install
npm run dev        # http://localhost:5173 (leitura funciona sem carteira)
```

Sem carteira, os números da tela são dados reais da testnet, lidos ao vivo por simulação no Soroban RPC (`read` do `@caatinga/client` com a conta nula; nada é assinado nem enviado).

**Check-in pela carteira (passo manual, com a sua carteira):**

1. Instale Freighter ou xBull, selecione a rede **Testnet** e use uma conta com XLM de testnet (o friendbot financia: `https://friendbot.stellar.org/?addr=G...`).
2. Com `npm run dev` rodando, clique em **Connect** (canto superior direito) e escolha a carteira.
3. Clique em **Fazer check-in** e aprove a assinatura na carteira. O painel mostra o hash da transação e os números se atualizam (+1 check-in, +10 pontos).

O mesmo caminho (`invoke` do `@caatinga/client` com um `CaatingaWalletAdapter`) é testado sem carteira de navegador por `npm run e2e:checkin` (`scripts/e2e-checkin.ts`): o adapter assina com uma conta descartável criada em memória e financiada pelo friendbot, a chave nunca vai para disco. Saída em `ops/logs/10-e2e-checkin-wallet-adapter.txt`. Cada execução soma 1 check-in on-chain, por isso o smoke e o `verify-client` checam `total >= 4`.

## CI

`.github/workflows/ci.yml` roda em todo PR e push: varredura de segredos, `cargo test`, testes dos scripts de operação, `ctg build` e `ctg doctor --strict`. Em push na `main` (ou disparo manual) também roda contra a testnet `ctg ci run --strict` (doctor + smoke), o `drift-check`, a verificação via `@caatinga/client`, `ctg status --strict` e `ctg inspect`. As saídas desses passos, o `status --json` e o `caatinga.artifacts.json` ficam anexados a cada run como o artifact `testnet-evidence-<sha>` (Actions > run > Artifacts, 30 dias).

`.github/workflows/upgrade-rehearsal.yml` ensaia o **ciclo de vida inteiro** num contrato descartável, a cada mudança no contrato, todo dia e sob demanda: deploy da v1 real (`fixtures/`) com os hooks, `ctg upgrade --expected-hash` para a v2 real no mesmo contractId, `NotMigrated` antes do `migrate`, `migrate` duas vezes, dados da v1 conferidos com `jsonEquals`, rollback para a v1 **com um check-in feito pelo código v1** (o `drift-check` precisa acusar), roll-forward, upgrade para a v3 deste commit, `reconcile` corrigindo aquele check-in, `finalize` (schema 3) e, por fim, redeploy + `ctg rollback --to` provando que o redeploy perde o estado e o rollback lógico o recupera. A identidade é criada pelo friendbot no runner: **nenhum secret**, e o contrato da demo não é tocado. [Run verde](https://github.com/BhrunoLoth/presenca/actions/runs/48436659859).

A testnet usa a identidade `ci`, **separada do admin e sem poder de upgrade**. Ela entra no GitHub como o secret `CAATINGA_CI_STELLAR_CONFIG_B64`, gerado assim (num diretório que só contém a identidade `ci`, para a chave admin nunca sair da máquina):

```bash
export STELLAR_CONFIG_HOME=~/presenca-ci-secret/stellar-config   # fora do repo
stellar keys generate ci --network testnet --fund
npx ctg identity export > ~/presenca-ci-secret/CAATINGA_CI_STELLAR_CONFIG_B64.txt
# conteúdo do arquivo -> GitHub > Settings > Secrets and variables > Actions > CAATINGA_CI_STELLAR_CONFIG_B64
```

## Estrutura

```
contracts/presenca/     contrato Soroban (v3) e 13 testes (dois rodam os WASM v1 e v2 reais da testnet)
fixtures/               WASM v1 e v2 exatamente como foram para a testnet
scripts/verify-client.ts verificação pela aplicação com @caatinga/client
scripts/drift-check.ts  deriva entre o WASM ativo on-chain e o artifact (testes em scripts/lib/)
RUNBOOK.md              operação e recuperação
web/                    front de apoio (não avaliado), isolado do CI
docs/submissao.md       texto de submissão
docs/video/             vídeo pitch (MP4), roteiro de narração e fonte das cenas
ONDE-PARAMOS.md         estado atual e próximos passos
bindings/               bindings TS gerados pelo ctg generate (nunca editados à mão)
.github/workflows/      CI
caatinga.config.ts      contratos, redes, hooks e smoke reads do Caatinga
caatinga.artifacts.json contractIds e wasmHash por rede (gerado pelo ctg, nunca editado à mão)
ops/                    evidências: saídas do ctg doctor e logs de deploy/upgrade
scripts/check-secrets.sh varredura de segredos Stellar nos arquivos versionados
FRICTION-LOG.md         atritos encontrados com o Caatinga, com horário e sugestão
METRICS.md              métricas de uso exigidas pela trilha
```

## Segurança

- Nenhuma chave, seed ou export de identidade é versionado. O `.gitignore` bloqueia `.stellar/`, `*.b64`, `.env*` e arquivos de seed; `npm run check:secrets` falha se algo parecido com uma chave secreta Stellar aparecer em arquivo versionado.
- A identidade usada no CI (`ci`) é separada da identidade de admin e não pode fazer upgrade; o export dela contém só `identity/ci.toml`.

## Evidências

- `ops/doctor-inicial.txt`: primeira execução do `ctg doctor`, logo após o `init`.
- `ops/doctor-final.txt`: doctor estrito final (Status: ready).
- `ops/doctor-com-identidade.txt` e `ops/logs/02-doctor-strict-v1.txt`: doctor com identidade e estrito.
- `ops/logs/01-*`: primeiro deploy (stub `app`). `ops/logs/02-*`: build, estimate, deploy v1 com hooks, generate, smoke, read, status e inspect.
- `ops/logs/03-*` e `04-*`: estado antes do upgrade e upgrade v2 com migrate. `05-*`: check pela aplicação (`@caatinga/client`). `06-*`: drill de rollback. `07-*`: `migrate artifacts` e doctor estrito final da Etapa 2. `08-*`: clone limpo. `09-*`: bindings regenerados. `10-*`: check-in e2e. `11-*`: drill de detecção de deriva (rollback que `inspect`/`status` não veem). `12-*`: upgrade v2 → v3 da demo.
- Evidências por run do CI: artifact `testnet-evidence-<sha>` em cada execução do workflow na `main`.
- Auditoria comando a comando (usados e ignorados, com motivo): [`METRICS.md`](METRICS.md).

## Licença

[Apache-2.0](LICENSE).
