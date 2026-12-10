import { Hono } from "hono";
import { and, count, desc, eq, gt } from "drizzle-orm";
import {
  liveChatInputSchema,
  spotCheckinInputSchema,
  type LiveMessageDto,
  type SpotCheckinDto,
  type SpotCheckinSummaryDto,
} from "@kinmen/shared";
import { getDb } from "../db/client";
import { birds, liveMessages, spotCheckins } from "../db/schema";
import { clientIp, sha256Hex } from "../services/ip";
import type { AppEnv } from "../env";

export const communityRoute = new Hono<AppEnv>();

function broadcastHub(
  c: { env: AppEnv["Bindings"]; executionCtx?: { waitUntil(promise: Promise<unknown>): void } },
  payload: unknown
) {
  if (!c.env.LIVE_HUB) return;
  const stub = c.env.LIVE_HUB.get(c.env.LIVE_HUB.idFromName("kinmen-global"));
  c.executionCtx?.waitUntil(
    stub
      .fetch("https://live-hub/broadcast", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
      .catch((e) => console.error("Hub broadcast failed:", e))
  );
}

// ─── 1. 即時鳥況佈告欄 ───
communityRoute.get("/chat", async (c) => {
  const rows = await getDb(c.env.DB)
    .select({
      id: liveMessages.id,
      authorName: liveMessages.authorName,
      message: liveMessages.message,
      birdSlug: liveMessages.birdSlug,
      birdNameZh: liveMessages.birdNameZh,
      locationName: liveMessages.locationName,
      lat: liveMessages.lat,
      lng: liveMessages.lng,
      createdAt: liveMessages.createdAt,
    })
    .from(liveMessages)
    .orderBy(desc(liveMessages.createdAt), desc(liveMessages.id))
    .limit(40);

  c.header("Cache-Control", "no-store");
  return c.json(
    rows.reverse().map((r) => ({ ...r, createdAt: r.createdAt.toISOString() })) satisfies LiveMessageDto[]
  );
});

communityRoute.post("/chat", async (c) => {
  const body = await c.req.json().catch(() => null);
  const parsed = liveChatInputSchema.safeParse(body);
  if (!parsed.success) return c.json({ error: "請輸入 1～150 字的即時鳥況" }, 400);
  const input = parsed.data;

  const db = getDb(c.env.DB);
  const ipHash = await sha256Hex(`${clientIp(c)}:${c.env.IP_SALT}`);
  const [{ n }] = await db
    .select({ n: count() })
    .from(liveMessages)
    .where(and(eq(liveMessages.ipHash, ipHash), gt(liveMessages.createdAt, new Date(Date.now() - 600_000))));
  if (n >= 15) return c.json({ error: "發言太快了，請稍後再試" }, 429);

  let birdNameZh: string | null = null;
  if (input.birdSlug) {
    const b = await db.select({ nameZh: birds.nameZh }).from(birds).where(eq(birds.slug, input.birdSlug)).limit(1);
    if (b[0]) birdNameZh = b[0].nameZh;
  }

  const rows = await db
    .insert(liveMessages)
    .values({
      authorName: input.authorName?.trim() || "匿名鳥友",
      message: input.message,
      birdSlug: input.birdSlug || null,
      birdNameZh,
      locationName: input.locationName || null,
      lat: input.lat ?? null,
      lng: input.lng ?? null,
      ipHash,
    })
    .returning({
      id: liveMessages.id,
      authorName: liveMessages.authorName,
      message: liveMessages.message,
      birdSlug: liveMessages.birdSlug,
      birdNameZh: liveMessages.birdNameZh,
      locationName: liveMessages.locationName,
      lat: liveMessages.lat,
      lng: liveMessages.lng,
      createdAt: liveMessages.createdAt,
    });

  const item: LiveMessageDto = { ...rows[0], createdAt: rows[0].createdAt.toISOString() };
  broadcastHub(c, { type: "chat_message", item });
  return c.json(item, 201);
});

// ─── 2. 鳥點足跡打卡 ───
communityRoute.get("/checkins", async (c) => {
  const rows = await getDb(c.env.DB)
    .select({
      id: spotCheckins.id,
      locationName: spotCheckins.locationName,
      birdSlug: spotCheckins.birdSlug,
      birdNameZh: spotCheckins.birdNameZh,
      nickname: spotCheckins.nickname,
      note: spotCheckins.note,
      createdAt: spotCheckins.createdAt,
    })
    .from(spotCheckins)
    .orderBy(desc(spotCheckins.createdAt), desc(spotCheckins.id))
    .limit(500);

  const weekAgo = Date.now() - 7 * 86_400_000;
  const map = new Map<string, SpotCheckinSummaryDto>();
  for (const r of rows) {
    const existing = map.get(r.locationName);
    const isRecent = r.createdAt.getTime() >= weekAgo;
    if (!existing) {
      map.set(r.locationName, {
        locationName: r.locationName,
        totalCount: 1,
        recent7dCount: isRecent ? 1 : 0,
        latestNickname: r.nickname,
        latestAt: r.createdAt.toISOString(),
      });
    } else {
      existing.totalCount += 1;
      if (isRecent) existing.recent7dCount += 1;
    }
  }

  c.header("Cache-Control", "no-store");
  return c.json({
    summaries: [...map.values()],
    recent: rows.slice(0, 15).map((r) => ({ ...r, createdAt: r.createdAt.toISOString() })) satisfies SpotCheckinDto[],
  });
});

communityRoute.post("/checkins", async (c) => {
  const body = await c.req.json().catch(() => null);
  const parsed = spotCheckinInputSchema.safeParse(body);
  if (!parsed.success) return c.json({ error: "打卡資料不正確" }, 400);
  const input = parsed.data;

  const db = getDb(c.env.DB);
  const ipHash = await sha256Hex(`${clientIp(c)}:${c.env.IP_SALT}`);
  const now = Date.now();

  const [[hour], [dupSpot]] = await Promise.all([
    db
      .select({ n: count() })
      .from(spotCheckins)
      .where(and(eq(spotCheckins.ipHash, ipHash), gt(spotCheckins.createdAt, new Date(now - 3_600_000)))),
    db
      .select({ n: count() })
      .from(spotCheckins)
      .where(
        and(
          eq(spotCheckins.ipHash, ipHash),
          eq(spotCheckins.locationName, input.locationName),
          gt(spotCheckins.createdAt, new Date(now - 15 * 60_000))
        )
      ),
  ]);
  if (dupSpot.n > 0) return c.json({ error: "你剛才已經在這個鳥點打過卡囉！" }, 429);
  if (hour.n >= 10) return c.json({ error: "打卡太頻繁了，請稍後再試" }, 429);

  let birdNameZh: string | null = null;
  if (input.birdSlug) {
    const b = await db.select({ nameZh: birds.nameZh }).from(birds).where(eq(birds.slug, input.birdSlug)).limit(1);
    if (b[0]) birdNameZh = b[0].nameZh;
  }

  const rows = await db
    .insert(spotCheckins)
    .values({
      locationName: input.locationName,
      birdSlug: input.birdSlug || null,
      birdNameZh,
      nickname: input.nickname?.trim() || "匿名鳥友",
      note: input.note?.trim() || null,
      ipHash,
    })
    .returning({
      id: spotCheckins.id,
      locationName: spotCheckins.locationName,
      birdSlug: spotCheckins.birdSlug,
      birdNameZh: spotCheckins.birdNameZh,
      nickname: spotCheckins.nickname,
      note: spotCheckins.note,
      createdAt: spotCheckins.createdAt,
    });

  const item: SpotCheckinDto = { ...rows[0], createdAt: rows[0].createdAt.toISOString() };
  broadcastHub(c, { type: "spot_checkin", item });
  return c.json(item, 201);
});