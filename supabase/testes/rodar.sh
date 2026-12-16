#!/usr/bin/env bash
# Cria um banco de teste no Postgres local, aplica a migração e roda os testes de isolamento.
set -euo pipefail
cd "$(dirname "$0")/.."
PSQL="${PSQL:-sudo -u postgres psql -q -v ON_ERROR_STOP=1}"
$PSQL -d postgres -c 'drop database if exists esquadro_teste' -c 'create database esquadro_teste' >/dev/null
$PSQL -d esquadro_teste -c 'set client_min_messages = warning' -f testes/base-local.sql >/dev/null
for m in migrations/*.sql; do $PSQL -d esquadro_teste -f "$m" 2>&1 >/dev/null | { grep -v NOTICE || true; }; done
$PSQL -d esquadro_teste -f testes/isolamento.sql 2>&1 | grep -E 'ok:|FALHOU|ERROR|passaram'
