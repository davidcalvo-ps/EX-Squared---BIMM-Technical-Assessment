import { cp, mkdir, readFile, readdir, stat, writeFile } from "node:fs/promises";
import { dirname, join, relative, resolve } from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

const EXCLUDED_DIRS = new Set([
  "node_modules",
  "generated-app",
  "agent",
  "specs",
  ".git",
  "dist",
]);

export async function copyBoilerplate(
  sourceRoot: string,
  outputDir: string
): Promise<void> {
  await mkdir(outputDir, { recursive: true });
  const entries = await readdir(sourceRoot, { withFileTypes: true });

  for (const entry of entries) {
    if (EXCLUDED_DIRS.has(entry.name)) continue;
    const src = join(sourceRoot, entry.name);
    const dest = join(outputDir, entry.name);
    await cp(src, dest, { recursive: true, force: true });
  }
}

export async function writeProjectFile(
  outputDir: string,
  relativePath: string,
  content: string
): Promise<void> {
  const fullPath = join(outputDir, relativePath);
  await mkdir(dirname(fullPath), { recursive: true });
  await writeFile(fullPath, content, "utf-8");
}

export async function readProjectFile(
  outputDir: string,
  relativePath: string
): Promise<string | null> {
  try {
    return await readFile(join(outputDir, relativePath), "utf-8");
  } catch {
    return null;
  }
}

export async function listSourceFiles(
  outputDir: string,
  subdir = "src"
): Promise<string[]> {
  const base = join(outputDir, subdir);
  const files: string[] = [];

  async function walk(dir: string) {
    let entries;
    try {
      entries = await readdir(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) {
        await walk(full);
      } else if (/\.(tsx?|jsx?)$/.test(entry.name)) {
        files.push(relative(outputDir, full).replace(/\\/g, "/"));
      }
    }
  }

  await walk(base);
  return files.sort();
}

export async function readBoilerplateContext(
  boilerplateRoot: string
): Promise<string> {
  const contextFiles = [
    "src/types.ts",
    "src/graphql/queries.ts",
    "src/graphql/client.ts",
    "src/mocks/handlers.ts",
    "src/components/Example.tsx",
    "src/App.tsx",
    "package.json",
  ];

  const parts: string[] = [];
  for (const file of contextFiles) {
    const content = await readProjectFile(boilerplateRoot, file);
    if (content) {
      parts.push(`--- ${file} ---\n${content}`);
    }
  }
  return parts.join("\n\n");
}

export async function runValidation(
  outputDir: string,
  command: "typecheck" | "test" | "build"
): Promise<{ success: boolean; output: string }> {
  const npmCmd = process.platform === "win32" ? "npm.cmd" : "npm";
  try {
    const { stdout, stderr } = await execFileAsync(
      npmCmd,
      ["run", command],
      {
        cwd: outputDir,
        env: { ...process.env, CI: "true" },
        maxBuffer: 10 * 1024 * 1024,
      }
    );
    return { success: true, output: `${stdout}\n${stderr}`.trim() };
  } catch (err: unknown) {
    const error = err as { stdout?: string; stderr?: string; message?: string };
    const output = [error.stdout, error.stderr, error.message]
      .filter(Boolean)
      .join("\n");
    return { success: false, output };
  }
}

export async function ensureDependencies(outputDir: string): Promise<void> {
  const npmCmd = process.platform === "win32" ? "npm.cmd" : "npm";
  const lockPath = join(outputDir, "node_modules");
  try {
    await stat(lockPath);
  } catch {
    await execFileAsync(npmCmd, ["install"], {
      cwd: outputDir,
      maxBuffer: 20 * 1024 * 1024,
    });
  }
}
