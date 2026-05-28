import type { LlmClient } from "./llm.js";
import { extractJson } from "./llm.js";
import { GENERATOR_SYSTEM, GENERATOR_USER } from "./prompts.js";
import {
  GeneratedFilesSchema,
  type GeneratedFiles,
  type Task,
} from "./types.js";
import { readProjectFile, writeProjectFile } from "./tools.js";

const MAX_CONTEXT_CHARS = 24_000;

export async function generateTask(
  llm: LlmClient,
  spec: string,
  task: Task,
  outputDir: string
): Promise<string[]> {
  const contextParts: string[] = [];
  let charCount = 0;

  for (const file of task.targetFiles) {
    const content = await readProjectFile(outputDir, file);
    if (content) {
      const chunk = `--- ${file} ---\n${content}`;
      if (charCount + chunk.length > MAX_CONTEXT_CHARS) break;
      contextParts.push(chunk);
      charCount += chunk.length;
    }
  }

  const raw = await llm.complete([
    { role: "system", content: GENERATOR_SYSTEM },
    {
      role: "user",
      content: GENERATOR_USER(spec, task, contextParts.join("\n\n") || "(no files yet)"),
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
