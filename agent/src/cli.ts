#!/usr/bin/env node
import { config } from "dotenv";
import { Command } from "commander";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { runAgent } from "./orchestrator.js";
import type { AgentConfig } from "./types.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(__dirname, "../..");

config({ path: resolve(repoRoot, ".env") });

const program = new Command();

program
  .name("codegen-agent")
  .description(
    "Agentic workflow: spec → plan → generate → review → validate → fix"
  )
  .requiredOption("-s, --spec <path>", "Path to natural-language spec file")
  .option("-o, --output <path>", "Output directory", "./generated-app")
  .option("-b, --boilerplate <path>", "Boilerplate root", repoRoot)
  .option("--provider <name>", "LLM provider: openai | anthropic", "openai")
  .option("--model <name>", "Override default model")
  .option("--max-retries <n>", "Validation fix retries", "2")
  .action(async (opts) => {
    const provider = opts.provider as "openai" | "anthropic";
    if (provider !== "openai" && provider !== "anthropic") {
      console.error("Provider must be openai or anthropic");
      process.exit(1);
    }

    const agentConfig: AgentConfig = {
      specPath: resolve(opts.spec),
      outputDir: resolve(opts.output),
      boilerplateRoot: resolve(opts.boilerplate),
      maxRetries: parseInt(opts.maxRetries, 10),
      provider,
      model: opts.model,
    };

    console.log("🤖 Codegen Agent");
    console.log(`   spec: ${agentConfig.specPath}`);
    console.log(`   output: ${agentConfig.outputDir}`);
    console.log(`   provider: ${agentConfig.provider}`);
    console.log(`   max-retries: ${agentConfig.maxRetries}`);

    await runAgent(agentConfig);
  });

program.parse();
