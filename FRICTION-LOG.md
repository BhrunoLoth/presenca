# Friction log

Registro honesto dos atritos encontrados ao usar o Caatinga neste projeto. Horários em BRT (UTC-3). Cada entrada traz o comando, o que aconteceu, o tempo perdido e uma sugestão.

Legenda de severidade: **alta** (bloqueia), **média** (exige contorno), **baixa** (incômodo ou documentação).

| # | Data/hora | Comando | O que aconteceu | Tempo perdido | Severidade | Sugestão |
|---|---|---|---|---|---|---|
| 1 | 09/12 17:26 | `npx @caatinga/cli@3.14.1 init presenca --minimal` | Funcionou em ~5 s. Os scripts gerados no `package.json` usam `${CAATINGA_SOURCE:-alice}`, expansão de shell POSIX. Em `npm run` no Windows (cmd/PowerShell) isso não expande. | 0 min (só percebido na leitura) | baixa | Avisar no README do scaffold que os scripts exigem shell POSIX/WSL, ou usar um script Node para ler a variável. |
| 2 | 09/12 17:27 | `npx ctg doctor --network testnet --all-networks` | Reportou `@stellar/stellar-sdk 17.5.0 is newer than the last-tested 16.0.1` logo no projeto recém-criado, sem nenhuma dependência adicionada por nós. | 2 min investigando | baixa | Fixar a faixa testada do SDK nas dependências do CLI, ou explicar no aviso se é seguro seguir. |
| 3 | 09/12 17:27 | `npx ctg doctor ...` | Com Stellar CLI ausente, o resumo diz `Status: blocked` e sai com código 1, mas também lista deploy coverage de **mainnet** como `✗` com `--all-networks`, o que soa como problema num projeto que só vai para testnet. | 1 min | baixa | Separar visualmente "não configurado para deploy" de "faltando deploy", ou permitir declarar redes-alvo no config. |
| 4 | 09/12 17:29 | `npx ctg build app` | Falha com `CAATINGA_STELLAR_CLI_NOT_FOUND` e hint claro. Mensagem boa. Nenhum atrito real, registrado como ponto positivo. | 0 min | n/a | Talvez incluir no hint o comando de instalação por SO. |

## Atritos já identificados na leitura da documentação (a confirmar na prática)

Itens vistos ao estudar a documentação do Caatinga 3.14.1 antes de começar. Só viram entrada oficial na tabela acima quando forem reproduzidos durante o desenvolvimento.

- `ctg migrate` migra apenas o schema do `caatinga.artifacts.json`, não dados do contrato. O nome sugere migração de dados.
- `ctg rollback` não cobre histórico de upgrade in-place; rollback de código in-place precisa de `ctg invoke <c>.upgrade` manual, e o artifact fica divergente.
- `ctg deploy --if-changed` e `ctg regression` criam um contrato **novo** quando o WASM muda, perdendo o estado de um contrato que deveria ser atualizado in-place.
- O template padrão (`react-vite-counter`) não tem função `upgrade()`.
