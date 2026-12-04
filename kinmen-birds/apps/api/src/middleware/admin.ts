import type { MiddlewareHandler } from "hono";
import type { AppEnv } from "../env";

// 先雜湊成固定長度，再逐位元組比較：不因 token 長度或第一個不同字元的位置而洩漏時間差
async function safeEqual(a: string, b: string): Promise<boolean> {
  const enc = new TextEncoder();
  const [ha, hb] = await Promise.all([
    crypto.subtle.digest("SHA-256", enc.encode(a)),
    crypto.subtle.digest("SHA-256", enc.encode(b)),
  ]);

  const x = new Uint8Array(ha);
  const y = new Uint8Array(hb);
  let diff = x.length ^ y.length;
  for (let i = 0; i < x.length && i < y.length; i++) {
    diff |= x[i] ^ y[i]; // 不提早 return，每個位元組都會比較
  }
  return diff === 0;
}

export const requireAdmin: MiddlewareHandler<AppEnv> = async (c, next) => {
  const expected = c.env.ADMIN_TOKEN;
  const given = c.req.header("Authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  if (!expected || !(await safeEqual(given, expected))) {
    return c.json({ error: "Unauthorized" }, 401);
  }
  await next();
};