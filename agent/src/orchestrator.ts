import { resolve } from "node:path";
import { createLlmClient } from "./llm.js";
import { createPlan, loadSpec } from "./planner.js";
import { generateTask } from "./generator.js";
import { attemptFix, validateProject } from "./validator.js";
import type { AgentConfig } from "./types.js";
import { copyBoilerplate } from "./tools.js";

export async function runAgent(config: AgentConfig): Promise<void> {
  const llm = createLlmClient(config.provider, config.model);
  const spec = await loadSpec(config.specPath);
  const outputDir = resolve(config.outputDir);
  const boilerplateRoot = resolve(config.boilerplateRoot);

  console.log("\n📋 Step 1: Copy boilerplate...");
  await copyBoilerplate(boilerplateRoot, outputDir);
  console.log(`   → ${outputDir}`);

  console.log("\n🧠 Step 2: Plan implementation...");
  const tasks = await createPlan(llm, spec, boilerplateRoot);
  console.log(`   → ${tasks.length} tasks:`);
  for (const t of tasks) {
    console.log(`     • [${t.id}] ${t.title}`);
  }

  console.log("\n⚙️  Step 3: Generate code (task by task)...");
  for (const task of tasks) {
    console.log(`\n   → ${task.title}`);
    const written = await generateTask(llm, spec, task, outputDir);
    console.log(`     wrote: ${written.join(", ")}`);
  }

  console.log("\n✅ Step 4: Self-validate...");
  let validation = await validateProject(outputDir);

  let attempt = 0;
  while (!validation.success && attempt < config.maxRetries) {
    attempt += 1;
    console.log(`\n🔧 Step 4.${attempt}: Fix errors (retry ${attempt}/${config.maxRetries})...`);
    console.log(validation.output.slice(0, 500));
    const fixedCount = await attemptFix(llm, outputDir, validation.output);
    console.log(`   → patched ${fixedCount} file(s)`);
    validation = await validateProject(outputDir);
  }

  if (validation.success) {
    console.log("\n✨ Done! Generated app is ready:");
    console.log(`   cd ${outputDir}`);
    console.log("   npm run dev");
  } else {
    console.error("\n❌ Validation failed after retries:");
    console.error(validation.output);
    process.exitCode = 1;
  }
}
