import { Hono } from "hono";
import { desc } from "drizzle-orm";
import type { InatLiveDto } from "@kinmen/shared";
import { getDb } from "../db/client";
import { inatLiveSightings } from "../db/schema";
import { syncKinmenInat } from "../services/inatSync";
import type { AppEnv } from "../env";

export const inatRoute = new Hono<AppEnv>();

inatRoute.get("/", async (c) => {
  const db = getDb(c.env.DB);
  let rows = await db
    .select()
    .from(inatLiveSightings)
    .orderBy(desc(inatLiveSightings.observedOn), desc(inatLiveSightings.obsId))
    .limit(15);

  // 初次部署還沒等到第一次 Cron 時，自動先補抓一次
  if (rows.length === 0) {
    try {
      await syncKinmenInat(c.env);
      rows = await db
        .select()
        .from(inatLiveSightings)
        .orderBy(desc(inatLiveSightings.observedOn), desc(inatLiveSightings.obsId))
        .limit(15);
    } catch (err) {
      console.error("Initial iNat sync failed:", err);
    }
  }

  c.header("Cache-Control", "public, max-age=300");
  return c.json(
    rows.map((r) => ({
      obsId: r.obsId,
      birdSlug: r.birdSlug,
      nameZh: r.nameZh,
      scientificName: r.scientificName,
      observerName: r.observerName,
      observedOn: r.observedOn,
      placeGuess: r.placeGuess,
      lat: r.lat,
      lng: r.lng,
      obscured: r.obscured,
      photoUrl: r.photoUrl,
      uri: r.uri,
    })) satisfies InatLiveDto[]
  );
});