import type { Bindings } from "../env";

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

const DEFAULT_WORKERS_MODEL = "@cf/meta/llama-3.1-8b-instruct-fast";

export async function runChat(env: Bindings, messages: ChatMessage[]): Promise<string> {
  return env.AI_PROVIDER === "ollama" ? runOllama(env, messages) : runWorkersAi(env, messages);
}

async function runOllama(env: Bindings, messages: ChatMessage[]): Promise<string> {
  // 用 127.0.0.1 而不是 localhost：後者可能先解析成 IPv6，而 Ollama 預設只聽 IPv4
  const base = (env.OLLAMA_URL || "http://127.0.0.1:11434").replace(/\/$/, "");
  const res = await fetch(`${base}/api/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: env.OLLAMA_MODEL || "qwen2.5:7b",
      messages,
      stream: false,
      // 我們的知識庫放在 prompt 裡，預設的 context 長度可能不夠，會被悄悄截斷
      options: { temperature: 0.3, num_predict: 400, num_ctx: 8192 },
    }),
    signal: AbortSignal.timeout(90_000), // 第一次呼叫要載入模型，可能很慢
  });
  if (!res.ok) throw new Error(`Ollama HTTP ${res.status}: ${await res.text()}`);

  const data = (await res.json()) as { message?: { content?: unknown } };
  return typeof data.message?.content === "string" ? data.message.content.trim() : "";
}

async function runWorkersAi(env: Bindings, messages: ChatMessage[]): Promise<string> {
  if (!env.AI) throw new Error("AI binding is not configured");

  const out = (await env.AI.run(env.AI_MODEL || DEFAULT_WORKERS_MODEL, {
    messages,
    max_tokens: 550,
    temperature: 0.3,
  })) as { response?: unknown; choices?: { message?: { content?: unknown } }[] } | null;

  const text = out?.response ?? out?.choices?.[0]?.message?.content;
  return typeof text === "string" ? text.trim() : "";
}