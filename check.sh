#!/usr/bin/env bash
set -euo pipefail
cd -- "$(dirname -- "$0")"
if [[ -f .env ]]; then
  set -a
  source .env
  set +a
fi
failed=0
if curl -fsS --max-time 5 http://localhost:5500/ -o /dev/null; then
  printf 'Frontend accessible\n'
else
  failed=1
fi

if health=$(curl -fsS --max-time 6 http://127.0.0.1:8001/health); then
  if ! python3 -c '
import json, sys
health = json.load(sys.stdin)
ollama = health["ollama"]
checks = {
    "FastAPI": health["status"] == "ok",
    "Catalogue": health["catalog_available"],
    ollama["chat_model"]: ollama["chat_model_installed"],
    ollama["embed_model"]: ollama["embed_model_installed"],
    "Index vectoriel": health["search"] not in ("lexical", None),
}
for name, available in checks.items():
    print(name, "disponible" if available else "indisponible", sep=" — ")
sys.exit(not all(checks.values()))
' <<<"$health"; then failed=1; fi
else
  failed=1
fi
if [[ -z "${SUPABASE_URL:-}" || -z "${SUPABASE_ANON_KEY:-}" ]]; then
  printf 'Supabase Auth — configuration absente\n'
  failed=1
elif ! python3 - <<'CHECK_AUTH'
import os
from urllib.request import Request, urlopen

try:
    url = os.environ["SUPABASE_URL"].rstrip("/") + "/auth/v1/settings"
    request = Request(url, headers={"apikey": os.environ["SUPABASE_ANON_KEY"]})
    with urlopen(request, timeout=5):
        print("Supabase Auth — accessible")
except OSError:
    print("Supabase Auth — indisponible")
    raise SystemExit(1)
CHECK_AUTH
then
  failed=1
fi
exit "$failed"
