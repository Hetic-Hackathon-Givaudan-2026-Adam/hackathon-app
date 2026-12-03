"""Serve the local frontend and its public runtime configuration."""
import base64
import json
import os
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlencode, urlsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener, urlopen
from urllib.error import HTTPError, URLError

ROOT = Path(__file__).resolve().parent
ASSETS = {"assets", "css", "frames", "js"}


def public_key(key):
    if not key or key.startswith("sb_publishable_"):
        return True
    try:
        payload = key.split(".")[1]
        return json.loads(base64.urlsafe_b64decode(payload + "===")).get("role") == "anon"
    except (IndexError, ValueError, AttributeError):
        return False


def public_deployment():
    return os.getenv("ATELIER_PUBLIC_DEPLOYMENT") == "1" or os.getenv("RENDER") == "true"


def https_url(value):
    try:
        target = urlsplit(value)
        return (
            target.scheme == "https" and target.hostname
            and not (target.username or target.password or target.query or target.fragment)
            and "\\" not in value and not any(char.isspace() for char in value)
        )
    except ValueError:
        return False


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


open_upstream = build_opener(NoRedirect()).open


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def end_headers(self):
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "no-referrer")
        # local dev server: scripts and styles are re-checked on every load, so a change
        # shows up without a hard refresh (the browser still reuses them when unchanged)
        if urlsplit(self.path).path.endswith((".js", ".css", ".html")) or "." not in urlsplit(self.path).path.rsplit("/", 1)[-1]:
            self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def do_GET(self):
        if urlsplit(self.path).path == "/rag-test/health":
            return self.proxy_rag("/health")
        if urlsplit(self.path).path == "/api/health" and public_deployment() and os.getenv("ATELIER_API_URL") == "/api":
            try:
                with urlopen("http://backend:8001/health", timeout=4) as response:
                    upstream = json.load(response)
                models = upstream["ollama"]
                return self.send_json(200, {
                    "ollama": {key: models[key] for key in ("chat_model_installed", "embed_model_installed")},
                    "catalog_available": upstream["catalog_available"],
                    "search": upstream["search"],
                })
            except (OSError, ValueError, KeyError, TypeError):
                return self.send_json(503, {"detail": "L’API Atelier est indisponible."})
        self.serve_asset()

    def do_POST(self):
        path = urlsplit(self.path).path
        if public_deployment() and path in {"/sensory/brief", "/sensory/recommend"}:
            status, detail = self.client_access()
            if status != 200:
                return self.send_json(status, {"detail": detail})
        if path == "/sensory/brief":
            from sensory_brief import extract
            try:
                length = int(self.headers.get("Content-Length", "0"))
                if not 0 < length <= 10 * 1024 * 1024:
                    return self.send_json(413, {"detail": "Le document doit faire moins de 10 Mo."})
                text = extract(unquote(self.headers.get("X-Filename", "")), self.rfile.read(length))
                return self.send_json(200, {"text": text})
            except (ValueError, UnicodeError) as error:
                return self.send_json(422, {"detail": str(error)})
        if path == "/sensory/recommend":
            return self.recommend()
        if path == "/rag-test/import":
            if not self.rag_enabled():
                return self.send_json(404, {"detail": "Le RAG personnel est désactivé sur ce serveur."})
            try:
                length = int(self.headers.get("Content-Length", "0"))
            except ValueError:
                length = 0
            content_type = self.headers.get("Content-Type", "")
            if not 0 < length <= 10 * 1024 * 1024 + 65536:
                return self.send_json(413, {"detail": "Le document doit faire moins de 10 Mo."})
            if not content_type.startswith("multipart/form-data;"):
                return self.send_json(415, {"detail": "Déposez un fichier PDF, Word ou texte."})
            return self.proxy_rag("/brief/import", self.rfile.read(length), content_type)
        if path != "/rag-test/chat":
            self.send_error(404)
            return
        if not self.rag_enabled():
            return self.send_json(404, {"detail": "Le test RAG est désactivé sur ce serveur."})
        try:
            length = int(self.headers.get("Content-Length", "0"))
            if not 0 < length <= 12000:
                return self.send_json(413, {"detail": "Message trop volumineux ou vide."})
            body = json.loads(self.rfile.read(length))
            if not isinstance(body, dict) or set(body) - {"message", "session_id", "initial_preferences", "confirm_revision", "sample_revision"}:
                raise ValueError()
            if not isinstance(body.get("message"), str) or not 1 <= len(body["message"].strip()) <= 2000:
                raise ValueError()
            if body.get("session_id") is not None and not isinstance(body["session_id"], str):
                raise ValueError()
            if body.get("initial_preferences") is not None and not isinstance(body["initial_preferences"], dict):
                raise ValueError()
            if body.get("confirm_revision") is not None and (type(body["confirm_revision"]) is not int or body["confirm_revision"]<0):
                raise ValueError()
            if body.get("sample_revision") is not None and (type(body["sample_revision"]) is not int or body["sample_revision"]<0):
                raise ValueError()
        except (ValueError, UnicodeError):
            return self.send_json(422, {"detail": "Écrivez un message de 1 à 2 000 caractères."})
        return self.proxy_rag("/chat", json.dumps(body).encode())

    def client_access(self):
        scheme, _, token = self.headers.get("Authorization", "").partition(" ")
        if scheme.lower() != "bearer" or not token or any(char.isspace() for char in token):
            return 401, "Connectez-vous à Atelier."
        base = os.getenv("SUPABASE_URL", "").rstrip("/")
        key = os.getenv("SUPABASE_ANON_KEY", "")
        if not https_url(base) or urlsplit(base).path or not key or not public_key(key):
            return 503, "Supabase doit être configuré."
        headers = {"Authorization": f"Bearer {token}", "apikey": key, "Accept": "application/json"}
        try:
            with open_upstream(Request(base + "/auth/v1/user", headers=headers), timeout=5) as response:
                user_id = json.load(response)["id"]
            if not isinstance(user_id, str) or not user_id:
                raise ValueError("Missing user identity")
        except HTTPError as error:
            error.close()
            if error.code in (401, 403):
                return 401, "Session invalide ou expirée."
            return 503, "Supabase Auth indisponible."
        except (OSError, ValueError, TypeError, KeyError):
            return 503, "Supabase Auth indisponible."
        params = urlencode({"select": "role", "id": f"eq.{user_id}"})
        try:
            with open_upstream(Request(f"{base}/rest/v1/profiles?{params}", headers=headers), timeout=5) as response:
                profiles = json.load(response)
            if isinstance(profiles, list) and len(profiles) == 1 and profiles[0]["role"] == "client":
                return 200, ""
            return 403, "Un compte client est requis."
        except HTTPError as error:
            error.close()
            if error.code in (401, 403):
                return 403, "Accès Supabase refusé."
            return 503, "Données Supabase indisponibles."
        except (OSError, ValueError, TypeError, KeyError):
            return 503, "Données Supabase indisponibles."

    def send_json(self, status, body):
        data = json.dumps(body, ensure_ascii=False).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def proxy_rag(self, route, body=None, content_type="application/json"):
        if not self.rag_enabled():
            return self.send_json(404, {"detail": "Le test RAG est désactivé sur ce serveur."})
        base = os.getenv("ATELIER_RAG_TEST_API_URL", "http://127.0.0.1:8004").rstrip("/")
        target = urlsplit(base)
        if target.scheme != "http" or target.hostname not in {"127.0.0.1", "localhost"} or target.username or target.password or target.query or target.fragment or target.path:
            return self.send_json(503, {"detail": "Le test nécessite une API RAG locale."})
        try:
            # Only the test payload is forwarded; no Supabase token, cookies or identity.
            request = Request(base + route, data=body, headers={"Content-Type": content_type})
            with urlopen(request, timeout=150 if body else 4) as response:
                result = json.load(response)
            return self.send_json(200, result)
        except HTTPError as error:
            try:
                detail = json.load(error).get("detail")
            except (ValueError, AttributeError):
                detail = None
            return self.send_json(error.code, {"detail": detail if isinstance(detail, str) else "La demande n’a pas pu être traitée par le RAG local."})
        except (URLError, OSError, ValueError):
            return self.send_json(503, {"detail": "Le RAG local ne répond pas. Vérifiez le serveur sur le port 8004, puis réessayez."})

    # the recommendation engine (POST /recommend of the Givaudan AI API): only the client's
    # validated sentence is forwarded, never a Supabase token, cookie or identity
    def recommend(self):
        try:
            length = int(self.headers.get("Content-Length", "0"))
            if not 0 < length <= 12000:
                raise ValueError()
            body = json.loads(self.rfile.read(length))
            query = body.get("query") if isinstance(body, dict) else None
            if not isinstance(query, str) or not 3 <= len(query.strip()) <= 2000:
                raise ValueError()
        except (ValueError, UnicodeError):
            return self.send_json(422, {"detail": "La phrase doit contenir de 3 à 2 000 caractères."})
        base = os.getenv("ATELIER_RECOMMEND_API_URL", "").strip().rstrip("/")
        if not base:
            return self.send_json(503, {"detail": "Le moteur de recommandation n’est pas configuré."})
        try:
            target = urlsplit(base)
        except ValueError:
            return self.send_json(503, {"detail": "L’adresse du moteur de recommandation n’est pas valide."})
        local = target.scheme == "http" and target.hostname in {"127.0.0.1", "localhost"}
        if not target.hostname or not (https_url(base) or (local and not public_deployment())) or target.username or target.password or target.query or target.fragment:
            return self.send_json(503, {"detail": "L’adresse du moteur de recommandation n’est pas valide."})
        data = json.dumps({"query": query.strip(), "top_k": 3}, ensure_ascii=False).encode()
        try:
            request = Request(base + "/recommend", data=data, headers={
                "Content-Type": "application/json; charset=utf-8", "Accept": "application/json",
                "ngrok-skip-browser-warning": "1", "User-Agent": "atelier-local"})
            with open_upstream(request, timeout=300) as response:
                result = json.load(response)
            return self.send_json(200, result)
        except HTTPError as error:
            error.close()
            return self.send_json(502, {"detail": f"Le moteur de recommandation a répondu {error.code}. Réessayez dans un instant."})
        except TimeoutError:
            return self.send_json(504, {"detail": "Le moteur de recommandation n’a pas répondu à temps. Réessayez dans un instant."})
        except (URLError, OSError, ValueError):
            return self.send_json(503, {"detail": "Le moteur de recommandation ne répond pas. Vérifiez qu’il est bien lancé, puis réessayez."})

    def rag_enabled(self):
        return not public_deployment() and (
            os.getenv("ATELIER_RAG_TEST_MODE") == "1" or os.getenv("ATELIER_PERSONAL_RAG_MODE") == "1"
        )


    def do_HEAD(self):
        self.serve_asset(head=True)

    def serve_asset(self, head=False):
        path = unquote(urlsplit(self.path).path)
        if path == "/js/runtime-config.js":
            key = os.getenv("SUPABASE_ANON_KEY", "")
            production = public_deployment()
            supabase_url = os.getenv("SUPABASE_URL", "")
            api_url = os.getenv("ATELIER_API_URL", "" if production else "http://127.0.0.1:8001").rstrip("/")
            sensory_url = os.getenv("ATELIER_SENSORY_CHAT_URL", "")
            if production and (not key or not https_url(supabase_url) or urlsplit(supabase_url.rstrip("/")).path):
                self.send_error(503, "Production requires a public Supabase configuration")
                return
            if production and not (
                (https_url(api_url) or api_url == "/api")
                and (not sensory_url or (api_url == "/api" and sensory_url == "/sensory-api"))
            ):
                self.send_error(503, "Production requires a valid Atelier API URL")
                return
            if not public_key(key):
                self.send_error(500, "A public Supabase key is required")
                return
            data = ("window.AtelierRuntime = " + json.dumps({
                "supabaseUrl": supabase_url,
                "publicDeployment": production,
                "sensoryChatUrl": sensory_url,
                "supabaseKey": key,
                "apiUrl": api_url,
                "chatUrl": api_url if production else os.getenv("ATELIER_CHAT_URL", "http://127.0.0.1:8000"),
                "personalRagEnabled": not production and os.getenv("ATELIER_PERSONAL_RAG_MODE", "0") == "1",
                "christelleRagEnabled": not production and os.getenv("ATELIER_CHRISTELLE_RAG_MODE", "0") == "1",
            }) + ";").encode()
            self.send_response(200)
            self.send_header("Content-Type", "application/javascript; charset=utf-8")
            self.send_header("Cache-Control", "no-store")
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            if not head:
                self.wfile.write(data)
            return

        parts = [part for part in path.split("/") if part]
        if path == "/":
            parts = ["index.html"]
        if not parts or any(part.startswith(".") for part in parts):
            self.send_error(404)
            return
        if len(parts) == 1 and not Path(parts[0]).suffix:
            parts[0] += ".html"
        target = ROOT.joinpath(*parts).resolve()
        public = (
            len(parts) == 1 and (target.suffix == ".html" or target.name == "video.mp4")
            or len(parts) > 1 and parts[0] in ASSETS and target.is_relative_to(ROOT / parts[0])
        )
        if public_deployment() and target == ROOT / "nota-apercu.html":
            self.send_error(404)
            return
        if not public or not target.is_relative_to(ROOT) or not target.is_file():
            self.send_error(404)
            return
        self.path = "/" + "/".join(parts)
        if head:
            super().do_HEAD()
        else:
            super().do_GET()


if __name__ == "__main__":
    host = os.getenv("ATELIER_BIND_HOST", "127.0.0.1")
    port = int(os.getenv("PORT", "5500"))
    with ThreadingHTTPServer((host, port), Handler) as server:
        print(f"Frontend en écoute sur {host}:{port}", flush=True)
        server.serve_forever()
