export type Bindings = {
  DB: D1Database;
  BUCKET: R2Bucket;
  AI?: { run(model: string, input: unknown): Promise<unknown> };   // 改成選填
  ALLOWED_ORIGIN: string;
  AI_PROVIDER?: string;     // "workers-ai"（預設）或 "ollama"
  AI_MODEL: string;
  OLLAMA_URL?: string;
  OLLAMA_MODEL?: string;
  TURNSTILE_SECRET: string;
  ADMIN_TOKEN: string;
  IP_SALT: string;
  REPORT_LIMIT_PER_HOUR?: string;
  AI_LIMIT_PER_HOUR?: string;
  AI_LIMIT_PER_DAY?: string;
  LIVE_HUB?: DurableObjectNamespace;
  CWA_API_KEY?: string;
};

export type AppEnv = { Bindings: Bindings };