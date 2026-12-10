import { Hono } from "hono";
import { and, count, desc, eq, gt, inArray } from "drizzle-orm";
import { ecoAlertInputSchema, type EcoAlertDto } from "@kinmen/shared";
import { getDb } from "../db/client";
import { ecoAlerts } from "../db/schema";
import { clientIp, sha256Hex } from "../services/ip";
import { verifyTurnstile } from "../services/turnstile";
import type { AppEnv } from "../env";

export const ecoRoute = new Hono<AppEnv>();

const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const ascii = (b: Uint8Array, from: number, to: number) => String.fromCharCode(...b.subarray(from, to));

function sniffImage(b: Uint8Array): { ext: string; type: string } | null {
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { ext: "jpg", type: "image/jpeg" };
  if (b.length > 4 && b[0] === 0x89 && ascii(b, 1, 4) === "PNG") return { ext: "png", type: "image/png" };
  if (b.length > 12 && ascii(b, 0, 4) === "RIFF" && ascii(b, 8, 12) === "WEBP") return { ext: "webp", type: "image/webp" };
  return null;
}

// 公開：回傳已通過審核的生態通報（待處理 / 處理中 / 已清除）
ecoRoute.get("/", async (c) => {
  const rows = await getDb(c.env.DB)
    .select({
      id: ecoAlerts.id,
      category: ecoAlerts.category,
      lat: ecoAlerts.lat,
      lng: ecoAlerts.lng,
      locationHint: ecoAlerts.locationHint,
      description: ecoAlerts.description,
      photoKey: ecoAlerts.photoKey,
      reporterName: ecoAlerts.reporterName,
      status: ecoAlerts.status,
      volunteerNote: ecoAlerts.volunteerNote,
      createdAt: ecoAlerts.createdAt,
      updatedAt: ecoAlerts.updatedAt,
    })
    .from(ecoAlerts)
    .where(inArray(ecoAlerts.status, ["open", "in_progress", "resolved"]))
    .orderBy(desc(ecoAlerts.updatedAt))
    .limit(100);

  c.header("Cache-Control", "no-store");
  return c.json(
    rows.map((r) => ({
      ...r,
      createdAt: r.createdAt.toISOString(),
      updatedAt: r.updatedAt.toISOString(),
    })) satisfies EcoAlertDto[]
  );
});

// 送出通報（需 Turnstile 驗證，進入 pending 等待管理員審核）
ecoRoute.post("/", async (c) => {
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

  const parsed = ecoAlertInputSchema.safeParse(raw);
  if (!parsed.success) {
    return c.json({ error: "請檢查位置與說明內容是否正確（需在金門範圍內）" }, 400);
  }
  const input = parsed.data;

  let photoBytes: Uint8Array | null = null;
  let photoKind: { ext: string; type: string } | null = null;
  if (photo) {
    if (photo.size > MAX_PHOTO_BYTES) return c.json({ error: "照片超過 5 MB" }, 413);
    photoBytes = new Uint8Array(await photo.arrayBuffer());
    photoKind = sniffImage(photoBytes);
    if (!photoKind) return c.json({ error: "只接受 JPG、PNG、WebP 圖片" }, 400);
  }

  const ip = clientIp(c);
  const human = await verifyTurnstile(c.env.TURNSTILE_SECRET, input.turnstileToken, ip === "unknown" ? undefined : ip);
  if (!human) return c.json({ error: "人機驗證失敗，請重試" }, 403);

  const db = getDb(c.env.DB);
  const ipHash = await sha256Hex(`${ip}:${c.env.IP_SALT}`);
  const [{ n }] = await db
    .select({ n: count() })
    .from(ecoAlerts)
    .where(and(eq(ecoAlerts.ipHash, ipHash), gt(ecoAlerts.createdAt, new Date(Date.now() - 3_600_000))));
  if (n >= 5) return c.json({ error: "通報次數過多，請一小時後再試" }, 429);

  let photoKey: string | null = null;
  if (photoBytes && photoKind) {
    photoKey = `eco/${crypto.randomUUID()}.${photoKind.ext}`;
    await c.env.BUCKET.put(photoKey, photoBytes, { httpMetadata: { contentType: photoKind.type } });
  }

  try {
    const rows = await db
      .insert(ecoAlerts)
      .values({
        category: input.category,
        lat: input.lat,
        lng: input.lng,
        locationHint: input.locationHint || null,
        description: input.description,
        photoKey,
        reporterName: input.reporterName || null,
        status: "pending",
        ipHash,
      })
      .returning({ id: ecoAlerts.id });
    return c.json({ id: rows[0].id, status: "pending" }, 201);
  } catch (err) {
    if (photoKey) await c.env.BUCKET.delete(photoKey).catch(() => {});
    throw err;
  }
});