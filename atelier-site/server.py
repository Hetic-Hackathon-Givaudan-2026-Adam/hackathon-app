"""Serve the local frontend and its public runtime configuration."""
import base64
import json
import os
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlsplit
from urllib.request import Request, urlopen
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
        if urlsplit(self.path).path == "/recommendation-api/health":
            return self.proxy_recommendation("/health")
        if urlsplit(self.path).path == "/rag-test/health":
            return self.proxy_rag("/health")
        self.serve_asset()

    def do_POST(self):
        if urlsplit(self.path).path == "/recommendation-api/recommend":
            try:
                length = int(self.headers.get("Content-Length", "0"))
                if not 0 < length <= 16000:
                    return self.send_json(413, {"detail": "Brief trop volumineux ou vide."})
                body = json.loads(self.rfile.read(length))
                if not isinstance(body, dict) or set(body) - {"query", "top_k", "semantic_weight"}:
                    raise ValueError()
                if not isinstance(body.get("query"), str) or not 3 <= len(body["query"].strip()) <= 2000:
                    raise ValueError()
                if type(body.get("top_k", 3)) is not int or not 1 <= body.get("top_k", 3) <= 20:
                    raise ValueError()
                weight = body.get("semantic_weight", 0.4)
                if type(weight) not in (int, float) or not 0 <= weight <= 1:
                    raise ValueError()
            except (ValueError, UnicodeError):
                return self.send_json(422, {"detail": "Vérifiez la phrase et les paramètres de recherche."})
            return self.proxy_recommendation("/recommend", json.dumps(body).encode())
        if urlsplit(self.path).path == "/sensory/brief":
            from sensory_brief import extract
            try:
                length = int(self.headers.get("Content-Length", "0"))
                if not 0 < length <= 10 * 1024 * 1024:
                    return self.send_json(413, {"detail": "Le document doit faire moins de 10 Mo."})
                text = extract(unquote(self.headers.get("X-Filename", "")), self.rfile.read(length))
                return self.send_json(200, {"text": text})
            except (ValueError, UnicodeError) as error:
                return self.send_json(422, {"detail": str(error)})
        if urlsplit(self.path).path == "/rag-test/import":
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
        if urlsplit(self.path).path != "/rag-test/chat":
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

    def proxy_recommendation(self, route, body=None):
        base = os.getenv("ATELIER_RECOMMENDATION_API_URL", "").rstrip("/")
        if not base:
            return self.send_json(503, {"detail": "L’API de recommandations n’est pas configurée."})
        target = urlsplit(base)
        if target.scheme not in {"http", "https"} or not target.hostname or target.username or target.password or target.query or target.fragment:
            return self.send_json(503, {"detail": "L’adresse du serveur de recommandations est incorrecte."})
        if base.endswith("/recommend"):
            base = base[:-len("/recommend")]
        try:
            # Fixed server-side destination. Never forward cookies, identity or auth headers.
            request = Request(base + route, data=body, headers={"Content-Type": "application/json", "ngrok-skip-browser-warning": "true"})
            with urlopen(request, timeout=165 if body else 10) as response:
                result = json.load(response)
            return self.send_json(200, result)
        except HTTPError as error:
            return self.send_json(error.code, {"detail": "Le serveur de recommandations a refusé la demande."})
        except (URLError, OSError, ValueError):
            return self.send_json(503, {"detail": "L’API de recommandations ne répond pas. Vérifiez le serveur et le tunnel ngrok."})

    def rag_enabled(self):
        return os.getenv("ATELIER_RAG_TEST_MODE") == "1" or os.getenv("ATELIER_PERSONAL_RAG_MODE") == "1"


    def do_HEAD(self):
        self.serve_asset(head=True)

    def serve_asset(self, head=False):
        path = unquote(urlsplit(self.path).path)
        if path == "/js/runtime-config.js":
            key = os.getenv("SUPABASE_ANON_KEY", "")
            if not public_key(key):
                self.send_error(500, "A public Supabase key is required")
                return
            data = ("window.AtelierRuntime = " + json.dumps({
                "supabaseUrl": os.getenv("SUPABASE_URL", ""),
                "supabaseKey": key,
                "apiUrl": os.getenv("ATELIER_API_URL", "http://127.0.0.1:8001"),
                "chatUrl": os.getenv("ATELIER_CHAT_URL", "http://127.0.0.1:8000"),
                "recommendationUrl": "/recommendation-api" if os.getenv("ATELIER_RECOMMENDATION_API_URL") else "",
                "personalRagEnabled": os.getenv("ATELIER_PERSONAL_RAG_MODE", "0") == "1",
                "christelleRagEnabled": os.getenv("ATELIER_CHRISTELLE_RAG_MODE", "0") == "1",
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
        if not public or not target.is_relative_to(ROOT) or not target.is_file():
            self.send_error(404)
            return
        self.path = "/" + "/".join(parts)
        if head:
            super().do_HEAD()
        else:
            super().do_GET()


if __name__ == "__main__":
    with ThreadingHTTPServer(("127.0.0.1", 5500), Handler) as server:
        print("Frontend disponible sur http://localhost:5500", flush=True)
        server.serve_forever()
