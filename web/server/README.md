# BIS API and RAG retrieval service

This directory contains the Express API, Groq integration and persistent Python retrieval bridge for the BIS SP-21 RAG application.

For complete architecture and setup instructions, see the repository [README](../../README.md).

## Local setup

1. Use Node.js 22.12+ and Python 3.10+.
2. Create and activate a Python virtual environment from the repository root.
3. Install the retrieval dependencies:

   ```bash
   python -m pip install -r web/server/requirements.txt
   ```

4. From this directory, install Node dependencies:

   ```bash
   npm install
   ```

5. Copy `.env.example` to `.env`. `GROQ_API_KEY` is optional for hybrid search; it enables Groq-backed query rewriting and grounded answers. `PORT` defaults to `5000`. Set `PYTHON_BIN` only when the Python executable cannot be resolved from the Node process environment.
6. Start the API:

   ```bash
   npm start
   ```

The server starts the Python bridge, which loads the model and retrieval indexes once. The processed corpus files must exist under `data/processed/` at the repository root.

## API

- `GET /api/standards` — catalogue search and pagination.
- `GET /api/standards/:id` — complete standard record.
- `GET /api/categories` — categories and counts.
- `GET /api/stats` — corpus statistics.
- `POST /api/recommend` — hybrid FAISS + BM25 retrieval.
- `POST /api/ask` — chunk-grounded question answering.
- `POST /api/chat` — standard-grounded question answering.

The recommendation endpoint is retrieval-first. It returns ranked hits and stored summaries without making an LLM call for every hit. Query rewriting is an explicit optional step. Grounded AI answers remain available through the question-answering endpoints.

This service has no login, user-account or authentication feature.

## Tests

```bash
npm test
```

The command runs Node's built-in test runner and Python's unittest discovery for `test_*.py`.

## Python dependencies

See [requirements.txt](requirements.txt). The embedding model is `all-MiniLM-L6-v2`; FAISS and BM25 indexes are loaded or built by the Python retrieval process.


## Catalogue query validation

`GET /api/standards` accepts optional `q`, `category`, `page` and `limit` query parameters. The API trims text filters, caps search text at 200 characters, category at 100 characters, page at 1,000,000 and page size at 100. Pagination values must be positive decimal integers; malformed values return HTTP 400 instead of producing empty or inconsistent slices. Defaults are page 1 and limit 20.

## Grounded question-answering behavior

Both `POST /api/ask` and `POST /api/chat` require a valid `standard_id`. The server selects a source chunk using question-term overlap within that standard. If the standard does not exist or no chunk is relevant to the question, the API returns HTTP 404 rather than passing an unrelated first chunk (or empty context) to the language model. This is a lexical relevance guard, not a semantic entailment guarantee; users should still verify the cited standard text.
