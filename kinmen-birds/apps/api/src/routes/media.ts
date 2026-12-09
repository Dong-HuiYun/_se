import { Hono } from "hono";
import { and, eq, inArray } from "drizzle-orm";
import { getDb } from "../db/client";
import { ecoAlerts, userReports } from "../db/schema";
import type { AppEnv } from "../env";

export const mediaRoute = new Hono<AppEnv>();

const ALLOWED_KEY = /^(images|audio|models|reports|eco)\/[A-Za-z0-9._\-/]+$/;

mediaRoute.get("/*", async (c) => {
  let key: string;
  try {
    key = decodeURIComponent(c.req.path.slice("/api/media/".length));
  } catch {
    return c.json({ error: "Not found" }, 404);
  }
  if (!ALLOWED_KEY.test(key) || key.includes("..")) return c.json({ error: "Not found" }, 404);

  // 使用者照片：只有「已通過審核」的回報才公開
  const isReportPhoto = key.startsWith("reports/");
  if (isReportPhoto) {
    const ok = await getDb(c.env.DB)
      .select({ id: userReports.id })
      .from(userReports)
      .where(and(eq(userReports.photoKey, key), eq(userReports.status, "approved")))
      .limit(1);
    if (ok.length === 0) return c.json({ error: "Not found" }, 404);
  }

  const isEcoPhoto = key.startsWith("eco/");
  if (isEcoPhoto) {
    const ok = await getDb(c.env.DB)
      .select({ id: ecoAlerts.id })
      .from(ecoAlerts)
      .where(and(eq(ecoAlerts.photoKey, key), inArray(ecoAlerts.status, ["open", "in_progress", "resolved"])))
      .limit(1);
    if (ok.length === 0) return c.json({ error: "Not found" }, 404);
  }

  const object = await c.env.BUCKET.get(key, { range: c.req.raw.headers });
  if (!object) return c.json({ error: "Not found" }, 404);

  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set("ETag", object.httpEtag);
  headers.set("Accept-Ranges", "bytes");
  headers.set("Cache-Control", isReportPhoto || isEcoPhoto ? "public, max-age=3600" : "public, max-age=86400");

  let status = 200;
  const r = object.range;
  if (c.req.header("Range") && r) {
    let start = 0;
    let end = object.size - 1;
    if ("suffix" in r) {
      start = Math.max(0, object.size - r.suffix);
    } else {
      start = r.offset ?? 0;
      end = r.length !== undefined ? start + r.length - 1 : object.size - 1;
    }
    headers.set("Content-Range", `bytes ${start}-${end}/${object.size}`);
    headers.set("Content-Length", String(end - start + 1));
    status = 206;
  } else {
    headers.set("Content-Length", String(object.size));
  }

  return new Response(object.body, { status, headers });
});