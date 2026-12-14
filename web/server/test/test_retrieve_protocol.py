import json
import unittest

from bridge.retrieve import handle_request


class FakeRetriever:
    def retrieve(self, query, top_n=5):
        return ([{"standard_id": "IS 269: 1989", "query": query, "rank": top_n}], 0.123456)


class RetrieveProtocolTests(unittest.TestCase):
    def setUp(self):
        self.retriever = FakeRetriever()

    def test_success_echoes_request_id(self):
        result = handle_request(json.dumps({"request_id": "req-1", "query": " cement ", "top_n": 3}), self.retriever)
        self.assertEqual(result["request_id"], "req-1")
        self.assertEqual(result["results"][0]["query"], "cement")
        self.assertEqual(result["latency_seconds"], 0.1235)

    def test_invalid_top_n_returns_correlated_error(self):
        result = handle_request(json.dumps({"request_id": "req-2", "query": "cement", "top_n": 0}), self.retriever)
        self.assertEqual(result["request_id"], "req-2")
        self.assertIn("top_n", result["error"])

    def test_invalid_json_does_not_reuse_previous_request_id(self):
        result = handle_request("{invalid", self.retriever)
        self.assertIsNone(result["request_id"])
        self.assertIn("JSON", result["error"])

    def test_non_object_request_is_rejected(self):
        result = handle_request("[]", self.retriever)
        self.assertIsNone(result["request_id"])
        self.assertIn("JSON object", result["error"])


if __name__ == "__main__":
    unittest.main()
