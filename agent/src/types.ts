import { z } from "zod";

export const TaskSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string(),
  targetFiles: z.array(z.string()),
  dependencies: z.array(z.string()).default([]),
});

export const PlanSchema = z.object({
  tasks: z.array(TaskSchema),
});

export const GeneratedFilesSchema = z.object({
  files: z.array(
    z.object({
      path: z.string(),
      content: z.string(),
    })
  ),
});

export type Task = z.infer<typeof TaskSchema>;
export type Plan = z.infer<typeof PlanSchema>;
export type GeneratedFiles = z.infer<typeof GeneratedFilesSchema>;

export interface AgentConfig {
  specPath: string;
  outputDir: string;
  boilerplateRoot: string;
  maxRetries: number;
  provider: "openai" | "anthropic";
  model?: string;
}

export interface ValidationResult {
  success: boolean;
  output: string;
}
