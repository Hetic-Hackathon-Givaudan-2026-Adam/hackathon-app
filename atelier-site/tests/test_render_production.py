"""Check the frontend HTTP boundary with synthetic identities and upstreams."""
import io
import json
import os
import sys
import unittest
from unittest.mock import patch
from urllib.error import HTTPError, URLError

from test_rag_bridge import QuietHandler, server


class InMemoryHandler(QuietHandler):
    def setup(self):
        self.rfile, self.wfile = self.request

    def finish(self):
        pass


class RenderTests(unittest.TestCase):
    def request(self, path, body=None, token=None):
        method = "POST" if body is not None else "GET"
        payload = body if body is not None else b""
        headers = [f"{method} {path} HTTP/1.1", "Host: atelier.example",
                   f"Content-Length: {len(payload)}", "Cookie: fixture-cookie", "X-Filename: brief.txt"]
        if token is not None:
            headers.append(f"Authorization: Bearer {token}")
        wire = io.BytesIO(("\r\n".join(headers) + "\r\n\r\n").encode() + payload)
        output = io.BytesIO()
        InMemoryHandler((wire, output), ("127.0.0.1", 0), None)
        response_headers, _, response = output.getvalue().partition(b"\r\n\r\n")
        return int(response_headers.split()[1]), response

    def setUp(self):
        env = patch.dict(os.environ, {
            "RENDER": "true", "ATELIER_PUBLIC_DEPLOYMENT": "0",
            "SUPABASE_URL": "https://supabase.example", "SUPABASE_ANON_KEY": "sb_publishable_fixture",
            "SUPABASE_SERVICE_ROLE_KEY": "fixture-private-key",
            "ATELIER_API_URL": "https://atelier-api.example",
            "ATELIER_CHAT_URL": "http://localhost:8000", "ATELIER_SENSORY_CHAT_URL": "",
            "ATELIER_PERSONAL_RAG_MODE": "1", "ATELIER_CHRISTELLE_RAG_MODE": "1",
            "ATELIER_RECOMMEND_API_URL": "https://recommender.example",
        })
        modules = patch.object(sys, "path", [str(server.ROOT), *sys.path])
        modules.start()
        self.addCleanup(modules.stop)
        env.start()
        self.addCleanup(env.stop)
        self.calls = []
        self.failure = None
        transport = patch.object(server, "open_upstream", self.upstream)
        transport.start()
        self.addCleanup(transport.stop)

    def upstream(self, req, timeout):
        self.calls.append(req)
        token = req.get_header("Authorization")
        if req.full_url == "https://supabase.example/auth/v1/user":
            if token in {"Bearer invalid", "Bearer expired"}:
                raise HTTPError(req.full_url, 401, "Denied", {}, io.BytesIO())
            if token == "Bearer offline":
                raise URLError("Auth offline")
            return io.BytesIO(b'{"id":"fixture-user"}')
        if req.full_url == "https://supabase.example/rest/v1/profiles?select=role&id=eq.fixture-user":
            role = "commercial" if token == "Bearer staff" else "client"
            return io.BytesIO(json.dumps([{"role": role}]).encode())
        self.assertEqual(req.full_url, "https://recommender.example/recommend")
        if self.failure:
            raise self.failure
        return io.BytesIO(b'{"recommendations":[],"answer":""}')

    def test_authentication_and_role_precede_brief_processing_and_proxy(self):
        for path in ("/sensory/brief", "/sensory/recommend"):
            self.assertEqual(self.request(path, b"", None)[0], 401)
            for token in ("invalid", "expired", "staff", "offline"):
                expected = {"invalid": 401, "expired": 401, "staff": 403, "offline": 503}
                self.assertEqual(self.request(path, b"", token)[0], expected[token])
        self.assertTrue(all(call.host == "supabase.example" for call in self.calls))
        self.assertEqual(self.request("/sensory/brief", b"Texte du brief", "valid")[0], 200)

    def test_proxy_forwards_only_contract_and_reports_outages(self):
        body = b'{"query":"Un parfum frais","top_k":8,"token":"fixture-client-secret"}'
        self.assertEqual(self.request("/sensory/recommend", body, "valid")[0], 200)
        outbound = self.calls[-1]
        self.assertEqual(json.loads(outbound.data), {"query": "Un parfum frais", "top_k": 3})
        self.assertFalse({"authorization", "cookie", "apikey"} & {key.lower() for key in outbound.headers})
        for failure, status in (
            (HTTPError(outbound.full_url, 307, "Redirect", {"Location": "https://outside.example"}, io.BytesIO()), 502),
            (HTTPError(outbound.full_url, 429, "Busy", {}, io.BytesIO()), 502),
            (TimeoutError(), 504), (URLError("Unavailable"), 503),
        ):
            self.failure = failure
            self.assertEqual(self.request("/sensory/recommend", body, "valid")[0], status)
        os.environ["ATELIER_RECOMMEND_API_URL"] = "http://localhost:8000"
        self.assertEqual(self.request("/sensory/recommend", body, "valid")[0], 503)
        os.environ["ATELIER_RECOMMEND_API_URL"] = ""
        self.assertEqual(self.request("/sensory/recommend", body, "valid")[0], 503)

    def test_render_hides_development_routes_and_private_configuration(self):
        for path, body in (("/rag-test/health", None), ("/rag-test/chat", b"{}"),
                           ("/rag-test/import", b""), ("/nota-apercu", None),
                           ("/server.py", None), ("/.env", None), ("/api/health", None)):
            self.assertEqual(self.request(path, body)[0], 404)
        status, body = self.request("/js/runtime-config.js")
        self.assertEqual(status, 200)
        config = json.loads(body.decode().split(" = ", 1)[1][:-1])
        self.assertEqual(config["apiUrl"], "https://atelier-api.example")
        self.assertEqual(config["chatUrl"], config["apiUrl"])
        self.assertFalse(config["personalRagEnabled"] or config["christelleRagEnabled"])
        self.assertNotIn(b"fixture-private-key", body)
        os.environ["SUPABASE_ANON_KEY"] = "sb_secret_fixture"
        self.assertEqual(self.request("/js/runtime-config.js")[0], 500)
        os.environ["SUPABASE_ANON_KEY"] = "sb_publishable_fixture"
        for value in ("", "http://localhost:8001", "//outside.example"):
            os.environ["ATELIER_API_URL"] = value
            self.assertEqual(self.request("/js/runtime-config.js")[0], 503)
        self.assertEqual(self.calls, [])

    def test_media_reachable_without_a_session(self):
        for path in ("/video.mp4", "/frames/sm/frame_0001.webp", "/assets/sensory/photos/spring.jpg",
                     "/assets/sensory/sounds/match.mp3"):
            self.assertEqual(self.request(path)[0], 200)
