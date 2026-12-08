import { Hono } from "hono";
import { and, asc, count, desc, eq, gt } from "drizzle-orm";
import { reportCommentInputSchema, reportInputSchema, type ReportCommentDto, type ReportDto } from "@kinmen/shared";
import { getDb } from "../db/client";
import { birds, reportComments, reportLikes, userReports } from "../db/schema";
import { clientIp, sha256Hex } from "../services/ip";
import { verifyTurnstile } from "../services/turnstile";
import type { AppEnv } from "../env";

export const reportsRoute = new Hono<AppEnv>();

const MAX_PHOTO_BYTES = 5 * 1024 * 1024;

const ascii = (b: Uint8Array, from: number, to: number) => String.fromCharCode(...b.subarray(from, to));

/** 看檔案開頭的位元組判斷真實格式，不信任瀏覽器傳來的副檔名或 Content-Type */
function sniffImage(b: Uint8Array): { ext: string; type: string } | null {
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { ext: "jpg", type: "image/jpeg" };
  if (b.length > 4 && b[0] === 0x89 && ascii(b, 1, 4) === "PNG") return { ext: "png", type: "image/png" };
  if (b.length > 12 && ascii(b, 0, 4) === "RIFF" && ascii(b, 8, 12) === "WEBP") return { ext: "webp", type: "image/webp" };
  return null;
}

// 公開：只回傳已審核通過的回報
reportsRoute.get("/", async (c) => {
  const slug = c.req.query("bird");
  const db = getDb(c.env.DB);
  const [rows, likeRows, commentRows] = await Promise.all([
      db
        .select({
          id: userReports.id,
          birdSlug: birds.slug,
          nameZh: birds.nameZh,
          lat: userReports.lat,
          lng: userReports.lng,
          observedAt: userReports.observedAt,
          count: userReports.count,
          observerName: userReports.observerName,
          notes: userReports.notes,
          photoKey: userReports.photoKey,
        })
        .from(userReports)
        .innerJoin(birds, eq(userReports.birdId, birds.id))
        .where(and(eq(userReports.status, "approved"), slug ? eq(birds.slug, slug) : undefined))
        .orderBy(desc(userReports.observedAt))
        .limit(500),
      db.select({ reportId: reportLikes.reportId, n: count() }).from(reportLikes).groupBy(reportLikes.reportId),
      db.select({ reportId: reportComments.reportId, n: count() }).from(reportComments).groupBy(reportComments.reportId),
    ]);
  
  const likesMap = new Map(likeRows.map((x) => [x.reportId, x.n]));
  const commentsMap = new Map(commentRows.map((x) => [x.reportId, x.n]));
  c.header("Cache-Control", "no-store");
  return c.json(
    rows.map((r) => ({
      ...r,
      observedAt: r.observedAt.toISOString(),
      likeCount: likesMap.get(r.id) ?? 0,
      commentCount: commentsMap.get(r.id) ?? 0,
    })) satisfies ReportDto[]
  );
});

