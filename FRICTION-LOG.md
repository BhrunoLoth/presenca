# Friction log

Registro honesto dos atritos encontrados ao usar o Caatinga neste projeto. Horários em BRT (UTC-3). Cada entrada traz o comando, o que aconteceu, o tempo perdido e uma sugestão.

Legenda de severidade: **alta** (bloqueia), **média** (exige contorno), **baixa** (incômodo ou documentação).

| # | Data/hora | Comando | O que aconteceu | Tempo perdido | Severidade | Sugestão |
|---|---|---|---|---|---|---|
| 1 | 09/12 17:26 | `npx @caatinga/cli@3.14.1 init presenca --minimal` | Funcionou em ~5 s. Os scripts gerados no `package.json` usam `${CAATINGA_SOURCE:-alice}`, expansão de shell POSIX. Em `npm run` no Windows (cmd/PowerShell) isso não expande. | 0 min (só percebido na leitura) | baixa | Avisar no README do scaffold que os scripts exigem shell POSIX/WSL, ou usar um script Node para ler a variável. |
| 2 | 09/12 17:27 | `npx ctg doctor --network testnet --all-networks` | Reportou `@stellar/stellar-sdk 17.5.0 is newer than the last-tested 16.0.1` logo no projeto recém-criado, sem nenhuma dependência adicionada por nós. | 2 min investigando | baixa | Fixar a faixa testada do SDK nas dependências do CLI, ou explicar no aviso se é seguro seguir. |
| 3 | 09/12 17:27 | `npx ctg doctor ...` | Com Stellar CLI ausente, o resumo diz `Status: blocked` e sai com código 1, mas também lista deploy coverage de **mainnet** como `✗` com `--all-networks`, o que soa como problema num projeto que só vai para testnet. | 1 min | baixa | Separar visualmente "não configurado para deploy" de "faltando deploy", ou permitir declarar redes-alvo no config. |
| 4 | 09/12 17:29 | `npx ctg build app` | Falha com `CAATINGA_STELLAR_CLI_NOT_FOUND` e hint claro. Mensagem boa. Nenhum atrito real, registrado como ponto positivo. | 0 min | n/a | Talvez incluir no hint o comando de instalação por SO. |
| 5 | 09/12 17:44 | `npx ctg identity --help` | Esperávamos criar e financiar a identidade de testnet pelo Caatinga, mas `ctg identity` só tem `export` e `import` (para CI). A criação saiu do kit: `stellar keys generate admin --network testnet --fund`. | 2 min | baixa | Um `ctg identity create <alias> --fund` (wrapper fino da Stellar CLI) fecharia o onboarding sem sair do kit, ou o hint do doctor poderia citar o comando quando `--source` não existe. |
| 6 | 09/12 17:47 | `npx ctg estimate deploy app --network testnet --source admin` | Saiu com código 0, mas sem estimativa: `Fee estimate unavailable: Command failed: stellar tx simulate ...` e `simulation did not produce a parseable transaction fee`. Provável incompatibilidade com a Stellar CLI 30.0.1 (o kit testou até 28.0.0). O deploy logo depois funcionou. | 3 min | média | Mostrar o stderr real do `stellar tx simulate` e sair com código diferente de 0 quando a estimativa falha; documentar a faixa de versões da Stellar CLI suportada por comando. |
| 7 | 09/12 17:37 | instalação no Windows nativo | Sem WSL e sem admin na máquina. Funcionou com winget (Node 24, Stellar CLI 30.0.1) e Rust com host `x86_64-pc-windows-gnu` (evita Visual Studio Build Tools). `ctg build` e `ctg deploy` rodaram sem ajuste. O winget entrega Stellar CLI 30.0.1, mais nova que a testada (28.0.0), e o aviso `STELLAR_CLI_UNTESTED_VERSION` aparece em todo comando, às vezes duas vezes. | 7 min de instalação | baixa | Documentar o caminho Windows nativo (toolchain GNU) como suportado; mostrar o aviso de versão uma vez por sessão ou só no `doctor`. |
| 8 | 09/12 17:26–17:37 | `ctg build` no container | O primeiro ambiente (container Linux) tinha Node e Rust mas não Stellar CLI, e `ctg build` depende dela mesmo sem RPC. Passar para a máquina local custou ~10 min do cronômetro. | ~10 min | média | `ctg init` poderia rodar um pré-check (como o `doctor`) e avisar que build e deploy exigem Stellar CLI. |

## Atritos já identificados na leitura da documentação (a confirmar na prática)

Itens vistos ao estudar a documentação do Caatinga 3.14.1 antes de começar. Só viram entrada oficial na tabela acima quando forem reproduzidos durante o desenvolvimento.

- `ctg migrate` migra apenas o schema do `caatinga.artifacts.json`, não dados do contrato. O nome sugere migração de dados.
- `ctg rollback` não cobre histórico de upgrade in-place; rollback de código in-place precisa de `ctg invoke <c>.upgrade` manual, e o artifact fica divergente.
- `ctg deploy --if-changed` e `ctg regression` criam um contrato **novo** quando o WASM muda, perdendo o estado de um contrato que deveria ser atualizado in-place.
- O template padrão (`react-vite-counter`) não tem função `upgrade()`.
