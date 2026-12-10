# Submissão: texto pronto e roteiro do vídeo

Material de apoio para a equipe. **A submissão na GrantFox é feita manualmente pelo lead**: este arquivo só traz o texto para colar e o roteiro do vídeo.

## Texto para colar na GrantFox

**Título:** Presença: upgrade in-place com migração de dados e rollback ensaiado, operado com Caatinga

**Repositório:** https://github.com/BhrunoLoth/presenca
**Vídeo:** _(colar o link depois de gravar)_

**Resumo**

Presença é um contrato Soroban de check-in na Stellar Testnet, feito do zero com `ctg init --minimal`, para provar operação de nível produção com o Caatinga. O contrato recebeu dois upgrades reais e in-place, v1 → v2 → v3, no mesmo contractId (`CDVXCSQIHXKE4LPGJLZJBAJVPRWUK2JQARIXTK4NSP7IRMG2Y5LKZKVX`). O schema mudou de verdade (contador → participante com pontos), a migração segue o padrão expand/contract completo, e os dados da v1 foram preservados e verificados automaticamente.

**O que foi entregue**

- **Deploy automatizado:** `ctg deploy` com `deployArgs` (`${source.address}` vira admin), 3 check-ins de seed em `postDeploy` com `expect` e conferência em `postDeployRead`.
- **Upgrade real:** `ctg upgrade --expected-hash --generate`, que mantém o contractId e grava em `history[]` com `in-place`. Antes do `migrate()` as escritas ficam bloqueadas (`NotMigrated`). O `migrate()` é só do admin, é idempotente e migra cada usuário de forma preguiçosa.
- **Fase "contract" (v3):** `reconcile(attendee)` corrige check-ins feitos pelo código v1 durante um rollback (o risco que o runbook declarava), e `finalize()` aposenta as chaves v1 como ponto sem volta explícito. Na demo o `finalize()` não roda, para o rollback seguir possível; ele roda a cada ensaio do CI.
- **Verificação pós-upgrade:** `ctg smoke` com 6 leituras (`jsonEquals` prova `checkins = 3`, `points = 30` vindos da v1) e uma checagem pela camada de aplicação com `@caatinga/client`, sem chave.
- **CI no GitHub Actions:** testes (incluindo um que roda o WASM v1 real), `ctg build`, `ctg doctor --strict` e, na testnet, `ctg identity import` com uma identidade de CI sem poder de admin, `ctg ci run --strict`, `drift-check`, `status --strict` e `inspect`. Cada run anexa as saídas como evidência baixável (`testnet-evidence-<sha>`). Um segundo workflow, `Upgrade rehearsal`, repete o ciclo inteiro num contrato descartável, sem nenhum secret, a cada mudança no contrato e todo dia: deploy v1 → upgrade v2 → migrate → rollback com escrita na v1 (detectado) → roll-forward → upgrade v3 → reconcile → finalize → redeploy + `ctg rollback --to`.
- **Recuperação:** `RUNBOOK.md` com 7 cenários. O rollback de código v2 → v1 → v2 foi ensaiado duas vezes na testnet sem perda de dados (a v2 grava também as chaves da v1 durante a transição).
- **Detecção de deriva (diferencial):** `ctg inspect` e `ctg status --strict` dizem "ok" mesmo com a v1 ativa depois de um rollback, porque não leem o código on-chain. O `scripts/drift-check.ts` lê o hash do WASM ativo na instância do contrato e compara com o artifact usando a API Node do `@caatinga/core`. Roda no CI e foi provado num drill real (`ops/logs/11-drift-detection-drill.txt`).
- **Evidências:** `ops/doctor-inicial.txt`, `ops/doctor-final.txt` e `ops/logs/` (deploy, upgrade, drill, clone limpo).
- **Métricas e atritos:** `METRICS.md` com o tempo até o primeiro deploy (20 min 52 s) e a auditoria comando a comando do Caatinga (usados e ignorados, com motivo). `FRICTION-LOG.md` tem 25 entradas com horário, impacto e sugestão. As principais: `inspect` não detecta divergência on-chain após rollback, `estimate deploy` simula sem enviar o WASM, e o hash é tratado como alias no `invoke`.

**Limitações declaradas**

- O projeto não usa o starter da organização: é um contrato autoral, aprovado pela mantenedora Dione Bastos no Telegram oficial do evento ("GrantFox <> Caatinga (NearX)") em 09/12/2026 às 17:08 BRT, em resposta à pergunta da equipe: "não tem problema usar um contrato autoral para essa trilha".
- O rollback do contrato principal é de código, in-place, via `ctg invoke presenca.upgrade`, porque `ctg rollback` só cobre redeploy. O `ctg rollback --to` é usado onde ele se aplica (redeploy num contrato descartável, no CI), e lá encontramos o FRICTION #24.
- O frontend em `web/` é apenas apoio e não faz parte da avaliação.

**Equipe:** Valhalla/FoxCorp (Bruno, lead; Brandon).

## Roteiro do vídeo (≤ 3 min)

Gravar a tela com terminal e navegador lado a lado. Os comandos abaixo são reais; rode-os na hora ou mostre os logs de `ops/logs/` se a testnet estiver lenta.

| Tempo | Tela | Fala (resumo) |
|---|---|---|
| 0:00–0:20 | README no GitHub | "Presença: contrato de check-in para provar operação de produção com Caatinga. Mostraremos o deploy, um upgrade real com migração, a verificação e o rollback." |
| 0:20–0:50 | `caatinga.config.ts` e `ops/logs/02-deploy-presenca-v1.txt` | "O deploy completo define o admin no construtor e roda 3 check-ins de seed com `expect`. Tudo verificado pelo próprio kit." |
| 0:50–1:40 | Terminal: `npx ctg inspect presenca --network testnet`, depois trecho de `ops/logs/04-upgrade-v2.txt` | "Upgrade in-place com `--expected-hash`: o mesmo contractId e o histórico `in-place`. Antes do `migrate`, as escritas ficam bloqueadas. Depois do `migrate`, os dados da v1 aparecem no schema novo: 3 check-ins, 30 pontos." |
| 1:40–2:05 | Terminal: `npx ctg smoke --network testnet --source admin` e `npx tsx scripts/verify-client.ts` | "Smoke com 6 asserções e a mesma checagem pela aplicação, via `@caatinga/client`." |
| 2:05–2:35 | `RUNBOOK.md` (cenários C e F) e `ops/logs/11-drift-detection-drill.txt` | "Rollback ensaiado: voltamos o código para a v1 pelo hash do histórico, sem perder dados. O `inspect` e o `status` continuam dizendo ok; o nosso `drift-check` lê o código ativo on-chain e acusa. Depois voltamos para a v2 sem sujar o histórico do artifact." |
| 2:35–2:55 | GitHub Actions (run verde) | "O CI roda testes, `doctor --strict`, `ci run --strict` e `inspect` com uma identidade sem poder de admin." |
| 2:55–3:00 | `METRICS.md` e `FRICTION-LOG.md` | "Métricas, auditoria de comandos e 25 atritos documentados." |
