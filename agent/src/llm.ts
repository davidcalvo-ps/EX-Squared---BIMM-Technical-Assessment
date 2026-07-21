import Anthropic from "@anthropic-ai/sdk";
import OpenAI from "openai";
import { createHash } from "node:crypto";

export interface LlmMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface TokenUsage {
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  calls: number;
  cacheHits: number;
}

export interface LlmClient {
  complete(messages: LlmMessage[]): Promise<string>;
  getUsage(): TokenUsage;
  estimateCostUsd(): number;
}

const OPENAI_INPUT_PER_M = 2.5;
const OPENAI_OUTPUT_PER_M = 10;
const ANTHROPIC_INPUT_PER_M = 3;
const ANTHROPIC_OUTPUT_PER_M = 15;

function emptyUsage(): TokenUsage {
  return {
    promptTokens: 0,
    completionTokens: 0,
    totalTokens: 0,
    calls: 0,
    cacheHits: 0,
  };
}

function cacheKey(messages: LlmMessage[]): string {
  return createHash("sha256").update(JSON.stringify(messages)).digest("hex");
}

export function createLlmClient(
  provider: "openai" | "anthropic",
  model?: string
): LlmClient {
  const usage = emptyUsage();
  const cache = new Map<string, string>();

  const record = (prompt: number, completion: number) => {
    usage.promptTokens += prompt;
    usage.completionTokens += completion;
    usage.totalTokens += prompt + completion;
    usage.calls += 1;
  };

  const withCache = async (
    messages: LlmMessage[],
    invoke: () => Promise<string>
  ): Promise<string> => {
    const key = cacheKey(messages);
    const hit = cache.get(key);
    if (hit !== undefined) {
      usage.cacheHits += 1;
      return hit;
    }
    const text = await invoke();
    cache.set(key, text);
    return text;
  };

  if (provider === "anthropic") {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) throw new Error("ANTHROPIC_API_KEY is required");
    const client = new Anthropic({ apiKey });
    const anthropicModel = model ?? "claude-sonnet-4-20250514";

    return {
      async complete(messages) {
        return withCache(messages, async () => {
          const system = messages.find((m) => m.role === "system")?.content ?? "";
          const chatMessages = messages
            .filter((m) => m.role !== "system")
            .map((m) => ({
              role: m.role as "user" | "assistant",
              content: m.content,
            }));

          let lastError: unknown;
          for (let attempt = 0; attempt < 3; attempt++) {
            try {
              const response = await client.messages.create({
                model: anthropicModel,
                max_tokens: 8192,
                system,
                messages: chatMessages,
              });

              record(
                response.usage?.input_tokens ?? 0,
                response.usage?.output_tokens ?? 0
              );

              return response.content
                .filter((block) => block.type === "text")
                .map((block) => (block as { text: string }).text)
                .join("\n");
            } catch (err) {
              lastError = err;
              await sleep(500 * 2 ** attempt);
            }
          }
          throw lastError instanceof Error
            ? lastError
            : new Error(String(lastError));
        });
      },
      getUsage: () => ({ ...usage }),
      estimateCostUsd: () =>
        (usage.promptTokens / 1_000_000) * ANTHROPIC_INPUT_PER_M +
        (usage.completionTokens / 1_000_000) * ANTHROPIC_OUTPUT_PER_M,
    };
  }

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new Error("OPENAI_API_KEY is required");
  const client = new OpenAI({ apiKey });
  const openaiModel = model ?? "gpt-4o";

  return {
    async complete(messages) {
      return withCache(messages, async () => {
        let lastError: unknown;
        for (let attempt = 0; attempt < 3; attempt++) {
          try {
            const response = await client.chat.completions.create({
              model: openaiModel,
              messages: messages.map((m) => ({
                role: m.role,
                content: m.content,
              })),
              temperature: 0.2,
            });

            record(
              response.usage?.prompt_tokens ?? 0,
              response.usage?.completion_tokens ?? 0
            );

            return response.choices[0]?.message?.content ?? "";
          } catch (err) {
            lastError = err;
            await sleep(500 * 2 ** attempt);
          }
        }
        throw lastError instanceof Error
          ? lastError
          : new Error(String(lastError));
      });
    },
    getUsage: () => ({ ...usage }),
    estimateCostUsd: () =>
      (usage.promptTokens / 1_000_000) * OPENAI_INPUT_PER_M +
      (usage.completionTokens / 1_000_000) * OPENAI_OUTPUT_PER_M,
  };
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function extractJson<T>(raw: string): T {
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/);
  const candidate = fenced?.[1]?.trim() ?? raw.trim();
  const start = candidate.indexOf("{");
  const end = candidate.lastIndexOf("}");
  if (start === -1 || end === -1) {
    throw new Error("LLM response did not contain JSON object");
  }
  return JSON.parse(candidate.slice(start, end + 1)) as T;
}

export function formatUsageReport(client: LlmClient): string {
  const u = client.getUsage();
  const cost = client.estimateCostUsd();
  return [
    `LLM calls: ${u.calls} (cache hits: ${u.cacheHits})`,
    `Tokens: ${u.totalTokens.toLocaleString()} total (${u.promptTokens.toLocaleString()} in / ${u.completionTokens.toLocaleString()} out)`,
    `Est. cost: $${cost.toFixed(4)}`,
  ].join("\n");
}
