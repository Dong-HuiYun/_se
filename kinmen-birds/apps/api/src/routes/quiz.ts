import { Hono } from "hono";
import { and, asc, count, desc, eq, gt } from "drizzle-orm";
import { quizScoreInputSchema, type QuizScoreDto } from "@kinmen/shared";
import { getDb } from "../db/client";
import { quizScores } from "../db/schema";
import { clientIp, sha256Hex } from "../services/ip";
import type { AppEnv } from "../env";

export const quizRoute = new Hono<AppEnv>();

quizRoute.get("/leaderboard", async (c) => {
  const rows = await getDb(c.env.DB)
    .select({
      id: quizScores.id,
      nickname: quizScores.nickname,
      score: quizScores.score,
      total: quizScores.total,
      timeMs: quizScores.timeMs,
      createdAt: quizScores.createdAt,
    })
    .from(quizScores)
    .orderBy(desc(quizScores.score), asc(quizScores.timeMs), desc(quizScores.createdAt))
    .limit(10);

  c.header("Cache-Control", "no-store");
  return c.json(rows.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() })) satisfies QuizScoreDto[]);
});

quizRoute.post("/score", async (c) => {
  let raw: unknown;
  try {
    raw = await c.req.json();
  } catch {
    return c.json({ error: "請求格式錯誤" }, 400);
  }

  const parsed = quizScoreInputSchema.safeParse(raw);
  if (!parsed.success) {
    return c.json({ error: "請填寫 1~20 字的暱稱" }, 400);
  }
  const input = parsed.data;
  if (input.score > input.total) return c.json({ error: "分數不正確" }, 400);

  const db = getDb(c.env.DB);
  const ipHash = await sha256Hex(`${clientIp(c)}:${c.env.IP_SALT}`);
  const since = new Date(Date.now() - 3_600_000);
  const [{ n }] = await db
    .select({ n: count() })
    .from(quizScores)
    .where(and(eq(quizScores.ipHash, ipHash), gt(quizScores.createdAt, since)));
  if (n >= 20) return c.json({ error: "送出次數過多，請稍後再試" }, 429);

  const rows = await db
    .insert(quizScores)
    .values({
      nickname: input.nickname,
      score: input.score,
      total: input.total,
      timeMs: input.timeMs,
      ipHash,
    })
    .returning({
      id: quizScores.id,
      nickname: quizScores.nickname,
      score: quizScores.score,
      total: quizScores.total,
      timeMs: quizScores.timeMs,
      createdAt: quizScores.createdAt,
    });

  const row = rows[0];
  return c.json({ ...row, createdAt: row.createdAt.toISOString() } satisfies QuizScoreDto, 201);
});