// 提交回報：驗證輸入與照片 → Turnstile → 頻率限制 → 寫入（pending）
reportsRoute.post("/", async (c) => {
  if (Number(c.req.header("Content-Length") ?? 0) > MAX_PHOTO_BYTES + 100 * 1024) {
    return c.json({ error: "上傳內容過大（照片上限 5 MB）" }, 413);
  }

  let raw: unknown;
  let photo: File | null = null;
  try {
    if ((c.req.header("Content-Type") ?? "").includes("multipart/form-data")) {
      const form = await c.req.formData();
      const data = form.get("data");
      if (typeof data !== "string") return c.json({ error: "請求格式錯誤" }, 400);
      raw = JSON.parse(data);
      const p = form.get("photo");
      if (p && typeof p !== "string" && p.size > 0) photo = p;
    } else {
      raw = await c.req.json();
    }
  } catch {
    return c.json({ error: "請求格式錯誤" }, 400);
  }

  const parsed = reportInputSchema.safeParse(raw);
  if (!parsed.success) {
    return c.json({ error: "輸入資料不正確", fields: parsed.error.issues.map((i) => String(i.path[0])) }, 400);
  }
  const input = parsed.data;

  const observed = new Date(input.observedAt).getTime();
  const now = Date.now();
  if (observed > now + 5 * 60_000) return c.json({ error: "觀察時間不能在未來", fields: ["observedAt"] }, 400);
  if (observed < now - 365 * 86_400_000) return c.json({ error: "觀察時間超過一年，無法回報", fields: ["observedAt"] }, 400);

  // 照片檢查放在 Turnstile 之前：失敗時不會浪費掉一次性的驗證 token
  let photoBytes: Uint8Array | null = null;
  let photoKind: { ext: string; type: string } | null = null;
  if (photo) {
    if (photo.size > MAX_PHOTO_BYTES) return c.json({ error: "照片超過 5 MB", fields: ["photo"] }, 413);
    photoBytes = new Uint8Array(await photo.arrayBuffer());
    photoKind = sniffImage(photoBytes);
    if (!photoKind) return c.json({ error: "只接受 JPG、PNG、WebP 圖片", fields: ["photo"] }, 400);
  }

  const ip = clientIp(c);
  const human = await verifyTurnstile(c.env.TURNSTILE_SECRET, input.turnstileToken, ip === "unknown" ? undefined : ip);
  if (!human) return c.json({ error: "人機驗證失敗，請重試" }, 403);

  const db = getDb(c.env.DB);
  const ipHash = await sha256Hex(`${ip}:${c.env.IP_SALT}`);

  const limit = Number(c.env.REPORT_LIMIT_PER_HOUR ?? 5) || 5;
  const since = new Date(now - 3_600_000);
  const [{ n }] = await db
    .select({ n: count() })
    .from(userReports)
    .where(and(eq(userReports.ipHash, ipHash), gt(userReports.createdAt, since)));
  if (n >= limit) return c.json({ error: "回報次數過多，請一小時後再試" }, 429);

  const bird = await db.select({ id: birds.id }).from(birds).where(eq(birds.slug, input.birdSlug)).limit(1);
  if (bird.length === 0) return c.json({ error: "找不到這個鳥種", fields: ["birdSlug"] }, 404);

  let photoKey: string | null = null;
  if (photoBytes && photoKind) {
    photoKey = `reports/${crypto.randomUUID()}.${photoKind.ext}`;
    await c.env.BUCKET.put(photoKey, photoBytes, { httpMetadata: { contentType: photoKind.type } });
  }

  let id: number;
  try {
    const rows = await db
      .insert(userReports)
      .values({
        birdId: bird[0].id,
        lat: input.lat,
        lng: input.lng,
        observedAt: new Date(input.observedAt),
        count: input.count,
        observerName: input.observerName || null,
        notes: input.notes || null,
        photoKey,
        status: "pending",
        ipHash,
      })
      .returning({ id: userReports.id });
    id = rows[0].id;
  } catch (err) {
    if (photoKey) await c.env.BUCKET.delete(photoKey).catch(() => {}); // 寫入失敗就不留孤兒檔案
    throw err;
  }

  return c.json({ id, status: "pending" }, 201);
});

// 切換按讚（同一 IP 雜湊對同一筆回報點一下按讚、再點一下收回）
reportsRoute.post("/:id/like", async (c) => {
  const id = Number(c.req.param("id"));
  if (!Number.isInteger(id) || id <= 0) return c.json({ error: "無效的回報編號" }, 400);

  const db = getDb(c.env.DB);
  const target = await db
    .select({ id: userReports.id })
    .from(userReports)
    .where(and(eq(userReports.id, id), eq(userReports.status, "approved")))
    .limit(1);
  if (target.length === 0) return c.json({ error: "找不到這筆回報" }, 404);

  const ipHash = await sha256Hex(`${clientIp(c)}:${c.env.IP_SALT}`);
  const existing = await db
    .select({ reportId: reportLikes.reportId })
    .from(reportLikes)
    .where(and(eq(reportLikes.reportId, id), eq(reportLikes.ipHash, ipHash)))
    .limit(1);

  let liked: boolean;
  if (existing.length > 0) {
    await db.delete(reportLikes).where(and(eq(reportLikes.reportId, id), eq(reportLikes.ipHash, ipHash)));
    liked = false;
  } else {
    await db.insert(reportLikes).values({ reportId: id, ipHash });
    liked = true;
  }

  const [{ n }] = await db.select({ n: count() }).from(reportLikes).where(eq(reportLikes.reportId, id));
  return c.json({ reportId: id, liked, likeCount: n });
});

