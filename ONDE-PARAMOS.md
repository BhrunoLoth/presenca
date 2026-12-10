# Onde paramos (09/12/2026, fim do dia)

## Estado

- Contrato demo `CDVXCSQIHXKE4LPGJLZJBAJVPRWUK2JQARIXTK4NSP7IRMG2Y5LKZKVX` na testnet, já na **v3** (hash `4cd52ac0…17c9`), depois de dois upgrades in-place (v1 → v2 → v3). Dados da v1 preservados: admin com 3 check-ins e 30 pontos.
- `finalize()` **não** foi chamado na demo de propósito: o rollback para a v1/v2 continua possível (RUNBOOK, cenário G).
- CI verde (`ci.yml`) com drift-check, e ensaio completo do ciclo (`upgrade-rehearsal.yml`) verde.
- Docs atualizados: README, RUNBOOK (cenários A–G), FRICTION-LOG (25 entradas), METRICS, `docs/submissao.md` (texto de submissão e aprovação da ideia própria).
- Vídeo pitch e roteiro de narração prontos em `docs/video/`.

## Próximos passos

1. Gravar a narração seguindo `docs/video/ROTEIRO-NARRACAO.md` e juntar ao MP4.
2. Publicar o vídeo (YouTube não listado ou similar) e colar o link em `docs/submissao.md`.
3. Revisão final do README com a equipe.
4. Submeter na GrantFox (feito manualmente pelo lead, não pelo assistente).

## Regras que continuam valendo

Nunca reescrever o histórico do Git; nada de segredos no repositório (`npm run check:secrets` antes de cada commit); não editar à mão `bindings/` nem `caatinga.artifacts.json`; tudo só na testnet.
