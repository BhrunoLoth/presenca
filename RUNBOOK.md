# Runbook de operação e recuperação: `presenca` (Stellar Testnet)

Procedimentos curtos para quem opera o contrato. Cada cenário diz como **detectar**, o que **fazer** e como **conferir**. Os cenários C e F foram ensaiados de verdade na testnet em 09/12/2026 (logs: [`ops/logs/06-rollback-drill.txt`](ops/logs/06-rollback-drill.txt) e [`ops/logs/11-drift-detection-drill.txt`](ops/logs/11-drift-detection-drill.txt)).

## Referência rápida

| Item | Valor |
|---|---|
| Rede | `testnet` (`caatinga.config.ts`) |
| Contrato | `presenca` = `CDVXCSQIHXKE4LPGJLZJBAJVPRWUK2JQARIXTK4NSP7IRMG2Y5LKZKVX` |
| WASM v1 | `c32f1077470f174d7965ee8cf3f012d2b345f53bf4fe16f1b0ac917ada050135` (tag `v1.0.0`, `fixtures/presenca_v1.wasm`) |
| WASM v2 | `81233862cf90017e408bc86479560fd225da241b789d9882348cf13fab43195c` (tag `v2.0.0`, `fixtures/presenca_v2.wasm`) |
| WASM v3 (ativo desde 10/12 00:03 BRT) | `4cd52ac023249d625095599b11b83e1201e2a06ea05ca83c9a40dbe9b9e317c9` (tag `v3.0.0`, log `ops/logs/12-upgrade-v3.txt`). `schema_version = 2`: o `finalize()` **não** foi rodado na demo (cenário G) |
| Admin (pode `upgrade` e `migrate`) | identidade local `admin`, conta pública `GANO73BH…BV4G`. Chave só na máquina do operador |
| CI (só leitura) | identidade `ci`, secret `CAATINGA_CI_STELLAR_CONFIG_B64`. **Não** é admin |
| Hashes anteriores | `history[]` de `caatinga.artifacts.json` (`networks.testnet.contracts.presenca`) |

Antes de qualquer procedimento: `git pull`, `npm ci`, `npx ctg doctor --network testnet --source admin --strict`.

Verificação padrão (use no fim de todo cenário):

```bash
npx ctg smoke --network testnet --source admin        # 6 leituras com expect
npx tsx scripts/verify-client.ts                       # mesma checagem pela camada de aplicação
npm run drift                                          # hash do WASM ATIVO on-chain = artifact (cenário F)
npx ctg inspect presenca --network testnet
```

> **Não use** `ctg deploy --if-changed`, `ctg deploy --force/--upgrade` nem `ctg regression` neste contrato para "consertar" algo: eles criam um contrato **novo e vazio**, e o artifact passa a apontar para ele. Os dados reais continuam no contrato antigo.

---

## A. Upgrade falhou no meio

**Detectar:** `ctg upgrade` sai com erro.
- `CAATINGA_UPLOAD_FAILED`: o WASM não subiu. Nada mudou on-chain nem no artifact.
- Erro no invoke de `upgrade` (o WASM subiu, mas a troca não aconteceu): o contrato segue no código anterior.

**Fazer:**
1. `npx ctg read presenca.version --network testnet --source admin` para saber qual código está ativo.
2. Se o código não mudou, corrija a causa (rede, saldo do admin, `--source` errado) e repita com o mesmo hash esperado:
   `npx ctg upgrade presenca --network testnet --source admin --expected-hash <hash v2>`
