import { resolve } from "node:path";
import { createLlmClient, formatUsageReport } from "./llm.js";
import { createPlan, loadSpec } from "./planner.js";
import { generateTasksInWaves } from "./generator.js";
import { reviewGeneratedApp } from "./reviewer.js";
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

  console.log("\n⚙️  Step 3: Generate code (dependency waves, parallel when safe)...");
  await generateTasksInWaves(
    llm,
    spec,
    tasks,
    outputDir,
    (task) => console.log(`\n   → ${task.title}`),
    (_task, written) => console.log(`     wrote: ${written.join(", ")}`)
  );

  console.log("\n🔎 Step 4: Reviewer pass (secondary LLM)...");
  const review = await reviewGeneratedApp(llm, outputDir, spec);
  if (review.ok) {
    console.log("   → reviewer approved");
  } else {
    console.log(`   → reviewer found ${review.issues.length} issue(s):`);
    for (const issue of review.issues.slice(0, 8)) {
      console.log(`     • ${issue}`);
    }
    if (review.files.length > 0) {
      console.log(`   → applied patches to ${review.files.length} file(s)`);
    }
  }

  console.log("\n✅ Step 5: Self-validate (typecheck + test + build)...");
  let validation = await validateProject(outputDir);

  let attempt = 0;
  while (!validation.success && attempt < config.maxRetries) {
    attempt += 1;
    console.log(
      `\n🔧 Step 5.${attempt}: Fix errors (retry ${attempt}/${config.maxRetries})...`
    );
    console.log(validation.output.slice(0, 500));
    const fixedCount = await attemptFix(llm, outputDir, validation.output);
    console.log(`   → patched ${fixedCount} file(s)`);
    validation = await validateProject(outputDir);
  }

  console.log(`\n📊 Usage\n${formatUsageReport(llm)}`);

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
