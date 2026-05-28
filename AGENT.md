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

# 3. Run the agent
cd agent
npm run dev -- --spec ../specs/car-inventory.spec.txt --output ../generated-app-run --provider openai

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
  D --> E[Generator LLM per task]
  E --> F[Write files]
  F --> G{typecheck + vitest}
  G -->|pass| H[Done]
  G -->|fail| I[Fixer LLM]
  I --> G
```

| Step | Module | Responsibility |
|------|--------|----------------|
| Copy | `tools.ts` | Copies repo boilerplate excluding `agent/`, `generated-app/`, `specs/` |
| Plan | `planner.ts` | LLM decomposes spec → JSON task list; topological sort by dependencies |
| Generate | `generator.ts` | One LLM call per task; writes `src/**` files with schema-enforced JSON |
| Validate | `validator.ts` | `npm run typecheck` + `npm run test` |
| Fix | `validator.ts` | On failure, LLM receives errors + file snapshot; retries up to `--max-retries` |

### Design decisions

- **Plain TypeScript loop** instead of LangGraph/CrewAI — keeps the agent auditable in ~400 lines and easy to run without extra services.
- **Task-per-LLM-call** — avoids one giant prompt; each step gets only relevant file context (capped ~24k chars).
- **Zod schemas** — planner and generator outputs are parsed and validated; reduces silent JSON drift.
- **Shell validation** — real `tsc` and Vitest output is fed back to the fixer (not a second “did it look good?” LLM-only check).

### LLM choice

Default provider is **OpenAI (`gpt-4o`)** via `OPENAI_API_KEY`. **Anthropic** (`claude-sonnet-4-20250514`) is supported with `--provider anthropic`.

Reason: OpenAI’s JSON adherence and wide availability; Anthropic as a drop-in for reviewers who prefer Claude.

### Approximate cost per run

| Provider | Typical tasks | Est. tokens | Est. cost |
|----------|---------------|-------------|-----------|
| GPT-4o | 8–12 tasks + 0–2 fix rounds | ~80k–150k | ~$0.40–$1.00 |
| Claude Sonnet | same | similar | ~$0.50–$1.20 |

Actual cost depends on spec length and retry count.

### What worked well

- Separating **plan** vs **generate** improved file cohesion (hooks before components).
- Feeding **boilerplate context** (queries, types, Example.tsx) reduced invalid imports.
- **Vitest in the loop** catches Apollo/MUI integration mistakes.

### What I’d improve with more time

- Parallel generation for independent tasks (with merge conflict handling).
- AST-aware patches instead of full-file rewrites on fix.
- Token/cost logging per step.
- Optional “review” pass (LLM critic) before shell validation.

## Repository layout

```
├── src/                 # Boilerplate (placeholder App — agent overwrites output copy)
├── agent/               # CLI agent source
├── specs/               # Sample natural-language input
├── generated-app/       # Sample agent output (committed for reviewers)
└── AGENT.md             # This file
```

## Evaluation mapping

| Criterion | How this repo addresses it |
|-----------|------------------------------|
| Task decomposition | `planner.ts` + ordered task execution |
| Tool use | FS copy/write, `npm` typecheck/test |
| Context management | Per-task file context caps |
| Error recovery | Fix loop with compiler/test output |
| Prompt design | Structured system prompts + JSON schema |
