import { readFile } from "node:fs/promises";
import type { LlmClient } from "./llm.js";
import { extractJson } from "./llm.js";
import { PLANNER_SYSTEM, PLANNER_USER } from "./prompts.js";
import { PlanSchema, type Plan, type Task } from "./types.js";
import { readBoilerplateContext } from "./tools.js";

export async function loadSpec(specPath: string): Promise<string> {
  return readFile(specPath, "utf-8");
}

export async function createPlan(
  llm: LlmClient,
  spec: string,
  boilerplateRoot: string
): Promise<Task[]> {
  const boilerplateContext = await readBoilerplateContext(boilerplateRoot);
  const raw = await llm.complete([
    { role: "system", content: PLANNER_SYSTEM },
    { role: "user", content: PLANNER_USER(spec, boilerplateContext) },
  ]);

  const parsed = PlanSchema.parse(extractJson<Plan>(raw));
  return topologicalSort(parsed.tasks);
}

function topologicalSort(tasks: Task[]): Task[] {
  const byId = new Map(tasks.map((t) => [t.id, t]));
  const visited = new Set<string>();
  const result: Task[] = [];

  function visit(task: Task) {
    if (visited.has(task.id)) return;
    for (const dep of task.dependencies) {
      const depTask = byId.get(dep);
      if (depTask) visit(depTask);
    }
    visited.add(task.id);
    result.push(task);
  }

  for (const task of tasks) visit(task);
  return result;
}
