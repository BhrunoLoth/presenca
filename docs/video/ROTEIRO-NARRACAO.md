# Roteiro de narração: pitch do Presença (2:58)

O vídeo `presenca-pitch.mp4` tem 1920x1080 a 30 fps e não tem áudio. Os tempos abaixo batem com as cenas: o número da cena aparece no canto superior direito do vídeo, e a barra no rodapé mostra o progresso.

Ritmo: cerca de 2,3 palavras por segundo, em tom calmo e firme. Cada bloco cabe na sua cena com uma pequena folga. Se você falar mais rápido, deixe a folga no fim da cena e não no começo. Em **[pausa]**, segure meio segundo, porque o texto na tela é que chama a atenção.

---

### Cena 1 · Abertura · 0:00 – 0:10
**Na tela:** "Upgrade de contrato sem perder nenhum dado." Equipe Valhalla/FoxCorp.

> Trocar o código de um contrato inteligente em produção, sem perder nenhum dado. Esse é o Presença, da equipe Valhalla/FoxCorp. **[pausa]**

### Cena 2 · O problema · 0:10 – 0:24
**Na tela:** três cartões entram um a um: migrar sem perder estado, voltar atrás com segurança, saber o que está rodando.

> Em produção, o upgrade é o momento mais arriscado. O schema muda, mas os dados precisam continuar lá. Se a versão nova falhar, o rollback não pode apagar nada. E você precisa saber qual código está, de fato, rodando na rede.

### Cena 3 · Um contrato, três versões · 0:24 – 0:42
**Na tela:** linha do tempo v1 → v2 → v3 com os hashes, o contractId e a frase sobre os 3 check-ins e 30 pontos.

> O Presença é um contrato de check-in na Stellar Testnet, operado com o Caatinga. Ele já passou por três versões: o contador da v1, os pontos da v2 e a v3, que fecha a migração. São dois upgrades in-place, sempre no mesmo endereço. Os check-ins e os pontos da v1 continuam lá, conferidos a cada push.

### Cena 4 · Deploy automatizado · 0:42 – 1:02
**Na tela:** à esquerda, o `caatinga.config.ts` (deployArgs, postDeploy, postDeployRead, smoke). À direita, o log real do deploy.

> O deploy é um comando só. No arquivo de configuração do Caatinga, quem faz o deploy vira admin no construtor. Três check-ins de seed rodam logo depois, cada um com a sua asserção, e uma conferência fecha o processo. No log, contrato criado, artifact gravado e seed verificado, em cerca de trinta segundos.

### Cena 5 · Upgrade real · 1:02 – 1:26
**Na tela:** terminal com `ctg upgrade --expected-hash`, o erro `NotMigrated`, o `migrate` e o smoke com 6 leituras verdes. O destaque aparece em 1:17.

> O upgrade da v1 para a v2 usa `ctg upgrade` com hash esperado: só sobe o WASM que foi revisado, e o contractId não muda. Até o admin rodar a migração, qualquer escrita é bloqueada de propósito. Depois do `migrate`, o smoke faz seis leituras e confirma três check-ins e trinta pontos vindos da v1. **[pausa]** Do upgrade ao smoke verde, foi pouco mais de um minuto.

### Cena 6 · v3: fase contract · 1:26 – 1:46
**Na tela:** cartões `reconcile(attendee)` e `finalize()`, depois o terminal com a saída do reconcile.

> A v3 completa o padrão expand e contract. O `reconcile` corrige check-ins feitos enquanto o código estava de volta na v1, e devolve exatamente o que ajustou. O `finalize` aposenta as chaves antigas: é o ponto sem volta, e por isso é uma chamada separada. Na demo ele ainda não rodou, para o rollback continuar possível.

### Cena 7 · Rollback e deriva · 1:46 – 2:11
**Na tela:** à esquerda, `ctg inspect` e `ctg status` dizendo que está tudo certo. À direita, o `drift-check` acusando a deriva. O destaque aparece em 2:05.

> Agora, o diferencial. Voltamos o código para a v1 na testnet, de verdade. **[pausa]** As ferramentas do kit continuaram dizendo que estava tudo certo. O nosso drift-check lê o código ativo na instância do contrato, compara com o artifact e acusa a deriva, deixando o CI vermelho. Depois do roll-forward, tudo volta ao normal, sem nenhum dado perdido.

### Cena 8 · CI e evidências · 2:11 – 2:31
**Na tela:** oito passos verdes do GitHub Actions e o destaque sobre o ensaio diário.

> Cada push prova tudo de novo, na testnet. O CI roda treze testes, doctor estrito, smoke, drift-check e a leitura pela camada de aplicação, com uma conta de CI sem nenhum poder de admin. Um segundo workflow ensaia o ciclo inteiro todo dia, num contrato descartável e sem nenhum segredo.

### Cena 9 · Em números · 2:31 – 2:47
**Na tela:** seis números: 2, 13, 7, 25, 20m52s e 0.

> Em números: dois upgrades no mesmo contrato, treze testes, sete cenários de recuperação no runbook e vinte e cinco atritos documentados, incluindo três bugs reais do kit. Foram vinte minutos até o primeiro deploy, e nenhum segredo no repositório.

### Cena 10 · Repositório · 2:47 – 2:58
**Na tela:** "Presença", o link do repositório e a equipe.

> Presença: deploy, upgrade, verificação e recuperação, com evidência em cada passo. O código está aberto no GitHub. **[pausa]**

---

## Dicas para a edição

- Grave a narração numa faixa separada e alinhe pelo início de cada cena. Os tempos acima valem para o MP4 entregue.
- Se uma fala passar do tempo, corte a última frase da cena em vez de acelerar.
- Trilha de fundo, se usar: volume baixo (de -24 a -28 dB) e sem letra.
- O vídeo tem 2:58, dentro do limite de 3 minutos da trilha. Não acrescente vinheta longa.