// 讀取某筆回報的所有評論與回覆
reportsRoute.get("/:id/comments", async (c) => {
  const id = Number(c.req.param("id"));
  if (!Number.isInteger(id) || id <= 0) return c.json({ error: "無效的回報編號" }, 400);

  const db = getDb(c.env.DB);
  const target = await db
    .select({ id: userReports.id })
    .from(userReports)
    .where(and(eq(userReports.id, id), eq(userReports.status, "approved")))
    .limit(1);
  if (target.length === 0) return c.json({ error: "找不到這筆回報" }, 404);

  const rows = await db
    .select({
      id: reportComments.id,
      reportId: reportComments.reportId,
      parentId: reportComments.parentId,
      authorName: reportComments.authorName,
      content: reportComments.content,
      createdAt: reportComments.createdAt,
    })
    .from(reportComments)
    .where(eq(reportComments.reportId, id))
    .orderBy(asc(reportComments.createdAt), asc(reportComments.id));

  c.header("Cache-Control", "no-store");
  return c.json(
    rows.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() })) satisfies ReportCommentDto[]
  );
});

// 新增評論或回覆
reportsRoute.post("/:id/comments", async (c) => {
  const id = Number(c.req.param("id"));
  if (!Number.isInteger(id) || id <= 0) return c.json({ error: "無效的回報編號" }, 400);

  let raw: unknown;
  try {
    raw = await c.req.json();
  } catch {
    return c.json({ error: "請求格式錯誤" }, 400);
  }

  const parsed = reportCommentInputSchema.safeParse(raw);
  if (!parsed.success) {
    return c.json({ error: "請輸入 1～300 字的留言內容" }, 400);
  }
  const input = parsed.data;

  const db = getDb(c.env.DB);
  const target = await db
    .select({ id: userReports.id })
    .from(userReports)
    .where(and(eq(userReports.id, id), eq(userReports.status, "approved")))
    .limit(1);
  if (target.length === 0) return c.json({ error: "找不到這筆回報" }, 404);

  // 若是回覆，驗證目標留言屬於同一筆回報（若對方原本就是子回覆，歸到同一層主留言下）
  let resolvedParentId: number | null = null;
  if (input.parentId) {
    const p = await db
      .select({ id: reportComments.id, parentId: reportComments.parentId })
      .from(reportComments)
      .where(and(eq(reportComments.id, input.parentId), eq(reportComments.reportId, id)))
      .limit(1);
    if (p.length === 0) return c.json({ error: "找不到要回覆的留言" }, 404);
    resolvedParentId = p[0].parentId ?? p[0].id;
  }

  const ipHash = await sha256Hex(`${clientIp(c)}:${c.env.IP_SALT}`);
  const since = new Date(Date.now() - 3_600_000);
  const [{ n }] = await db
    .select({ n: count() })
    .from(reportComments)
    .where(and(eq(reportComments.ipHash, ipHash), gt(reportComments.createdAt, since)));
  if (n >= 20) return c.json({ error: "留言太頻繁了，請稍後再試" }, 429);

  const rows = await db
    .insert(reportComments)
    .values({
      reportId: id,
      parentId: resolvedParentId,
      authorName: input.authorName?.trim() || "匿名鳥友",
      content: input.content,
      ipHash,
    })
    .returning({
      id: reportComments.id,
      reportId: reportComments.reportId,
      parentId: reportComments.parentId,
      authorName: reportComments.authorName,
      content: reportComments.content,
      createdAt: reportComments.createdAt,
    });

  const row = rows[0];
  return c.json({ ...row, createdAt: row.createdAt.toISOString() } satisfies ReportCommentDto, 201);
});