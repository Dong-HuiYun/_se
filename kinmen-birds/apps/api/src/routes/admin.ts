import { Hono } from "hono";
import { desc, eq } from "drizzle-orm";
import { getDb } from "../db/client";
import {
  ecoReviewInputSchema,
  ecoStatusSchema,
  reportStatusSchema,
  reviewInputSchema,
  type AdminReportDto,
  type EcoAlertDto,
  type ReportDto,
} from "@kinmen/shared";
import { birds, ecoAlerts, liveMessages, userReports } from "../db/schema";
import { requireAdmin } from "../middleware/admin";
import type { AppEnv } from "../env";

export const adminRoute = new Hono<AppEnv>();
adminRoute.use("*", requireAdmin);

const MEDIA_KEY = /^(images|audio|models)\/[A-Za-z0-9._\-/]+$/; // 管理員只能上傳官方素材
const PHOTO_KEY = /^(reports|eco)\/[A-Za-z0-9._-]+$/;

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
    .select({ photoKey: userReports.photoKey, status: userReports.status })
    .from(userReports)
    .where(eq(userReports.id, id))
    .limit(1);
  if (existing.length === 0) return c.json({ error: "Not found" }, 404);

  const patch: { status: typeof parsed.data.status; photoKey?: null } = { status: parsed.data.status };
  if (parsed.data.status === "rejected" && existing[0].photoKey) {
    await c.env.BUCKET.delete(existing[0].photoKey);
    patch.photoKey = null;
  }

  await db.update(userReports).set(patch).where(eq(userReports.id, id));

  // 從非通過變成「通過」時，透過 Durable Object 即時廣播給所有在線鳥友
  if (existing[0].status !== "approved" && parsed.data.status === "approved" && c.env.LIVE_HUB) {
    const rows = await db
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
      .where(eq(userReports.id, id))
      .limit(1);

    if (rows[0]) {
      const dto: ReportDto = {
        ...rows[0],
        observedAt: rows[0].observedAt.toISOString(),
        likeCount: 0,
        commentCount: 0,
      };
      const stub = c.env.LIVE_HUB.get(c.env.LIVE_HUB.idFromName("kinmen-global"));
      c.executionCtx?.waitUntil(
        stub
          .fetch("https://live-hub/broadcast", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ type: "new_report", report: dto }),
          })
          .catch((e) => console.error("Broadcast failed:", e))
      );
    }
  }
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

// 永久刪除一筆回報（連同 R2 裡的照片）。不可復原。
adminRoute.delete("/reports/:id", async (c) => {
  const id = Number(c.req.param("id"));
  if (!Number.isInteger(id)) return c.json({ error: "Invalid id" }, 400);

  const db = getDb(c.env.DB);
  const rows = await db
    .select({ photoKey: userReports.photoKey })
    .from(userReports)
    .where(eq(userReports.id, id))
    .limit(1);
  if (rows.length === 0) return c.json({ error: "Not found" }, 404);

  // 先刪資料列，再刪照片：萬一照片刪除失敗，只會留下一個沒有任何資料指向它的孤兒檔案
  // （公開的 /api/media/reports/... 會因為查無資料列而回 404），不會留下指向已刪照片的資料。
  await db.delete(userReports).where(eq(userReports.id, id));
  const photoKey = rows[0].photoKey;
  if (photoKey) {
    await c.env.BUCKET.delete(photoKey).catch((e) => console.error("R2 delete failed:", photoKey, e));
  }
  return c.json({ id, deleted: true });
});

// ─── 管理生態／鳥網／垃圾通報 ───
adminRoute.get("/eco-alerts", async (c) => {
  const status = ecoStatusSchema.safeParse(c.req.query("status") ?? "pending");
  if (!status.success) return c.json({ error: "Invalid status" }, 400);

  const rows = await getDb(c.env.DB)
    .select()
    .from(ecoAlerts)
    .where(eq(ecoAlerts.status, status.data))
    .orderBy(desc(ecoAlerts.createdAt))
    .limit(200);

  c.header("Cache-Control", "no-store");
  return c.json(
    rows.map((r) => ({
      id: r.id,
      category: r.category,
      lat: r.lat,
      lng: r.lng,
      locationHint: r.locationHint,
      description: r.description,
      photoKey: r.photoKey,
      reporterName: r.reporterName,
      status: r.status,
      volunteerNote: r.volunteerNote,
      createdAt: r.createdAt.toISOString(),
      updatedAt: r.updatedAt.toISOString(),
    })) satisfies EcoAlertDto[]
  );
});

