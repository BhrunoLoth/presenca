# Vídeo pitch

- `presenca-pitch.mp4`: 2:58, 1920x1080, 30 fps, **sem áudio** (a narração entra na edição).
- `ROTEIRO-NARRACAO.md`: texto da narração, cena por cena, com os tempos medidos no MP4.
- `pitch.html`: as 10 cenas animadas. Abra no navegador para ver ao vivo (`?manual` não inicia sozinho).

Tudo o que aparece na tela vem de `ops/logs/`, `caatinga.config.ts` e das runs do CI.

## Gravar de novo

Precisa de Node e do Google Chrome instalado.

```powershell
cd docs/video/tools
npm ci
node shots.mjs <pasta>   # prévia: um PNG por cena
node record.mjs          # grava em tempo real (~3 min) e gera ../presenca-pitch.mp4
```

O `record.mjs` imprime o início de cada cena no MP4. Se mudar a duração de uma cena (`data-dur` em `pitch.html`), atualize os tempos no roteiro.
