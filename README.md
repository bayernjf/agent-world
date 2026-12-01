# Agent World

[![license](https://img.shields.io/badge/license-MIT-green)](LICENSE)
[![node](https://img.shields.io/badge/node-%3E%3D24-339933)](https://nodejs.org)
[![pnpm](https://img.shields.io/badge/package%20manager-pnpm-ffc611)](https://pnpm.io)
[![tests](https://img.shields.io/badge/tests-3891%20passing-2ea44f)](#run-the-checks)

**A visual pipeline platform for AI agents — orchestrate LLMs, tools, and quality
control into production lines that actually finish.**

Chat fails at production work: a marketing asset needs *research → draft →
review → revise*, each step may loop, and someone has to guarantee the output
passes quality bar before it ships. Agent World models that as a **pipeline
graph** you draw on a canvas — agents are nodes, quality gates send work back
for rework, and every run is fully replayable.

```text
source ──▶ agent(draft) ──▶ gate(LLM judge) ──✗──▶ rework back to draft
                                │✓
                                ▼
                          agent(polish) ──▶ sink(final output)
```

![Agent World demo](docs/assets/demo.gif)

*A "write draft" pipeline running end-to-end: topic intake → draft generation → polish → quality gate → finished artifact. The canvas shows live data flow, per-node cost metering, and rework loops.*

## Why it's different

Most agent frameworks treat a run as a black box that either works or doesn't.
This codebase encodes three different bets:

**1. Rework loops are a construct, not an arbitrary cycle.** A critic sending
work back to a builder makes the graph non-acyclic — unschedulable in a naive
engine. Here a gate *owns* a `rework` edge, and the compiler enforces one
invariant: dropping every rework edge must leave a DAG, and each rework edge
must land on an ancestor of its gate. That buys a real execution plan
(topological order + bounded loop body) while work still flows backwards.
Exhausted gates follow an explicit `pass` / `scrap` / `halt` policy — never an
infinite loop. There are also `error` edges: node failure routes to a catch
branch instead of killing the run.

**2. The event stream is the single source of truth.** Every run appends
immutable events (`node.delta`, `gate.verdict`, `tool.result`, …); runtime
state is a pure fold over them. That one decision pays out five times: pause
& resume, disconnect-reconnect (SSE `Last-Event-ID`), time-travel replay on
the canvas, audit, and A/B comparison — all read the same log. `(runId,
nodeId, attempt)` is the primary key, so attempt 1 and attempt 2 of a reworked
node both survive and can be diffed side by side.

**3. Cost and quality are first-class, metered after the fact.** Tokens are
metered per call as the model responds (never charged up front), `budgetUsd`
is a hard ceiling that trips the whole line, and quality is measured two ways:
a runtime gate (LLM-as-judge with score thresholds, brand-term coverage, and
banned-word checks) and a cross-run report (pass rate, avg rework, avg score —
grouped by prompt fingerprint, so you can see whether last week's prompt
change actually helped).

## Feature map

| Area | What's there |
|---|---|
| **Nodes** | 29 types: agent, gate, HTTP (SSRF-guarded), code exec (JS/Python, sandboxed), branch, map, loop, parallel, table, database, file parse, translate, OCR, convert, search, notify, vcs, human approval, subprocess, image/video/audio gen, generic (modality auto-dispatch), compliance, publish, fanout, select, source, sink |
| **Triggers** | Manual, webhook, cron (self-hosted parser), event, batch |
| **Connectors** | Six declarative source connectors — manual, local file (path/glob, text or images), HTTP(S), run-time form, SQL database (sqlite/postgres, read-only), product library — each feeding a structured `data` channel for `${...}` interpolation downstream |
| **Board / UX** | SVG flow canvas **plus an isometric 3D view** and a fleet-level RTS park overview (100+ factories at 60 FPS with InstancedMesh), undo/redo time travel (zundo), minimap, multi-select + marquee, first-load fit-to-screen, **guided onboarding tour** (spotlight step-by-step with extensible tour registry); bilingual UI (中文/English) with a dark/light theme toggle, all over a three-layer design-token system (primitive → semantic → component; color/spacing/radius/shadow/typography/z-index scales) |
| **Operations** | A cross-pipeline operations workbench (RTS flat view, pre-3D): fleet health overview across every line, per-line status, last-run and cost rollups from `/api/operations/overview` |
| **Quality** | LLM-judge gates, score-rework loops, brand/banned terms, output-contract schema validation |
| **Observability** | Live SSE streaming, replay scrubber, per-node cost, eval report (by day / by graph / by prompt fingerprint), CSV export |
| **MCP** | Both directions: consume external MCP servers as tools (operator env config plus per-user self-service for remote http/sse servers in Settings); expose the platform itself as an MCP server (15 tools, stdio + Streamable HTTP, protocol 2026-07-28 with 2025-11-25 / 2024-11-05 fallback, OAuth 2.1 resource metadata) |
| **Sandboxing** | 3-tier code exec: env/cwd isolation → rlimit + Node permission model → bwrap (Linux) / seatbelt (macOS); SSRF guard immune to DNS rebinding |
| **Accounts** | JWT + bcrypt, all resources isolated per user; one-click demo account (no signup, drives the real product under a trial quota, claimable in place to a registered account) |
| **Templates** | 35 built-in pipelines across 11 categories (grouped in the picker, blank canvas pinned first and not counted as a template), with parameterizable fields (URLs, targets, brand terms); product templates pre-select the product-library connector and document/OCR templates pre-select the file connector — users only fill in the concrete target |

## Quick start

Requires **Node >= 24** (for `node:sqlite`) and **pnpm**.

```bash
pnpm install
pnpm dev
```

- Board (web UI): <http://localhost:5173>
- Engine / API: <http://localhost:8791>

### Desktop workstation boundary

Agent World is a **desktop workstation**, not a phone/tablet app. The canvas,
control panel and inspector need at least 1024px of usable width. The web UI
shows an explicit desktop-only notice below 1024px instead of compressing the
three-column workspace into an unusable layout.

### 5-minute first run

1. **Open the board** at <http://localhost:5173> and register an account.
2. **Create a pipeline** — pick a template (e.g. the content rewrite loop) or start blank.
3. **Configure a provider** — settings (⚙️) → paste an API key + base URL for
   any OpenAI-compatible endpoint (OpenAI, Volcengine Ark, vLLM, Ollama, …).
   No key? A deterministic **fake worker** takes over — enough to learn the UI
   and run tests.
4. **Edit the graph** — double-click a node to open the inspector; drag from a
   node's right edge to another's left edge to connect.
5. **Dispatch a run** — watch tokens stream through the pipes; if the gate fails
   the work, it flows back for rework.
6. **Inspect** — click any node for attempts, scores, cost, and artifacts;
   the sink (finished-goods warehouse) renders the final output with images and video inline.

### Run the checks

```bash
pnpm -r test       # 3891 tests: core 346 / server 1478 / mcp-server 71 / web 1996 (2 skipped)
pnpm -r typecheck
pnpm -r build
```

## Architecture

```mermaid
flowchart LR
  web["React board\n(zustand + zundo time travel, SVG canvas)"] <-->|"REST + SSE"| server["Hono server\nauth · compile · persist"]
  server -->|"dispatch"| engine["Execution engine\nevent-sourced, cyclic graphs"]
  engine -->|"worker seam"| worker["routingWorker"]
  worker --> provider["OpenAI-compatible providers\nOpenAI / Ark / vLLM / Ollama / fake"]
  server --> db[("SQLite\nruns · events · costs")]
  server --> mcp["MCP client + server"]
  server --> isolate["Sandboxed code exec\nrlimit / bwrap / seatbelt"]
```

The event stream is the contract between server and board: the engine appends
events, SQLite stores them, the board folds them into UI state — the live view
and the replay scrubber run the same reducer.

```
packages/core     graph schema (zod), compiler, event schema, runtime reducer — zero deps, shared by both sides
packages/server   execution engine, sandbox, HTTP + SSE API, SQLite persistence
packages/mcp-server  the platform as an MCP server (15 tools, 2 transports, 3 protocol revisions)
apps/web          the board: SVG canvas, inspector, timeline, reports
```

## Documentation

The full doc list (every doc, with a one-line description) lives in
[handoff.md](handoff.md) — read it first when resuming. [docs/README.md](docs/README.md)
is the scenario-based navigation map (what to read for which task). Quick pointers:

- [handoff.md](handoff.md) — current state and active work (read first when resuming)
- [docs/examples.md](docs/examples.md) — 33 ready-to-use pipeline templates
- [docs/extending.md](docs/extending.md) — add workers, connectors, skills, triggers, node types
- [docs/design-code-sandbox.md](docs/design-code-sandbox.md) — why the sandbox has 3 tiers
- [docs/design-mcp-server.md](docs/design-mcp-server.md) — MCP server design
- [CHANGELOG.md](CHANGELOG.md) · [CONTRIBUTING.md](CONTRIBUTING.md)

## Deployment

Multi-stage `Dockerfile` (Node 24) builds core + server and runs
`node dist/index.js`; `docker-compose.yml` exposes port 8791 with a persistent
SQLite volume and injects the repository-root `.env` when present (optional).
Set `CORS_ORIGINS` in any hosted deployment; when unset the API only accepts
`http://localhost:5173`, the local-dev default. `MCP_SERVERS` registers operator-level external MCP
tools; end users can also connect their own remote http/sse MCP servers in
Settings (per-user, credentials encrypted at rest), alongside authoring their
own data skill cards (prompt modules, output contracts, judges).

MIT license — see [LICENSE](LICENSE).
