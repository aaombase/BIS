# BIS SP-21 — Hybrid RAG for Indian Building-Material Standards

Search and explore building-material standards from **BIS Special Publication 21 (SP-21:2005)** using natural-language queries. The project combines dense vector retrieval (Sentence Transformers + FAISS) with sparse BM25 retrieval, then ranks the merged candidates and presents the source standard, matched section and supporting metadata.

This is a retrieval-first RAG application: search returns the ranked standards and their stored summaries. The optional Groq integration is used for query refinement and grounded question answering when requested. There is no login, user-account or authentication workflow in this project.

## What it does

- Searches the parsed SP-21 corpus by standard number, title, material, category or natural-language intent.
- Uses **hybrid retrieval**: dense semantic similarity and sparse BM25 keyword matching.
- Fuses and re-ranks candidates, then returns unique standards rather than duplicate chunks.
- Opens full standard records with structured sections and lets users ask grounded questions about a standard.
- Includes a PDF parsing pipeline, a CLI retrieval/evaluation workflow and a React web interface.

The current processed corpus documented in `PROJECT_STATE.md` contains **573 standards, 1,261 retrieval chunks and 25 material categories**. These counts describe the checked-in SP-21 dataset, not the full BIS catalogue.

## Architecture

```text
BIS SP-21 PDF
    |
    v
src/parse_bis_pdf.py
    |
    +--> data/processed/standards.json
    +--> data/processed/standards_chunks.json
                  |
                  v
       Sentence Transformers
          all-MiniLM-L6-v2
                  |
           +------+------+
           |             |
         FAISS          BM25
           |             |
           +------+------+
                  |
           Hybrid fusion
          + re-ranking
                  |
          Ranked standards
                  |
        Node.js / Express API
                  |
            React + Vite
                  |
       Optional Groq grounded Q&A
```

The Express server starts one persistent Python retrieval process. The Python process loads the embedding model and retrieval indexes once, then accepts newline-delimited JSON requests over stdin/stdout. Request IDs keep responses correlated when a request times out. Repeated query/result-count pairs are held in a bounded in-memory LRU cache for the lifetime of that process.

## Repository layout

| Path | Responsibility |
|---|---|
| `src/parse_bis_pdf.py` | Extracts, cleans, parses and chunks the SP-21 PDF |
| `src/inference.py` | Builds/loads FAISS and BM25 indexes and runs hybrid retrieval |
| `src/retrieval_cache.py` | Bounded, thread-safe LRU cache for repeated retrieval requests |
| `data/raw/` | Source document, when supplied locally |
| `data/processed/standards.json` | Structured standard records |
| `data/processed/standards_chunks.json` | RAG chunks and metadata |
| `scripts/eval_script.py` | Hit-rate, MRR and latency evaluation |
| `web/server/` | Express API, Groq services and Python bridge |
| `web/client/` | React/Vite search and standards UI |
| `PROJECT_STATE.md` | Detailed parser, corpus, evaluation and known-limitations notes |

## Requirements

- Node.js **22.12 or newer** (recommended for the current Vite toolchain).
- Python **3.10 or newer**.
- The processed files `data/processed/standards.json` and `data/processed/standards_chunks.json`.
- Internet access on first model load if `all-MiniLM-L6-v2` is not already cached.
- A Groq API key is optional for retrieval. It is needed for AI query rewriting and grounded AI answers.

## Run locally

### 1. Create and activate the Python environment

Run these commands from the repository root.

**Linux / macOS / WSL**

```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install --upgrade pip
python -m pip install -r web/server/requirements.txt
```

**Windows PowerShell**

```powershell
py -3 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
python -m pip install -r web/server/requirements.txt
```

The root `requirements.txt` is for the PDF parser (`PyMuPDF`). Install it only when you need to run the parser:

```bash
python -m pip install -r requirements.txt
```

### 2. Configure and start the API

In a terminal with the Python environment activated:

```bash
cd web/server
npm install
```

Copy `.env.example` to `.env`. Set `GROQ_API_KEY` only when using optional Groq features. The API defaults to port `5000`.

If the Node process cannot resolve the activated Python environment, set `PYTHON_BIN` in `.env` to the absolute path of the environment's Python executable. Then start the API:

