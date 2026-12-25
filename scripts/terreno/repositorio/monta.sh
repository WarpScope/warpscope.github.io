#!/usr/bin/env bash
# Monta o site de dados: bash monta.sh <pasta-de-saída>
# Cada linha de pacotes.txt é baixada, conferida pelo sha256 e extraída na pasta dela.
# Na bancada, PACOTES_LOCAIS=<pasta> usa os .tar de lá em vez de baixar; a conferência é a mesma.
set -euo pipefail
SAIDA=${1:?uso: monta.sh <pasta-de-saída>}
AQUI=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
if [ -e "$SAIDA" ]; then echo "$SAIDA já existe: escolha uma pasta nova" >&2; exit 1; fi
mkdir -p "$SAIDA"
TEMP=$(mktemp -d)
trap 'rm -rf "$TEMP"' EXIT
while read -r PASTA SHA256 ARQUIVOS ENDERECO; do
  case "$PASTA" in ''|'#'*) continue ;; esac
  if [ -e "$SAIDA/$PASTA" ]; then echo "$PASTA aparece duas vezes em pacotes.txt" >&2; exit 1; fi
  PACOTE="${PACOTES_LOCAIS:-$TEMP}/$(basename "$ENDERECO")"
  if [ -z "${PACOTES_LOCAIS:-}" ]; then curl -fL --retry 5 --retry-delay 15 -o "$PACOTE" "$ENDERECO"; fi
  sha256sum < "$PACOTE" | grep -q "^$SHA256 " || { echo "$PASTA: o pacote não é o do sha256 pedido" >&2; exit 1; }
  mkdir -p "$SAIDA/$PASTA"
  tar -xf - -C "$SAIDA/$PASTA" < "$PACOTE"
  test -f "$SAIDA/$PASTA/indice.json"
  N=$(find "$SAIDA/$PASTA" -type f | wc -l)
  if [ "$N" -ne "$ARQUIVOS" ]; then echo "$PASTA: $N arquivos, esperados $ARQUIVOS" >&2; exit 1; fi
  echo "$PASTA: $N arquivos conferidos"
done < <(tr -d '\r' < "$AQUI/pacotes.txt")
# o Pages aceita 1 GB por site; a folga é a mesma do site principal
BYTES=$(find "$SAIDA" -type f -printf '%s\n' | awk '{ s += $1 } END { printf "%d", s }')
echo "site de dados: $BYTES bytes"
test "$BYTES" -gt 0
test "$BYTES" -lt "${TETO_BYTES:-980000000}"
