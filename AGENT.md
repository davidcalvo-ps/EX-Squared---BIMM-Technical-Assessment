# Agentic Code Generation Workflow

This document describes the **codegen agent** (`agent/`) — the primary deliverable for the take-home challenge.

## Quick start

```bash
# 1. Install boilerplate + agent dependencies
npm install
cd agent && npm install && cd ..

# 2. Configure API key (copy from repo root)
cp .env.example .env
# Set OPENAI_API_KEY or ANTHROPIC_API_KEY

# 3. Run the agent (primary sample spec)
cd agent
npm run dev -- --spec ../specs/car-inventory.spec.txt --output ../generated-app-run --provider openai

# 3b. Generalization check (slightly different spec — title, no year filter)
npm run dev -- --spec ../specs/car-inventory-variant.spec.txt --output ../generated-app-variant --provider openai

# 4. Run the generated app
cd ../generated-app-run
npm install
npm run dev
```

A **pre-built sample output** is in `generated-app/` (no API key required to review).

## Architecture

```mermaid
flowchart TD
  A[CLI: spec file] --> B[Copy boilerplate]
  B --> C[Planner LLM]
  C --> D[Ordered tasks]
  D --> E[Generator LLM — parallel waves]
  E --> F[Write files]
  F --> G[Reviewer LLM]
  G --> H{typecheck + vitest + build}
  H -->|pass| I[Done + usage report]
  H -->|fail| J[Fixer LLM]
  J --> H
```

| Step | Module | Responsibility |
|------|--------|----------------|
| Copy | `tools.ts` | Copies repo boilerplate excluding `agent/`, `generated-app/`, `specs/` |
| Plan | `planner.ts` | LLM decomposes **the given spec** → JSON task list; topological sort by dependencies |
| Generate | `generator.ts` | Dependency waves: independent tasks run in parallel; each call gets prior file context |
| Review | `reviewer.ts` | Secondary LLM pass against the spec; may patch files before shell validation |
| Validate | `validator.ts` | `npm run typecheck` + `npm run test` + `npm run build` |
| Fix | `validator.ts` | Dedicated fixer persona; retries up to `--max-retries` (default 2) |
| Metering | `llm.ts` | Token usage, cache hits, estimated USD cost; exponential backoff on API errors |

### Design decisions

- **Plain TypeScript loop** instead of LangGraph/CrewAI — keeps the agent auditable and easy to run without extra services.
- **Role separation** — Planner, Generator, Reviewer, and Fixer use distinct system prompts (not one mega-prompt).
- **Spec-driven generation** — product behavior comes from the input spec file, not hardcoded Car Inventory UI in prompts. A variant spec (`car-inventory-variant.spec.txt`) is included to demonstrate generalization.
- **Task-per-LLM-call** — avoids one giant prompt; each step gets relevant file context (capped ~24k chars), including previously generated sources.
- **Zod schemas** — planner, generator, and reviewer outputs are parsed and validated.
- **Shell validation + LLM review** — Vitest/tsc/build catch runtime/type issues; the reviewer catches spec gaps earlier.
- **In-run response cache** — identical message payloads reuse prior LLM responses within a single run.
- **Parallel generation** — tasks whose dependencies are satisfied run concurrently in waves.

### LLM choice

Default provider is **OpenAI (`gpt-4o`)** via `OPENAI_API_KEY`. **Anthropic** (`claude-sonnet-4-20250514`) is supported with `--provider anthropic`.

Reason: OpenAI’s JSON adherence and wide availability; Anthropic as a drop-in for reviewers who prefer Claude.

### Approximate cost per run

Printed at the end of every run from live token usage. Rough guide:

| Provider | Typical work | Est. tokens | Est. cost |
|----------|--------------|-------------|-----------|
| GPT-4o | ~8–12 tasks + review + 0–2 fix rounds | ~100k–180k | ~$0.50–$1.50 |
| Claude Sonnet | same | similar | ~$0.60–$1.80 |

Actual cost depends on spec length, parallel waves, and retry count.

### What worked well

- Separating **plan / generate / review / fix** improved cohesion and recovery.
- Feeding **boilerplate + prior generated files** reduced invalid imports.
- **Vitest + typecheck + build** in the loop catches Apollo/MUI and compile mistakes.
- A **variant spec** is a cheap way to prove the agent is not memorizing one prompt.

### What I’d improve with more time

- AST-aware patches instead of full-file rewrites on fix.
- Persistent disk cache across runs keyed by model + prompt hash.
- Stronger merge strategy if parallel tasks touch the same file (currently plans should avoid that).

## Specs

| File | Purpose |
|------|---------|
| `specs/car-inventory.spec.txt` | Full Car Inventory Manager (year filter optional extras) |
| `specs/car-inventory-variant.spec.txt` | “Fleet Viewer” — no year filter, different heading, explicit test list |

## Repository layout

```
├── src/                 # Boilerplate (placeholder App — agent overwrites output copy)
├── agent/               # CLI agent source
├── specs/               # Natural-language inputs (primary + variant)
├── generated-app/       # Sample agent output (committed for reviewers)
└── AGENT.md             # This file
```

## Evaluation mapping

| Criterion | How this repo addresses it |
|-----------|----------------------------|
| Task decomposition | `planner.ts` + ordered / waved execution |
| Tool use | FS copy/write, `npm` typecheck/test/build |
| Context management | Per-task file context caps + prior sources |
| Error recovery | Fix loop with compiler/test/build output |
| Prompt design | Role-specific prompts + JSON schema + few-shot plan shape |
| Creativity extras | Parallel waves, in-run cache, token/cost metering, reviewer agent |
