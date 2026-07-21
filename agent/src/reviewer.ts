import { z } from "zod";
import type { LlmClient } from "./llm.js";
import { extractJson } from "./llm.js";
import { REVIEWER_SYSTEM, REVIEWER_USER } from "./prompts.js";
import { GeneratedFilesSchema } from "./types.js";
import {
  listSourceFiles,
  readProjectFile,
  writeProjectFile,
} from "./tools.js";

const ReviewSchema = z.object({
  ok: z.boolean(),
  issues: z.array(z.string()).default([]),
  files: GeneratedFilesSchema.shape.files.default([]),
});

export type ReviewResult = z.infer<typeof ReviewSchema>;

export async function reviewGeneratedApp(
  llm: LlmClient,
  outputDir: string,
  spec: string
): Promise<ReviewResult> {
  const files = await listSourceFiles(outputDir);
  const snapshotParts: string[] = [];
  let chars = 0;

  for (const file of files) {
    const content = await readProjectFile(outputDir, file);
    if (!content) continue;
    const chunk = `--- ${file} ---\n${content}`;
    if (chars + chunk.length > 32_000) break;
    snapshotParts.push(chunk);
    chars += chunk.length;
  }

  const raw = await llm.complete([
    { role: "system", content: REVIEWER_SYSTEM },
    {
      role: "user",
      content: REVIEWER_USER(spec, snapshotParts.join("\n\n")),
    },
  ]);

  const review = ReviewSchema.parse(extractJson(raw));

  if (!review.ok && review.files.length > 0) {
    for (const file of review.files) {
      await writeProjectFile(outputDir, file.path, file.content);
    }
  }

  return review;
}
