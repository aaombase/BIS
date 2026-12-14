"""
Persistent newline-delimited JSON bridge for the BIS hybrid retriever.
Each request and response carries a request_id so Node can correlate results
even when a caller times out while Python is still processing its query.
"""
import json
import os
import sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../.."))


def handle_request(raw_line, retriever):
    request_id = None
    try:
        request = json.loads(raw_line)
        if not isinstance(request, dict):
            raise ValueError("Request must be a JSON object.")
        request_id = request.get("request_id")
        if not isinstance(request_id, str) or not request_id:
            raise ValueError("request_id is required.")
        query = request.get("query")
        if not isinstance(query, str) or not query.strip():
            raise ValueError("query must be a non-empty string.")
        top_n = request.get("top_n", 5)
        if isinstance(top_n, bool) or not isinstance(top_n, int) or not 1 <= top_n <= 10:
            raise ValueError("top_n must be an integer between 1 and 10.")
        results, latency = retriever.retrieve(query.strip(), top_n=top_n)
        return {"request_id": request_id, "results": results, "latency_seconds": round(latency, 4)}
    except Exception as exc:
        return {"request_id": request_id, "error": str(exc)}


def main():
    sys.path.insert(0, os.path.join(ROOT, "src"))
    os.chdir(ROOT)
    import inference

    try:
        _, retriever = inference.load_or_build(force_rebuild=False)
    except Exception as exc:
        print(json.dumps({"error": f"Init failed: {exc}"}), flush=True)
        sys.exit(1)

    print(json.dumps({"ready": True}), flush=True)
    for raw_line in sys.stdin:
        if raw_line.strip():
            print(json.dumps(handle_request(raw_line, retriever)), flush=True)


if __name__ == "__main__":
    main()
