"""Exercise the local bridge over real HTTP without Ollama or Supabase."""
import importlib.util
import json
import os
import threading
import unittest
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from unittest.mock import patch
from urllib.error import HTTPError
from urllib.request import Request, urlopen

spec = importlib.util.spec_from_file_location("atelier_server", Path(__file__).resolve().parents[1] / "server.py")
server = importlib.util.module_from_spec(spec)
spec.loader.exec_module(server)


class Backend(BaseHTTPRequestHandler):
    calls = []
    status = 200

    def log_message(self, *args):
        pass

    def do_GET(self):
        self.reply({"status": "ok"})

    def do_POST(self):
        raw = self.rfile.read(int(self.headers["Content-Length"]))
        body = raw.decode() if self.headers.get("Content-Type", "").startswith("multipart/") else json.loads(raw)
        self.calls.append((self.path, body, dict(self.headers)))
        self.reply({"session_id": "fixture", "message": "Réponse", "preferences": {}} if self.status == 200 else {"detail": "Session expirée"})

    def reply(self, body):
        data = json.dumps(body).encode()
        self.send_response(self.status)
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)


class QuietHandler(server.Handler):
    def log_message(self, *args):
        pass


class BridgeTests(unittest.TestCase):
    def setUp(self):
        Backend.calls = []
        Backend.status = 200
        self.backend = ThreadingHTTPServer(("127.0.0.1", 0), Backend)
        self.frontend = ThreadingHTTPServer(("127.0.0.1", 0), QuietHandler)
        for instance in (self.backend, self.frontend):
            threading.Thread(target=instance.serve_forever, daemon=True).start()
        self.environment = patch.dict(os.environ, ATELIER_RAG_TEST_MODE="1", ATELIER_RAG_TEST_API_URL=f"http://127.0.0.1:{self.backend.server_port}")
        self.environment.start()

    def tearDown(self):
        self.environment.stop()
        for instance in (self.backend, self.frontend):
            instance.shutdown()
            instance.server_close()

    def request(self, path, body=None):
        request = Request(f"http://127.0.0.1:{self.frontend.server_port}" + path,
                          data=json.dumps(body).encode() if body is not None else None,
                          headers={"Authorization": "Bearer NEVER_FORWARD", "Cookie": "NEVER_FORWARD"})
        try:
            with urlopen(request, timeout=5) as response:
                return response.status, response.read()
        except HTTPError as error:
            return error.code, error.read()

    def test_chat_forwards_only_payload_and_preserves_session(self):
        code, result = self.request("/rag-test/chat", {"message": "Un parfum frais", "session_id": "same-session"})
        self.assertEqual(code, 200)
        self.assertEqual(json.loads(result)["message"], "Réponse")
        path, body, headers = Backend.calls[0]
        self.assertEqual(path, "/chat")
        self.assertEqual(body["session_id"], "same-session")
        self.assertNotIn("Authorization", headers)
        self.assertNotIn("Cookie", headers)

    def test_sample_revision_is_forwarded_but_invalid_types_are_rejected(self):
        code,_=self.request('/rag-test/chat',{'message':'Simuler ma demande d’échantillon','sample_revision':8})
        self.assertEqual(code,200)
        self.assertEqual(Backend.calls[-1][1]['sample_revision'],8)
        for value in (True,-1,'8'):
            self.assertEqual(self.request('/rag-test/chat',{'message':'Simuler ma demande d’échantillon','sample_revision':value})[0],422)

    def test_health_and_conversation_page_are_available(self):
        self.assertEqual(json.loads(self.request("/rag-test/health")[1])["status"], "ok")
        code, body = self.request("/creer-projet")
        self.assertEqual(code, 200)
        self.assertIn(b'js/rag-connection.js', body)

    def test_disabled_bridge_does_not_call_backend(self):
        os.environ["ATELIER_RAG_TEST_MODE"] = "0"
        self.assertEqual(self.request("/rag-test/chat", {"message": "Bonjour"})[0], 404)
        self.assertEqual(self.request("/rag-test/health")[0], 404)
        self.assertEqual(Backend.calls, [])

    def test_extra_identity_and_oversized_messages_are_rejected(self):
        for body in ({"message": "Bonjour", "token": "PRIVATE"}, {"message": " "}, {"message": "a" * 2001}):
            self.assertEqual(self.request("/rag-test/chat", body)[0], 422)
        self.assertEqual(Backend.calls, [])

    def test_remote_targets_are_rejected(self):
        os.environ["ATELIER_RAG_TEST_API_URL"] = "https://example.com"
        self.assertEqual(self.request("/rag-test/chat", {"message": "Bonjour"})[0], 503)

    def test_recommendation_proxy_preserves_query_without_forwarding_identity(self):
        os.environ["ATELIER_RECOMMEND_API_URL"] = f"http://127.0.0.1:{self.backend.server_port}"
        self.assertEqual(self.request("/sensory/recommend", {"query": " Un parfum marin sans vanille. ", "top_k": 9})[0], 200)
        path, actual, headers = Backend.calls[-1]
        self.assertEqual(path, "/recommend")
        self.assertEqual(actual, {"query": "Un parfum marin sans vanille.", "top_k": 3})
        self.assertNotIn("Authorization", headers)
        self.assertNotIn("Cookie", headers)

    def test_recommendation_proxy_rejects_bad_payloads_before_contacting_server(self):
        os.environ["ATELIER_RECOMMEND_API_URL"] = f"http://127.0.0.1:{self.backend.server_port}"
        for body in ({"query": "a"}, {"query": 12}, {"query": "x" * 2001}):
            self.assertEqual(self.request("/sensory/recommend", body)[0], 422)
        os.environ["ATELIER_RECOMMEND_API_URL"] = "http://example.com"
        self.assertEqual(self.request("/sensory/recommend", {"query": "Bonjour"})[0], 503)
        self.assertEqual(Backend.calls, [])
        self.assertEqual(Backend.calls, [])

    def test_expired_session_is_returned_without_creating_a_new_conversation(self):
        Backend.status = 404
        code, body = self.request("/rag-test/chat", {"message": "Bonjour", "session_id": "old"})
        self.assertEqual(code, 404)
        self.assertEqual(json.loads(body)["detail"], "Session expirée")
        self.assertEqual(len(Backend.calls), 1)

    def test_import_forwards_multipart_to_local_api_without_credentials(self):
        body=b'--boundary\r\nContent-Disposition: form-data; name="file"; filename="brief.txt"\r\n\r\nUn parfum frais\r\n--boundary--\r\n'
        request=Request(f"http://127.0.0.1:{self.frontend.server_port}/rag-test/import",data=body,
                        headers={"Content-Type":"multipart/form-data; boundary=boundary","Authorization":"Bearer PRIVATE"})
        with urlopen(request,timeout=5) as response:
            self.assertEqual(response.status,200)
        path, forwarded, headers=Backend.calls[0]
        self.assertEqual(path,'/brief/import')
        self.assertEqual(forwarded,body.decode())
        self.assertNotIn('Authorization',headers)


if __name__ == "__main__":
    unittest.main()
