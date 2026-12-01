#!/usr/bin/env bash
set -euo pipefail
cd -- "$(dirname -- "$0")"
root=$PWD
runtime="$root/.atelier-run"
mkdir -p "$runtime"
if [[ -f .env ]]; then
  set -a
  source .env
  set +a
fi
export OLLAMA_HOST="${OLLAMA_HOST:-http://127.0.0.1:11434}"
venv="$root/atelier-rag-api/.venv"
if [[ ! -x "$venv/bin/python" ]]; then python3 -m venv "$venv"; fi
requirements="$root/atelier-rag-api/requirements.txt"
if [[ ! -f "$venv/.requirements" ]] || ! cmp -s "$requirements" "$venv/.requirements"; then
  if ! "$venv/bin/python" -m pip install --no-cache-dir -r "$requirements"; then
    "$venv/bin/python" -m pip --isolated install --no-cache-dir --index-url https://pypi.org/simple -r "$requirements"
  fi
  cp "$requirements" "$venv/.requirements"
fi

running() {
  local pid state
  [[ -f "$runtime/$1.pid" ]] || return 1
  read -r pid < "$runtime/$1.pid"
  [[ "$pid" =~ ^[0-9]+$ ]] || return 1
  state=$(ps -o stat= -p "$pid" 2>/dev/null) || return 1
  [[ -n "$state" && "$state" != Z* ]]
}

start() {
  local service=$1
  shift
  local pidfile="$runtime/$service.pid"
  if running "$service"; then return; fi
  nohup setsid "$@" </dev/null >>"$runtime/$service.log" 2>&1 &
  printf '%s\n' "$!" >"$pidfile"
}

if ! curl -fsS --max-time 3 "$OLLAMA_HOST/api/tags" >/dev/null 2>&1; then
  if command -v ollama >/dev/null; then
    export OLLAMA_MODELS="${OLLAMA_MODELS:-$runtime/models}"
    start ollama ollama serve
  else
    printf 'Ollama est indisponible. Le frontend et FastAPI démarrent.\n' >&2
  fi
fi

if [[ -f "$runtime/ollama.pid" ]]; then
  for _ in {1..12}; do
    if curl -fsS --max-time 1 "$OLLAMA_HOST/api/tags" >/dev/null 2>&1; then break; fi
    sleep 1
  done
fi

start api "$venv/bin/python" -m uvicorn --app-dir "$root/atelier-rag-api" app.main:app --host 127.0.0.1 --port 8001
start frontend "$venv/bin/python" "$root/atelier-site/server.py"

for _ in {1..90}; do
  if ! running api || ! running frontend; then break; fi
  if curl -fsS --max-time 2 http://127.0.0.1:8001/health >/dev/null 2>&1 &&
     curl -fsS --max-time 2 http://localhost:5500/ >/dev/null 2>&1; then
    printf 'Atelier est accessible sur http://localhost:5500\n'
    exit 0
  fi
  sleep 1
done
printf 'Les services HTTP ne sont pas prêts. Journaux dans %s\n' "$runtime" >&2
exit 1
