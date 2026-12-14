"use strict";

const { spawn } = require("child_process");
const { randomUUID } = require("crypto");
const path = require("path");
const readline = require("readline");

const BRIDGE = path.join(__dirname, "../bridge/retrieve.py");
const ROOT = path.join(__dirname, "../../..");
const PYTHON = process.env.PYTHON_BIN || "python";
const BOOT_TIMEOUT_MS = 90_000;
const QUERY_TIMEOUT_MS = 10_000;
const MAX_IN_FLIGHT = 64;

class PythonRetriever {
  constructor() {
    this._proc = null;
    this._rl = null;
    this._ready = false;
    this._error = null;
    this._queue = [];
    this._pending = new Map();
    this._start();
  }

  _start() {
    this._ready = false;
    this._error = null;
    this._proc = spawn(PYTHON, [BRIDGE], {
      cwd: ROOT,
      env: { ...process.env },
      stdio: ["pipe", "pipe", "pipe"],
    });
    this._rl = readline.createInterface({ input: this._proc.stdout, crlfDelay: Infinity });
    this._rl.on("line", (line) => this._onLine(line));
    this._proc.stderr.on("data", (data) => {
      const message = data.toString();
      if (!["Loading cached", "BM25 index", "Loaded ", "Building BM25"].some((part) => message.includes(part))) {
        process.stderr.write("[py] " + message);
      }
    });
    this._proc.on("close", () => {
      this._ready = false;
      this._proc = null;
      this._rl = null;
      this._failAll(new Error("Python retriever stopped unexpectedly."));
    });
    this._proc.on("error", (error) => {
      this._error = error.message;
      this._proc = null;
      this._failAll(new Error(`Retriever spawn failed: ${error.message}`));
    });
  }

  _failAll(error) {
    for (const item of [...this._queue, ...this._pending.values()]) {
      clearTimeout(item.timer);
      item.reject(error);
    }
    this._queue.length = 0;
    this._pending.clear();
  }

  _failItem(item, error) {
    clearTimeout(item.timer);
    const queuedIndex = this._queue.indexOf(item);
    if (queuedIndex !== -1) this._queue.splice(queuedIndex, 1);
    this._pending.delete(item.request_id);
    item.reject(error);
  }

  _onLine(raw) {
    let message;
    try { message = JSON.parse(raw.trim()); } catch { return; }

    if (!this._ready) {
      if (message.ready) {
        this._ready = true;
        for (const item of this._queue.splice(0)) {
          this._pending.set(item.request_id, item);
          this._send(item);
        }
      } else if (message.error) {
        this._error = message.error;
        this._failAll(new Error(message.error));
      }
      return;
    }

    // A timed-out request can still finish in Python. Correlation IDs ensure
    // that its late response can never be delivered to a different caller.
    const item = this._pending.get(message.request_id);
    if (!item) return;
    this._pending.delete(message.request_id);
    clearTimeout(item.timer);

    if (message.error) item.reject(new Error(message.error));
    else item.resolve({
      results: Array.isArray(message.results) ? message.results : [],
      latency_seconds: message.latency_seconds ?? 0,
    });
  }

  _send(item) {
    if (!this._proc || this._proc.killed || !this._proc.stdin.writable) {
      this._failItem(item, new Error("Python retriever is not writable."));
      return;
    }
    this._proc.stdin.write(
      JSON.stringify({ request_id: item.request_id, query: item.query, top_n: item.top_n }) + "\n",
      (error) => { if (error) this._failItem(item, error); }
    );
  }

  retrieve(query, topN = 5) {
    if (!this._proc) this._start();
    return new Promise((resolve, reject) => {
      if (this._error) return reject(new Error(this._error));
      if (this._queue.length + this._pending.size >= MAX_IN_FLIGHT) {
        return reject(new Error("Retriever is busy. Please retry shortly."));
      }

      const timeoutMs = this._ready ? QUERY_TIMEOUT_MS : BOOT_TIMEOUT_MS;
      const item = { request_id: randomUUID(), query, top_n: topN, resolve, reject, timer: null };
      item.timer = setTimeout(() => {
        const queuedIndex = this._queue.indexOf(item);
        if (queuedIndex !== -1) this._queue.splice(queuedIndex, 1);
        this._pending.delete(item.request_id);
        reject(new Error(`Retriever timed out after ${timeoutMs}ms`));
      }, timeoutMs);

      if (this._ready) {
        this._pending.set(item.request_id, item);
        this._send(item);
      } else {
        this._queue.push(item);
      }
    });
  }
}

const retriever = new PythonRetriever();
module.exports = { retrieve: (query, topN) => retriever.retrieve(query, topN) };