3. `--expected-hash` impede subir um WASM diferente do revisado. Se ele falhar, o build local não é o da tag: faça `git checkout v2.0.0` e o build de novo. O hash depende do host: o `81233862…` da v2 vem do build no Windows (toolchain GNU); no Linux o mesmo código gera outro hash (FRICTION-LOG #23). Refaça o build no mesmo tipo de máquina do upgrade original, ou revise e use o hash do novo build.

**Conferir:** verificação padrão; `inspect` deve mostrar o hash novo e uma entrada nova em history.

## B. `migrate()` esquecido ou falhou

**Detectar:** depois do upgrade para a v2, `check_in` e `attendee` falham com `Error(Contract, #2)` (= `NotMigrated`). `ctg read presenca.schema_version` retorna `1`. Leituras de compatibilidade (`total`, `checkins`, `version`) continuam funcionando, então nada se perde enquanto isso.

**Fazer:**
```bash
npx ctg invoke presenca.migrate --network testnet --source admin   # retorna 2
```
`migrate` é idempotente: rodar de novo não muda nada, então é seguro repetir após timeout ou dúvida.

**Conferir:** `ctg read presenca.schema_version --expect 2` e a verificação padrão.

## C. Rollback de código para a v1 (ensaiado)

Use quando a versão ativa tem um bug grave e é preciso voltar o comportamento antigo **sem perder dados**. Com a v3 ativa, o alvo natural é a v2 (`81233862…`); os comandos abaixo mostram a v1, que é o caso mais distante e foi o ensaiado. Só é possível enquanto o `finalize()` não rodou (`schema_version = 2`).

**Por que funciona:** durante a janela de transição a v2 continua gravando as chaves da v1 (`Total`, `Checkins`). O código v1 lê exatamente esses dados. O WASM v1 já está na rede, então não é preciso subir nada.

**Fazer:**
1. Pegue o hash anterior em `history[]` do artifact (v1: `c32f1077…0135`).
2. Troque o código com o próprio `upgrade` do contrato:
   ```bash
   npx ctg invoke presenca.upgrade --network testnet --source admin --no-resolve-aliases \
     -- --new_wasm_hash c32f1077470f174d7965ee8cf3f012d2b345f53bf4fe16f1b0ac917ada050135
   ```
   Sem `--no-resolve-aliases`, o Caatinga trata o hash hexadecimal como alias de identidade e falha com `CAATINGA_ADDRESS_ALIAS_UNRESOLVED`.
3. Peça que as escritas sejam pausadas até o retorno. Um check-in feito na v1 atualiza só as chaves v1; ao voltar, `Stats.total` e `AttendeeV2` desse participante ficam defasados. Se alguém escreveu mesmo assim, a v3 corrige com `reconcile` (passo final do roll-forward abaixo).

**Conferir (rodando v1):**
```bash
npx ctg read presenca.version  --network testnet --source admin --expect 1
npx ctg read presenca.total    --network testnet --source admin --expect <total anterior>
npx ctg read presenca.checkins --network testnet --source admin --expect 3 -- --attendee admin
```
O `ctg smoke` vai **falhar** (ele espera a v2), e isso é o esperado: o smoke denuncia que produção não está na versão do repo.

**Atenção:** `ctg rollback` **não** serve aqui (só cobre histórico de redeploy). E `ctg inspect`/`ctg status` continuam mostrando o hash v2 do artifact durante o rollback, porque o kit não compara o hash on-chain. Quem acusa é o `npm run drift` (cenário F), que também quebra o CI enquanto o rollback durar: isso é proposital. Anote o rollback no PR ou no canal da equipe; não edite o artifact à mão.

**Voltar para a v2 (roll-forward), forma recomendada:** o artifact nunca deixou de dizer v2, então basta reativar o hash v2 com o mesmo `invoke`. Assim o `history[]` não ganha uma entrada falsa "v2 substituída por v2" (FRICTION-LOG #16). Ensaiado em 09/12 (`ops/logs/11-drift-detection-drill.txt`, ~1 min no total):
```bash
npx ctg invoke presenca.upgrade --network testnet --source admin --no-resolve-aliases   -- --new_wasm_hash 81233862cf90017e408bc86479560fd225da241b789d9882348cf13fab43195c
npx ctg invoke presenca.migrate --network testnet --source admin   # no-op: retorna 2
npm run drift                                                      # volta a dar OK
```
Com a v3 ativa, troque o hash pelo da v3 (`4cd52ac0…`) e, para cada participante que fez check-in durante o rollback:
```bash
npx ctg invoke presenca.reconcile --network testnet --source admin -- --attendee <G...>   # idempotente
```
O retorno `{"attendee_added":N,"total_added":M}` diz o que foi corrigido; rodar de novo retorna zeros. Ensaiado no CI (`upgrade-rehearsal.yml`, passos 5 e 6).

**Alternativa com `ctg upgrade`** (usada no primeiro ensaio; faz upload e grava uma entrada extra em `history[]`):
```bash
git checkout v2.0.0 && npx ctg build presenca     # ou use o build já verificado
npx ctg upgrade presenca --network testnet --source admin --no-build \
  --expected-hash 81233862cf90017e408bc86479560fd225da241b789d9882348cf13fab43195c
npx ctg invoke presenca.migrate --network testnet --source admin   # no-op: retorna 2
```
Não use `--if-changed` aqui: como o artifact já diz v2, ele pularia o upgrade e o contrato ficaria na v1.

**Conferir:** verificação padrão (smoke volta a passar).

Resultado do ensaio de 09/12: v2 com `total = 4` → v1 com `total = 4`, `checkins(admin) = 3`, `checkins(visitante) = 1` → v2 com os mesmos dados e `attendee(visitante).points = 10`. Duração total: ~2 min.

## D. `caatinga.artifacts.json` corrompido ou com lock preso

**Detectar:** comandos do `ctg` falham ao ler ou gravar o artifact, ou `git diff` mostra mudança que ninguém fez.

**Fazer:**
1. Pare e não rode `deploy`. Um artifact sem o `contractId` faz o `ctg deploy` criar um contrato novo.
2. Restaure a última versão boa: `git checkout -- caatinga.artifacts.json` (ou `git checkout v2.0.0 -- caatinga.artifacts.json`).
3. Se havia um processo `ctg` interrompido, confirme que nenhum está rodando antes de repetir o comando.

**Conferir:** `npx ctg status --network testnet --strict` e `npx ctg inspect presenca --network testnet` (o `contractId` tem que ser o da tabela acima).

## E. Rotação da identidade de CI

Use se o secret vazar ou a conta `ci` ficar sem saldo.

**Fazer** (num diretório que só contém a identidade de CI, para a chave admin nunca entrar no export):
```bash
export STELLAR_CONFIG_HOME=~/presenca-ci-secret/stellar-config
stellar keys generate ci --network testnet --fund --overwrite
npx ctg identity export > ~/presenca-ci-secret/CAATINGA_CI_STELLAR_CONFIG_B64.txt
```
Atualize o secret `CAATINGA_CI_STELLAR_CONFIG_B64` em GitHub > Settings > Secrets and variables > Actions e apague o arquivo local depois. A identidade de CI não tem nenhum poder no contrato, então o vazamento só expõe uma conta de testnet usada para simular leituras.

**Conferir:** rode o workflow `CI` manualmente (Actions > CI > Run workflow); o passo `ctg identity import` deve mostrar o endereço novo.

## F. Deriva entre o código on-chain e o artifact

**Detectar:** `npm run drift` (ou o passo "Deriva on-chain x artifact" do CI) sai com erro `DERIVA`. O script lê o hash do WASM ativo na instância do contrato pelo Soroban RPC e compara com `caatinga.artifacts.json`; `ctg inspect` e `ctg status` não fazem essa comparação (FRICTION-LOG #15).
- `rodando um código ANTERIOR do history[n]`: houve rollback in-place (cenário C) e ninguém voltou.
- `hash on-chain não está no artifact nem no history[]`: alguém fez upgrade fora deste repo, ou o artifact local está desatualizado (`git pull`).

**Fazer:**
1. Confirme a versão ativa: `npx ctg read presenca.version --network testnet --source admin`.
2. Se foi um rollback consciente, mantenha o CI vermelho até o roll-forward e siga o cenário C.
3. Se foi um rollback esquecido, faça o roll-forward do cenário C.
4. Se o hash é desconhecido, **não** faça upgrade por cima: descubra a origem do WASM (quem tem a chave admin) antes de qualquer ação.

**Conferir:** `npm run drift` dá OK e a verificação padrão passa.

## G. Fechar a migração com `finalize()` (ponto sem volta)

Use só quando a versão atual estiver estável e ninguém mais precisar voltar para a v1/v2.

**O que acontece:** `schema_version` vai para 3, o total é reconciliado uma última vez, a chave `Total` v1 é apagada, a escrita dupla para e a chave `Checkins` de cada participante some na próxima escrita dele. Depois disso, voltar o código para a v1/v2 mostraria dados velhos: o cenário C deixa de existir.

**Fazer:**
1. Rode `reconcile` para quem escreveu durante algum rollback (cenário C).
2. `npx ctg invoke presenca.finalize --network testnet --source admin` (retorna 3; idempotente).
3. Atualize o `smoke.reads` (`schema_version` = 3) no mesmo PR.

**Conferir:** `ctg read presenca.schema_version --expect 3`, um check-in de teste e a verificação padrão.

**Estado na demo:** não executado de propósito, para manter o rollback ensaiável. O `finalize()` roda a cada execução do ensaio no CI (`upgrade-rehearsal.yml`, passo 6), num contrato descartável.

---

## Riscos conhecidos

- **Escrita durante rollback (cenário C):** check-ins feitos com a v1 ativa não atualizam `Stats`/`AttendeeV2`. Resolvido na v3: `reconcile(attendee)` corrige participante e total (testado em Rust e ensaiado na testnet pelo CI). Limitação: é por participante, porque o Soroban não permite listar chaves; quem escreveu durante o rollback precisa ser conhecido (eventos ou o log do front).
- **TTL:** toda escrita estende o TTL das chaves para 60 dias. Participantes sem atividade por mais tempo que isso podem ter dados arquivados; restaurar exige `RestoreFootprint` (o `@caatinga/client` oferece `invoke(..., { restore: true })`).
- **Artifact vs on-chain:** depois de um rollback por `invoke`, o artifact fica divergente do código on-chain até o roll-forward. O kit não detecta isso hoje (FRICTION-LOG #15); `scripts/drift-check.ts` cobre a lacuna e roda no CI.
