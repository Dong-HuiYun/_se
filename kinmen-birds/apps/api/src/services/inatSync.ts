import { lt } from "drizzle-orm";
import { getDb } from "../db/client";
import { birds, inatLiveSightings } from "../db/schema";
import type { Bindings } from "../env";

interface InatApiObs {
  id: number;
  observed_on?: string;
  place_guess?: string;
  obscured?: boolean;
  geoprivacy?: string | null;
  taxon_geoprivacy?: string | null;
  uri?: string;
  geojson?: { coordinates?: [number, number] };
  user?: { name?: string; login?: string };
  taxon?: { id?: number; name?: string; preferred_common_name?: string };
  photos?: { url?: string }[];
}

export async function syncKinmenInat(env: Bindings): Promise<number> {
  const since = new Date(Date.now() - 30 * 86_400_000).toISOString().slice(0, 10);
  const params = new URLSearchParams({
    swlat: "24.38",
    swlng: "118.2",
    nelat: "24.55",
    nelng: "118.5",
    iconic_taxa: "Aves",
    quality_grade: "research",
    d1: since,
    locale: "zh-TW",
    order_by: "observed_on",
    order: "desc",
    per_page: "20",
  });

  const res = await fetch(`https://api.inaturalist.org/v1/observations?${params}`, {
    headers: {
      "User-Agent": "KinmenBirdsWorker/1.0 (+https://kinmen-birds.pages.dev)",
      Accept: "application/json",
    },
  });
  if (!res.ok) throw new Error(`iNaturalist API HTTP ${res.status}`);

  const json = (await res.json()) as { results?: InatApiObs[] };
  const results = json.results ?? [];
  const db = getDb(env.DB);

  const birdList = await db
    .select({
      slug: birds.slug,
      nameZh: birds.nameZh,
      scientificName: birds.scientificName,
      inatTaxonId: birds.inatTaxonId,
    })
    .from(birds);

  const byTaxon = new Map(birdList.filter((b) => b.inatTaxonId).map((b) => [b.inatTaxonId!, b]));
  const bySci = new Map(birdList.map((b) => [b.scientificName.trim().toLowerCase(), b]));

  let saved = 0;
  const now = new Date();

  for (const o of results) {
    if (!o.id || !o.taxon?.name || !o.observed_on) continue;

    const obscured = Boolean(
      o.obscured || o.geoprivacy === "obscured" || o.taxon_geoprivacy === "obscured"
    );

    let lat: number | null = null;
    let lng: number | null = null;
    if (!obscured && Array.isArray(o.geojson?.coordinates) && o.geojson.coordinates.length === 2) {
      const [lon, la] = o.geojson.coordinates;
      if (la >= 24.35 && la <= 24.6 && lon >= 118.15 && lon <= 118.55) {
        lat = la;
        lng = lon;
      }
    }

    const sci = o.taxon.name.trim();
    const matched = (o.taxon.id ? byTaxon.get(o.taxon.id) : undefined) ?? bySci.get(sci.toLowerCase());
    const nameZh = matched?.nameZh ?? o.taxon.preferred_common_name ?? sci;
    const observerName = (o.user?.name || o.user?.login || "iNaturalist 觀察者").slice(0, 40);
    const rawPhoto = o.photos?.[0]?.url;
    const photoUrl = rawPhoto ? rawPhoto.replace("/square.", "/medium.") : null;
    const uri = o.uri || `https://www.inaturalist.org/observations/${o.id}`;

    await db
      .insert(inatLiveSightings)
      .values({
        obsId: o.id,
        birdSlug: matched?.slug ?? null,
        nameZh,
        scientificName: sci,
        observerName,
        observedOn: o.observed_on,
        placeGuess: o.place_guess?.slice(0, 80) ?? null,
        lat,
        lng,
        obscured,
        photoUrl,
        uri,
        syncedAt: now,
      })
      .onConflictDoUpdate({
        target: inatLiveSightings.obsId,
        set: {
          birdSlug: matched?.slug ?? null,
          nameZh,
          placeGuess: o.place_guess?.slice(0, 80) ?? null,
          lat,
          lng,
          obscured,
          photoUrl,
          syncedAt: now,
        },
      });
    saved++;
  }

  // 清掉超過 45 天前的舊快取
  const cutoff = new Date(Date.now() - 45 * 86_400_000).toISOString().slice(0, 10);
  await db.delete(inatLiveSightings).where(lt(inatLiveSightings.observedOn, cutoff));
  return saved;
}