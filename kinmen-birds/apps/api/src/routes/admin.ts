import { Hono } from "hono";
import { desc, eq } from "drizzle-orm";
import { reportStatusSchema, reviewInputSchema, type AdminReportDto } from "@kinmen/shared";
import { getDb } from "../db/client";
import { birds, userReports } from "../db/schema";
import { requireAdmin } from "../middleware/admin";
import type { AppEnv } from "../env";

export const adminRoute = new Hono<AppEnv>();
adminRoute.use("*", requireAdmin);

const MEDIA_KEY = /^(images|audio|models)\/[A-Za-z0-9._\-/]+$/; // 管理員只能上傳官方素材
const PHOTO_KEY = /^reports\/[A-Za-z0-9._-]+$/;

adminRoute.get("/reports", async (c) => {
  const status = reportStatusSchema.safeParse(c.req.query("status") ?? "pending");
  if (!status.success) return c.json({ error: "Invalid status" }, 400);

  const rows = await getDb(c.env.DB)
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
      status: userReports.status,
      createdAt: userReports.createdAt,
    })
    .from(userReports)
    .innerJoin(birds, eq(userReports.birdId, birds.id))
    .where(eq(userReports.status, status.data))
    .orderBy(desc(userReports.createdAt))
    .limit(200);

  c.header("Cache-Control", "no-store");
  return c.json(
    rows.map((r) => ({
      ...r,
      observedAt: r.observedAt.toISOString(),
      createdAt: r.createdAt.toISOString(),
    })) satisfies AdminReportDto[]
  );
});

// 審核用：不論狀態都能看到照片（前端以 fetch 帶 token 取得 blob）
adminRoute.get("/photo/*", async (c) => {
  let key: string;
  try {
    key = decodeURIComponent(c.req.path.slice("/api/admin/photo/".length));
  } catch {
    return c.json({ error: "Not found" }, 404);
  }
  if (!PHOTO_KEY.test(key)) return c.json({ error: "Not found" }, 404);

  const object = await c.env.BUCKET.get(key);
  if (!object) return c.json({ error: "Not found" }, 404);

  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set("Cache-Control", "no-store");
  return new Response(object.body, { headers });
});

adminRoute.patch("/reports/:id", async (c) => {
  const id = Number(c.req.param("id"));
  if (!Number.isInteger(id)) return c.json({ error: "Invalid id" }, 400);

  const parsed = reviewInputSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: "Invalid status" }, 400);

  const db = getDb(c.env.DB);
  const existing = await db
    .select({ photoKey: userReports.photoKey })
    .from(userReports)
    .where(eq(userReports.id, id))
    .limit(1);
  if (existing.length === 0) return c.json({ error: "Not found" }, 404);

  // 拒絕時一併刪除照片（之後即使改回通過，照片也不會回來）
  const patch: { status: typeof parsed.data.status; photoKey?: null } = { status: parsed.data.status };
  if (parsed.data.status === "rejected" && existing[0].photoKey) {
    await c.env.BUCKET.delete(existing[0].photoKey);
    patch.photoKey = null;
  }

  await db.update(userReports).set(patch).where(eq(userReports.id, id));
  return c.json({ id, status: parsed.data.status });
});

// 管理員上傳官方素材：PUT /api/admin/media/images/xxx.jpg
adminRoute.put("/media/*", async (c) => {
  let key: string;
  try {
    key = decodeURIComponent(c.req.path.slice("/api/admin/media/".length));
  } catch {
    return c.json({ error: "Invalid key" }, 400);
  }
  if (!MEDIA_KEY.test(key) || key.includes("..")) return c.json({ error: "Invalid key" }, 400);

  const body = await c.req.arrayBuffer();
  if (body.byteLength === 0) return c.json({ error: "Empty body" }, 400);

  await c.env.BUCKET.put(key, body, {
    httpMetadata: { contentType: c.req.header("Content-Type") ?? "application/octet-stream" },
  });
  return c.json({ key, size: body.byteLength }, 201);
});