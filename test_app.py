import unittest
from unittest.mock import patch
from fastapi.testclient import TestClient
import main


class Tests(unittest.TestCase):
    def test_bounds(self):
        for ids in ([0], [2], []):
            self.assertFalse(
                main.cited(main.Response(answer="x", citations=ids), [{}])["sources"]
            )

    def test_upload(self):
        with patch("main.ingest") as ingest:
            client = TestClient(main.app)
            self.assertEqual(client.get("/").status_code, 200)
            self.assertEqual(
                client.post(
                    "/documents", files={"file": ("test.txt", b"hello")}
                ).status_code,
                200,
            )
            ingest.assert_called_once_with("test.txt", ["hello"])
            self.assertEqual(
                client.post("/documents", files={"file": ("bad.exe", b"")}).status_code,
                415,
            )

    @patch.dict(main.env, CHAT_DEPLOYMENT="mock")
    @patch("main.cache")
    @patch("main.chat")
    @patch("main.embeddings")
    @patch("main.search")
    def test_query(self, search, embed, chat, cache):
        cache.get.return_value = None
        hit = dict(page=2, name="A's", excerpt="hello", url="")
        search.return_value = {"value": [hit]}
        chat.return_value.with_structured_output.return_value.invoke.return_value = (
            main.Response(answer="hello", citations=[1])
        )
        result = TestClient(main.app).post(
            "/ask", json={"question": "hello", "scope": "A's"}
        )
        self.assertEqual(result.json()["sources"], [hit])
        self.assertEqual(search.call_args.args[1]["filter"], "name eq 'A''s'")
        cache.setex.assert_called_once()
