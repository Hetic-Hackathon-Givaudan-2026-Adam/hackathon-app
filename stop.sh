#!/usr/bin/env bash
set -euo pipefail
cd -- "$(dirname -- "$0")"
for service in frontend api ollama; do
  file=".atelier-run/$service.pid"
  [[ -f "$file" ]] || continue
  read -r pid < "$file"
  if [[ "$pid" =~ ^[0-9]+$ ]] && [[ -r "/proc/$pid/cmdline" ]]; then
    cmd=$(tr '\0' ' ' <"/proc/$pid/cmdline" 2>/dev/null || true)
    case "$service:$cmd" in
      frontend:*"$PWD/atelier-site/server.py"*|api:*"$PWD/atelier-rag-api"*app.main:app*|ollama:*"ollama serve"*)
        kill "$pid" 2>/dev/null || true
        for _ in {1..50}; do
          state=$(ps -o stat= -p "$pid" 2>/dev/null) || break
          [[ "$state" != Z* ]] || break
          sleep 0.1
        done ;;
    esac
  fi
  rm -f -- "$file"
done
