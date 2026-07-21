import type { LlmClient } from "./llm.js";
import { extractJson } from "./llm.js";
import { FIXER_SYSTEM, FIXER_USER } from "./prompts.js";
import {
  GeneratedFilesSchema,
  type GeneratedFiles,
  type ValidationResult,
} from "./types.js";
import {
  ensureDependencies,
  listSourceFiles,
  readProjectFile,
  runValidation,
  writeProjectFile,
} from "./tools.js";

export async function validateProject(
  outputDir: string
): Promise<ValidationResult> {
  await ensureDependencies(outputDir);

  const typecheck = await runValidation(outputDir, "typecheck");
  if (!typecheck.success) {
    return { success: false, output: `TYPECHECK FAILED:\n${typecheck.output}` };
  }

  const tests = await runValidation(outputDir, "test");
  if (!tests.success) {
    return { success: false, output: `TESTS FAILED:\n${tests.output}` };
  }

  const build = await runValidation(outputDir, "build");
  if (!build.success) {
    return { success: false, output: `BUILD FAILED:\n${build.output}` };
  }

  return {
    success: true,
    output: `Typecheck, tests, and build passed.\n${tests.output}`,
  };
}

export async function attemptFix(
  llm: LlmClient,
  outputDir: string,
  errors: string
): Promise<number> {
  const files = await listSourceFiles(outputDir);
  const snapshotParts: string[] = [];
  let chars = 0;

  for (const file of files) {
    const content = await readProjectFile(outputDir, file);
    if (!content) continue;
    const chunk = `--- ${file} ---\n${content}`;
    if (chars + chunk.length > 30_000) break;
    snapshotParts.push(chunk);
    chars += chunk.length;
  }

  const raw = await llm.complete([
    { role: "system", content: FIXER_SYSTEM },
    { role: "user", content: FIXER_USER(errors, snapshotParts.join("\n\n")) },
  ]);

  const fixed = GeneratedFilesSchema.parse(extractJson<GeneratedFiles>(raw));
  for (const file of fixed.files) {
    await writeProjectFile(outputDir, file.path, file.content);
  }
  return fixed.files.length;
}
