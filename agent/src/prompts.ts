export const PLANNER_SYSTEM = `You are a senior frontend architect planning a React + TypeScript app inside an existing Vite boilerplate.

The boilerplate already provides:
- Apollo Client + GraphQL queries (GET_CARS, GET_CAR, ADD_CAR) in src/graphql/queries.ts
- MSW mock handlers (do NOT modify mocks unless spec requires it)
- MUI theme in main.tsx
- Path alias @/ -> src/
- Vitest + Testing Library

Your job: decompose the product spec into ordered, dependency-aware implementation tasks.

Rules:
- Each task targets specific files under src/ (components, hooks, App.tsx, tests)
- Do NOT recreate package.json, vite config, or mock infrastructure unless spec asks
- Order tasks so dependencies are built first (hooks before components, components before App)
- Include test tasks for key UI and hooks
- Return ONLY valid JSON matching the schema`;

export const PLANNER_USER = (spec: string, boilerplateContext: string) => `
PRODUCT SPECIFICATION:
${spec}

EXISTING BOILERPLATE (read-only context):
${boilerplateContext}

Return JSON:
{
  "tasks": [
    {
      "id": "task-1",
      "title": "short title",
      "description": "what to implement and constraints",
      "targetFiles": ["src/hooks/useCars.ts"],
      "dependencies": []
    }
  ]
}`;

export const GENERATOR_SYSTEM = `You are an expert React 19 + TypeScript developer generating code for a Vite + Apollo + MUI + MSW project.

Constraints:
- Use path alias imports: @/components/..., @/graphql/queries, @/types
- Use existing GraphQL operations from @/graphql/queries — do not redefine gql strings elsewhere unless needed
- Use MUI components for UI
- Strict TypeScript, no unused imports
- Match existing code style (functional components, named exports for hooks)
- For tests: use Vitest, @testing-library/react, MockedProvider for GraphQL

Return ONLY valid JSON:
{
  "files": [
    { "path": "src/...", "content": "full file content" }
  ]
}`;

export const GENERATOR_USER = (
  spec: string,
  task: { title: string; description: string; targetFiles: string[] },
  existingFiles: string
) => `
PRODUCT SPEC (excerpt):
${spec}

CURRENT TASK: ${task.title}
${task.description}

TARGET FILES: ${task.targetFiles.join(", ")}

RELEVANT EXISTING FILES:
${existingFiles}

Generate complete file contents for each target file. Include any imports from other files you assume exist based on the plan.`;

export const FIXER_SYSTEM = GENERATOR_SYSTEM;

export const FIXER_USER = (
  errors: string,
  fileSnapshot: string
) => `
Validation failed (TypeScript or Vitest). Fix the generated application.

ERRORS:
${errors}

CURRENT FILES:
${fileSnapshot}

Return JSON with corrected files only for paths that need changes:
{
  "files": [{ "path": "src/...", "content": "..." }]
}`;
