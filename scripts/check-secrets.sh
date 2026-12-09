#!/usr/bin/env bash
# Falha se algum arquivo versionado parecer conter segredo Stellar.
# - Chave secreta Stellar: "S" + 55 caracteres base32 (A-Z, 2-7)
# - Frase mnemonica/seed exportada, ou export base64 de identidade do Stellar CLI
# Uso: bash scripts/check-secrets.sh   (roda tambem no CI)
set -euo pipefail

files=$(git ls-files)
[ -z "$files" ] && exit 0

hits=$(echo "$files" | xargs grep -nIE '(^|[^A-Z2-7])S[A-Z2-7]{55}([^A-Z2-7]|$)|secret_key *=|seed_phrase *=|CAATINGA_CI_STELLAR_CONFIG_B64 *= *[A-Za-z0-9+/=]{20,}' -- 2>/dev/null \
  | grep -v '^scripts/check-secrets.sh:' || true)

if [ -n "$hits" ]; then
  echo "ERRO: possivel segredo em arquivo versionado:" >&2
  echo "$hits" | sed -E 's/S[A-Z2-7]{55}/S***REDACTED***/g' >&2
  exit 1
fi
echo "OK: nenhum segredo Stellar encontrado em $(echo "$files" | wc -l) arquivos versionados."