```bash
npm start
```

On first startup, the retriever may download/load the embedding model and load or build its local FAISS/BM25 indexes. Keep this process running while using the web client.

### 3. Start the React client

Open a second terminal:

```bash
cd web/client
npm install
npm run dev
```

Open the local URL printed by Vite (normally `http://localhost:5173`). The Vite development server proxies `/api` requests to `http://localhost:5000`.

## Useful commands

From the repository root:

```bash
# Run one retrieval query (loads/builds the index first)
python src/inference.py --query "Which standard covers 33 grade OPC cement?"

# Force a complete embedding/FAISS index rebuild
python src/inference.py --build

# Evaluate a prepared query set
python src/inference.py --input data/processed/public_test_set.json \
  --output data/processed/retrieval_results.json
python scripts/eval_script.py --results data/processed/retrieval_results.json
```


Use `--top-k 10` when calculating Recall@10; the default retrieval count is five. Batch output carries each query's `expected_standards` into the results file so the evaluator can score the same run without manually joining files.

The evaluator reports:

- **Hit Rate @3** — percentage of queries with at least one expected standard in the first three results.
- **MRR @5** — mean reciprocal rank of the first expected standard within the first five results.
- **Recall @10** — fraction of expected standards retrieved within the first ten results.
- **Precision @5** — fraction of the first five result slots containing an expected standard.
- **Average latency** — mean `latency_seconds` across the evaluated queries.

Each evaluation record must provide a non-empty `expected_standards` array and a `retrieved_standards` array. Missing latency defaults to zero; invalid or negative latency values are rejected.

Backend checks:

```bash
cd web/server
npm test
```

Frontend checks:

```bash
cd web/client
npm run lint
npm run build
```

## API overview

The local API is served from `http://localhost:5000`.

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/standards` | Browse/search the parsed standard catalogue |
| `GET` | `/api/standards/:id` | Fetch one complete standard record |
| `GET` | `/api/categories` | List material categories and counts |
| `GET` | `/api/stats` | Return corpus counts |
| `POST` | `/api/recommend` | Run hybrid RAG retrieval |
| `POST` | `/api/ask` | Ask a question grounded in a retrieved chunk |
| `POST` | `/api/chat` | Ask a question about a standard's stored sections |

Example retrieval request:

```json
{
  "query": "chemical requirements for ordinary Portland cement",
  "top_n": 5,
  "rewrite": false
}
```

The recommendation endpoint returns ranked standards, stored summaries and timing fields. It does not make a separate LLM explanation call for each result. Set `rewrite` to `true` only when you want the optional Groq query-refinement step.

## Performance notes

- The embedding model and indexes are loaded once by the persistent Python process, not once per HTTP request.
- FAISS and BM25 are both used for each uncached query.
- Up to 256 recent query/result-count combinations are cached in memory. A cache hit skips query embedding and the FAISS/BM25 search, but the cache is process-local and clears on restart.
- Recommendation results return without waiting for per-result Groq explanations. Groq remains available for explicit grounded Q&A and optional query rewriting.
- First-run model loading is a cold-start cost. It is separate from warm query latency.

No fixed 10× speedup is claimed: repeated cached queries can be much faster, while unique-query latency depends on the machine, model runtime and retrieval index. Use the evaluation script and API timing fields to measure changes on your own hardware.

## Data and limitations

The application is based on the SP-21:2005 corpus represented in this repository. It is not a live BIS catalogue and does not automatically track later revisions or amendments. Always verify the current applicable edition and official requirements with BIS before using a standard for contractual, design or regulatory decisions.

See [PROJECT_STATE.md](PROJECT_STATE.md) for the parser's known limitations, dataset notes and next improvements.

## License and source material

No separate software license is currently declared in the repository. Check the rights and terms that apply to the source BIS publication and dataset before redistribution or commercial use.

### Evaluation input validation

The evaluator requires each record to contain non-empty string standard identifiers in `expected_standards` and string identifiers in `retrieved_standards`. Identifier comparison ignores case and all whitespace. `latency_seconds` must be a finite, non-negative number (or may be omitted to default to zero); booleans, NaN and infinity are rejected.
