import Anthropic from "@anthropic-ai/sdk";
import OpenAI from "openai";

export interface LlmMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface LlmClient {
  complete(messages: LlmMessage[]): Promise<string>;
}

export function createLlmClient(
  provider: "openai" | "anthropic",
  model?: string
): LlmClient {
  if (provider === "anthropic") {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) throw new Error("ANTHROPIC_API_KEY is required");
    const client = new Anthropic({ apiKey });
    const anthropicModel = model ?? "claude-sonnet-4-20250514";

    return {
      async complete(messages) {
        const system = messages.find((m) => m.role === "system")?.content ?? "";
        const chatMessages = messages
          .filter((m) => m.role !== "system")
          .map((m) => ({
            role: m.role as "user" | "assistant",
            content: m.content,
          }));

        const response = await client.messages.create({
          model: anthropicModel,
          max_tokens: 8192,
          system,
          messages: chatMessages,
        });

        const text = response.content
          .filter((block) => block.type === "text")
          .map((block) => block.text)
          .join("\n");
        return text;
      },
    };
  }

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new Error("OPENAI_API_KEY is required");
  const client = new OpenAI({ apiKey });
  const openaiModel = model ?? "gpt-4o";

  return {
    async complete(messages) {
      const response = await client.chat.completions.create({
        model: openaiModel,
        messages: messages.map((m) => ({
          role: m.role,
          content: m.content,
        })),
        temperature: 0.2,
      });
      return response.choices[0]?.message?.content ?? "";
    },
  };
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
