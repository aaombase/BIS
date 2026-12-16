# BIS SP-21 Web Client

React 19 + Vite frontend for searching and exploring Indian building-material standards from BIS SP-21:2005.

The interface includes:
- Home page with corpus statistics and material categories.
- Catalogue search with category filters and pagination.
- Hybrid RAG recommendation search with ranked standards and retrieval timing.
- Full standard details and grounded question answering.
- About and category pages.

The recommendation UI is retrieval-first: results are displayed as soon as FAISS + BM25 retrieval completes. It does not wait for a separate LLM explanation request for every result. AI question answering remains available when a standard is opened.

There is no login, user-account or authentication flow in this app.

## Run locally

Start the Express/Python API first by following [the server setup guide](../server/README.md). Then run:

```bash
npm install
npm run dev
```

Vite normally serves the client at `http://localhost:5173` and proxies `/api` requests to the backend at `http://localhost:5000`.

## Quality checks

```bash
npm run lint
npm run build
```

## Configuration

The API base path is `/api`. For local development, `vite.config.js` proxies that path to the Express server. The Groq API key belongs only in the backend environment file; it is never configured in the browser client.


## Tests

Run the client-side utility tests with `npm test`. Catalogue URL-state parsing and serialization are covered without a browser runtime.
