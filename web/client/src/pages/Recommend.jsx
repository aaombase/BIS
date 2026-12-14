import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { fetchStandard, recommend } from "../api/standards";
import StandardModal from "../components/StandardModal";
import "./Recommend.css";

const EXAMPLE_QUERIES = [
  "Requirements for ordinary portland cement 33 grade",
  "Specifications for structural steel in buildings",
  "Standards for pipes and fittings in plumbing",
  "Timber used in construction",
];

export default function Recommend() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQuery = useRef(searchParams.get("q") || "");
  const [query, setQuery] = useState(initialQuery.current);
  const [rewrite, setRewrite] = useState(false);
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [selected, setSelected] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState(null);
  const inputRef = useRef(null);
  const searchController = useRef(null);
  const detailController = useRef(null);

  useEffect(() => () => {
    searchController.current?.abort();
    detailController.current?.abort();
  }, []);

  const runSearch = useCallback(async (value, rewriteEnabled = rewrite) => {
    const cleanQuery = value.trim();
    if (!cleanQuery) return;

    searchController.current?.abort();
    const controller = new AbortController();
    searchController.current = controller;
    setLoading(true);
    setError(null);

    try {
      const data = await recommend({
        query: cleanQuery,
        top_n: 5,
        rewrite: rewriteEnabled,
        signal: controller.signal,
      });
      if (!controller.signal.aborted) {
        setResults(data);
        setSearchParams({ q: cleanQuery }, { replace: true });
      }
    } catch (requestError) {
      if (requestError.name !== "AbortError") {
        setError(requestError.message || "Search failed. Please try again.");
      }
    } finally {
      if (searchController.current === controller) {
        searchController.current = null;
        setLoading(false);
      }
    }
  }, [rewrite, setSearchParams]);

  const handleSubmit = (event) => {
    event.preventDefault();
    void runSearch(query);
  };

  const cancelSearch = () => searchController.current?.abort();

  useEffect(() => {
    const initial = initialQuery.current.trim();
    if (!initial) return;
    initialQuery.current = "";
    void runSearch(initial, false);
  }, [runSearch]);

  const openStandard = async (standard) => {
    detailController.current?.abort();
    const controller = new AbortController();
    detailController.current = controller;
    setSelected({ ...standard, key_sections: standard.key_sections || {} });
    setDetailLoading(true);
    setDetailError(null);

    try {
      const fullStandard = await fetchStandard(standard.standard_id, {
        signal: controller.signal,
      });
      if (!controller.signal.aborted) setSelected(fullStandard);
    } catch (requestError) {
      if (requestError.name !== "AbortError") {
        setDetailError("Full standard details could not be loaded. The ranked result is still available.");
      }
    } finally {
      if (detailController.current === controller) {
        detailController.current = null;
        setDetailLoading(false);
      }
    }
  };

  const closeStandard = useCallback(() => {
    detailController.current?.abort();
    detailController.current = null;
    setDetailLoading(false);
    setDetailError(null);
    setSelected(null);
  }, []);

  return (
    <main className="recommend-page">
      <section className="tile tile-dark rec-hero" aria-labelledby="rec-heading">
        <div className="tile-inner tile-center">
          <p className="tile-eyebrow">Hybrid RAG · FAISS + BM25</p>
          <h1 className="hero-display" id="rec-heading">Find the Right Standard</h1>
          <p className="lead">
            Search building-material standards in natural language. Open a source to inspect
            its sections or ask a question grounded in the standard's text.
          </p>
        </div>
      </section>

      <section className="tile tile-parchment" aria-label="RAG recommendation search">
        <div className="tile-inner">
          <form onSubmit={handleSubmit} role="search" aria-label="Recommend standards">
            <div className="rec-search-wrap">
              <SearchIcon />
              <input
                ref={inputRef}
                className="rec-search-input"
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="e.g. What standard covers tensile strength of structural steel?"
                aria-label="Search query"
                maxLength={500}
              />
              {query && !loading && (
                <button
                  type="button"
                  className="rec-clear"
                  onClick={() => {
                    setQuery("");
                    setResults(null);
                    setError(null);
                    setSearchParams({}, { replace: true });
                    inputRef.current?.focus();
                  }}
                  aria-label="Clear search"
                >
                  ✕
                </button>
              )}
            </div>

            <div className="rec-options-row">
              <label className="rewrite-toggle" title="Optional query refinement adds an LLM request">
                <input
                  type="checkbox"
                  checked={rewrite}
                  onChange={(event) => setRewrite(event.target.checked)}
                  disabled={loading}
                />
                <span>Refine query with AI</span>
                <span className="rewrite-hint">Optional · adds an LLM round trip</span>
              </label>
              <div className="rec-actions">
                {loading && (
                  <button className="btn-secondary rec-cancel" type="button" onClick={cancelSearch}>
                    Cancel
                  </button>
                )}
                <button
                  className="btn-primary rec-submit"
                  type="submit"
                  disabled={!query.trim() || loading}
                >
                  {loading ? <><SpinIcon /> Searching…</> : "Find Standards"}
                </button>
              </div>
            </div>
          </form>

          {!results && !loading && (
            <div className="example-queries" aria-label="Example queries">
              <p className="example-label">Try an example:</p>
              <div className="example-chips">
                {EXAMPLE_QUERIES.map((example) => (
                  <button
                    key={example}
                    className="example-chip"
                    type="button"
                    onClick={() => {
                      setQuery(example);
                      inputRef.current?.focus();
                    }}
                  >
                    {example}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {(loading || results || error) && (
        <section
          className="tile tile-light results-section"
          aria-live="polite"
          aria-label="RAG results"
          aria-busy={loading}
        >
          <div className="tile-inner">
            {error && <div className="error-banner" role="alert">{error}</div>}

            {loading && (
              <div className="search-progress" role="status">
                <SpinIcon />
                <span>{results ? "Refreshing ranked results…" : "Searching the standards index…"}</span>
                {results && <span className="search-progress-note">Your previous results remain visible.</span>}
              </div>
            )}

            {results && (
              <>
                <div className="results-header">
                  <div>
                    <h2 className="results-title">
                      {results.standards.length} Standard{results.standards.length !== 1 ? "s" : ""} Found
                    </h2>
                    <p className="results-query">for: <em>{results.query}</em></p>
                  </div>
                  <div className="latency-badge" aria-label="Search timing">
                    <LatencyBadge label="Hybrid search" ms={results.latency?.retrieval_ms ?? 0} />
                    <LatencyBadge label="Total" ms={results.latency?.total_ms ?? 0} bold />
                  </div>
                </div>

                {results.standards.length > 0 ? (
                  <div className="rec-results-list" role="list">
                    {results.standards.map((standard, index) => (
                      <RecommendCard
                        key={standard.standard_id}
                        standard={standard}
                        rank={index + 1}
                        onOpen={() => openStandard(standard)}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="results-empty">
                    <h3>No matching standards found</h3>
                    <p>Try a broader material, test method, property or IS number.</p>
                  </div>
                )}
              </>
            )}
          </div>
        </section>
      )}

      {selected && (
        <StandardModal
          standard={selected}
          loading={detailLoading}
          loadError={detailError}
          onClose={closeStandard}
        />
      )}
    </main>
  );
}

function RecommendCard({ standard, rank, onOpen }) {
  return (
    <article
      className="rec-card"
      role="listitem"
      onClick={onOpen}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onOpen();
        }
      }}
      tabIndex={0}
      aria-label={`Rank ${rank}: ${standard.standard_id}`}
    >
      <div className="rec-card-rank" aria-hidden="true">{rank}</div>
      <div className="rec-card-body">
        <div className="rec-card-meta">
          <span className="card-cat">{standard.category}</span>
          <span className="card-id">{standard.standard_id}</span>
          {standard.matched_section && (
            <span className="rec-card-section">§ {standard.matched_section}</span>
          )}
        </div>
        <h3 className="rec-card-title">{standard.title}</h3>
        {standard.summary && (
          <div className="rec-card-summary" aria-label="Summary from the standard">
            <span className="summary-label">From the standard</span>
            <p className="explanation-text">{standard.summary}</p>
          </div>
        )}
        {standard.keywords?.length > 0 && (
          <div className="card-keywords" aria-label="Keywords">
            {standard.keywords.slice(0, 5).map((keyword) => (
              <span className="keyword-chip" key={keyword}>{keyword}</span>
            ))}
          </div>
        )}
      </div>
      <div className="rec-card-score" aria-label={`Relevance score ${standard.score}`}>
        <span className="score-num">{(Number(standard.score || 0) * 100).toFixed(0)}</span>
        <span className="score-label">score</span>
      </div>
      <span className="rec-card-arrow" aria-hidden="true">→</span>
    </article>
  );
}

function LatencyBadge({ label, ms, bold }) {
  return (
    <div className={`lat-badge${bold ? " lat-badge--bold" : ""}`}>
      <span className="lat-ms">{Math.round(Number(ms) || 0)}ms</span>
      <span className="lat-label">{label}</span>
    </div>
  );
}

function SearchIcon() {
  return (
    <svg className="rec-search-icon" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <circle cx="9" cy="9" r="6.5" stroke="currentColor" strokeWidth="1.6" />
      <path d="M14 14l4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

function SpinIcon() {
  return <span className="spin-icon" aria-hidden="true">⟳</span>;
}