adminRoute.patch("/eco-alerts/:id", async (c) => {
  const id = Number(c.req.param("id"));
  if (!Number.isInteger(id)) return c.json({ error: "Invalid id" }, 400);

  const parsed = ecoReviewInputSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: "Invalid input" }, 400);

  const db = getDb(c.env.DB);
  const existing = await db.select().from(ecoAlerts).where(eq(ecoAlerts.id, id)).limit(1);
  if (existing.length === 0) return c.json({ error: "Not found" }, 404);

  const patch: {
    status: typeof parsed.data.status;
    volunteerNote?: string | null;
    photoKey?: null;
    updatedAt: Date;
  } = {
    status: parsed.data.status,
    updatedAt: new Date(),
  };
  if (parsed.data.volunteerNote !== undefined) {
    patch.volunteerNote = parsed.data.volunteerNote || null;
  }
  if (parsed.data.status === "rejected" && existing[0].photoKey) {
    await c.env.BUCKET.delete(existing[0].photoKey);
    patch.photoKey = null;
  }

  const updated = await db.update(ecoAlerts).set(patch).where(eq(ecoAlerts.id, id)).returning();
  const row = updated[0];

  if (existing[0].status === "pending" && parsed.data.status === "open" && c.env.LIVE_HUB && row) {
    const dto: EcoAlertDto = {
      id: row.id,
      category: row.category,
      lat: row.lat,
      lng: row.lng,
      locationHint: row.locationHint,
      description: row.description,
      photoKey: row.photoKey,
      reporterName: row.reporterName,
      status: row.status,
      volunteerNote: row.volunteerNote,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    };
    const stub = c.env.LIVE_HUB.get(c.env.LIVE_HUB.idFromName("kinmen-global"));
    c.executionCtx?.waitUntil(
      stub
        .fetch("https://live-hub/broadcast", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ type: "eco_alert", alert: dto }),
        })
        .catch((e) => console.error("Eco broadcast failed:", e))
    );
  }

  return c.json({ id, status: parsed.data.status });
});

adminRoute.delete("/eco-alerts/:id", async (c) => {
  const id = Number(c.req.param("id"));
  if (!Number.isInteger(id)) return c.json({ error: "Invalid id" }, 400);

  const db = getDb(c.env.DB);
  const rows = await db
    .select({ photoKey: ecoAlerts.photoKey })
    .from(ecoAlerts)
    .where(eq(ecoAlerts.id, id))
    .limit(1);
  if (rows.length === 0) return c.json({ error: "Not found" }, 404);

  await db.delete(ecoAlerts).where(eq(ecoAlerts.id, id));
  if (rows[0].photoKey) {
    await c.env.BUCKET.delete(rows[0].photoKey).catch(() => {});
  }
  return c.json({ id, deleted: true });
});

// ─── 管理員刪除即時鳥況訊息 ───
adminRoute.delete("/chat/:id", async (c) => {
  const id = Number(c.req.param("id"));
  if (!Number.isInteger(id)) return c.json({ error: "Invalid id" }, 400);

  await getDb(c.env.DB).delete(liveMessages).where(eq(liveMessages.id, id));
  if (c.env.LIVE_HUB) {
    const stub = c.env.LIVE_HUB.get(c.env.LIVE_HUB.idFromName("kinmen-global"));
    c.executionCtx?.waitUntil(
      stub
        .fetch("https://live-hub/broadcast", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ type: "chat_deleted", id }),
        })
        .catch(() => {})
    );
  }
  return c.json({ id, deleted: true });
});