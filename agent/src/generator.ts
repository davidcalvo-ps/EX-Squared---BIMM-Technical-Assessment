import type { LlmClient } from "./llm.js";
import { extractJson } from "./llm.js";
import { GENERATOR_SYSTEM, GENERATOR_USER } from "./prompts.js";
import {
  GeneratedFilesSchema,
  type GeneratedFiles,
  type Task,
} from "./types.js";
import {
  listSourceFiles,
  readProjectFile,
  writeProjectFile,
} from "./tools.js";

const MAX_CONTEXT_CHARS = 24_000;

async function buildContext(
  outputDir: string,
  task: Task
): Promise<string> {
  const contextParts: string[] = [];
  let charCount = 0;

  const push = (file: string, content: string) => {
    const chunk = `--- ${file} ---\n${content}`;
    if (charCount + chunk.length > MAX_CONTEXT_CHARS) return false;
    contextParts.push(chunk);
    charCount += chunk.length;
    return true;
  };

  for (const file of task.targetFiles) {
    const content = await readProjectFile(outputDir, file);
    if (content && !push(file, content)) break;
  }

  const allSources = await listSourceFiles(outputDir);
  for (const file of allSources) {
    if (task.targetFiles.includes(file)) continue;
    const content = await readProjectFile(outputDir, file);
    if (!content) continue;
    if (!push(file, content)) break;
  }

  return contextParts.join("\n\n") || "(no files yet)";
}

export async function generateTask(
  llm: LlmClient,
  spec: string,
  task: Task,
  outputDir: string
): Promise<string[]> {
  const existingFiles = await buildContext(outputDir, task);

  const raw = await llm.complete([
    { role: "system", content: GENERATOR_SYSTEM },
    {
      role: "user",
      content: GENERATOR_USER(spec, task, existingFiles),
    },
  ]);

  const generated = GeneratedFilesSchema.parse(extractJson<GeneratedFiles>(raw));
  const written: string[] = [];

  for (const file of generated.files) {
    await writeProjectFile(outputDir, file.path, file.content);
    written.push(file.path);
  }

  return written;
}

/** Run independent tasks (no shared unfinished deps) in parallel waves. */
export async function generateTasksInWaves(
  llm: LlmClient,
  spec: string,
  tasks: Task[],
  outputDir: string,
  onTaskStart?: (task: Task) => void,
  onTaskDone?: (task: Task, written: string[]) => void
): Promise<void> {
  const remaining = new Map(tasks.map((t) => [t.id, t]));
  const completed = new Set<string>();

  while (remaining.size > 0) {
    const ready = [...remaining.values()].filter((task) =>
      task.dependencies.every((dep) => completed.has(dep) || !remaining.has(dep))
    );

    if (ready.length === 0) {
      // Cycle or missing deps — fall back to sequential remaining order
      for (const task of remaining.values()) {
        onTaskStart?.(task);
        const written = await generateTask(llm, spec, task, outputDir);
        onTaskDone?.(task, written);
        completed.add(task.id);
        remaining.delete(task.id);
      }
      break;
    }

    await Promise.all(
      ready.map(async (task) => {
        onTaskStart?.(task);
        const written = await generateTask(llm, spec, task, outputDir);
        onTaskDone?.(task, written);
        completed.add(task.id);
        remaining.delete(task.id);
      })
    );
  }
}
