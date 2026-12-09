import { useEffect, useRef } from "react";
import maplibregl from "maplibre-gl";
import type { FilterSpecification, GeoJSONSource } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import {
  ECO_CATEGORY_LABEL,
  ECO_STATUS_LABEL,
  type BirdDto,
  type EcoAlertDto,
  type InatLiveDto,
  type LatLng,
  type ObservationsFile,
  type ReportDto,
  type SightingDto,
  type TimeOfDay,
} from "@kinmen/shared";
import { mediaUrl } from "../../api/client";
import { BirdLayer } from "../three/BirdLayer";
import type { LayerVisibility } from "./MapLayersControl";

const STYLE_URL = "https://tiles.openfreemap.org/styles/liberty";
const HOME = { center: [118.36, 24.45] as [number, number], zoom: 11.2, pitch: 40 };

const REPORT_SOURCE = "reports";
const REPORT_LAYER = "reports-circle";
const HEAT_SOURCE = "observations";
const HEAT_LAYER = "observations-heat";
const ROUTE_SOURCE = "route";
const ROUTE_LAYER = "route-line";
const INAT_SOURCE = "inat-live";
const INAT_LAYER = "inat-live-circle";
const ECO_SOURCE = "eco-alerts";
const ECO_LAYER = "eco-alerts-circle";
const ECO_LABEL_LAYER = "eco-alerts-label";
const JUMP_ROUTE_SOURCE = "jump-route";
const JUMP_ROUTE_LAYER = "jump-route-line";
const DEFAULT_VIS: LayerVisibility = { heat: true, reports: true, inat: true, eco: true, birds3d: true };

function kmDistance(a: LatLng, b: LatLng) {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}
const ecoToGeoJSON = (items: EcoAlertDto[]): GeoData => ({
  type: "FeatureCollection",
  features: items.map((a) => ({
    type: "Feature" as const,
    geometry: { type: "Point" as const, coordinates: [a.lng, a.lat] },
    properties: {
      id: a.id,
      category: a.category,
      status: a.status,
      locationHint: a.locationHint ?? "",
      description: a.description,
      volunteerNote: a.volunteerNote ?? "",
      reporterName: a.reporterName ?? "",
      photoKey: a.photoKey ?? "",
      updatedAt: a.updatedAt,
    },
  })),
});

type GeoData = Parameters<GeoJSONSource["setData"]>[0];

const routeToGeoJSON = (coords: [number, number][]): GeoData => ({
  type: "FeatureCollection",
  features: coords.length >= 2
    ? [{ type: "Feature" as const, geometry: { type: "LineString" as const, coordinates: coords }, properties: {} }]
    : [],
});

const inatToGeoJSON = (items: InatLiveDto[]): GeoData => ({
  type: "FeatureCollection",
  features: items
    .filter((item) => !item.obscured && item.lat !== null && item.lng !== null)
    .map((item) => ({
      type: "Feature" as const,
      geometry: { type: "Point" as const, coordinates: [item.lng!, item.lat!] },
      properties: {
        nameZh: item.nameZh,
        observedOn: item.observedOn,
        placeGuess: item.placeGuess ?? "",
        observerName: item.observerName,
        photoUrl: item.photoUrl ?? "",
        uri: item.uri,
      },
    })),
});

const reportsToGeoJSON = (reports: ReportDto[]): GeoData => ({
  type: "FeatureCollection",
  features: reports.map((r) => ({
    type: "Feature" as const,
    geometry: { type: "Point" as const, coordinates: [r.lng, r.lat] },
    properties: {
      id: r.id,
      birdName: r.nameZh,
      count: r.count,
      observedAt: r.observedAt,
      observer: r.observerName ?? "",
      notes: r.notes ?? "",
      photoKey: r.photoKey ?? "",
      likeCount: r.likeCount ?? 0,
    },
  })),
});

// 每個點只帶「物種索引 s」與「月份 m」，檔案小、篩選快
const obsToGeoJSON = (o: ObservationsFile | null): GeoData => ({
  type: "FeatureCollection",
  features: (o?.points ?? []).map(([lat, lon, s, m]) => ({
    type: "Feature" as const,
    geometry: { type: "Point" as const, coordinates: [lon, lat] },
    properties: { s, m },
  })),
});

/** 選了某種鳥就只顯示牠的點；索引 -1（找不到）會讓畫面上沒有任何熱度，這是預期行為 */
const heatFilter = (
  o: ObservationsFile | null,
  slug: string | null,
  month: number | null
): FilterSpecification | null => {
  const idx = slug ? (o?.species.indexOf(slug) ?? -1) : null;
  if (idx !== null && month !== null) {
    return ["all", ["==", ["get", "s"], idx], ["==", ["get", "m"], month]];
  }
  if (idx !== null) return ["==", ["get", "s"], idx];
  if (month !== null) return ["==", ["get", "m"], month];
  return null;
};

const LIKED_KEY = "kinmen-birds-liked-reports-v1";

function getLikedSet(): Set<number> {
  try {
    const raw = localStorage.getItem(LIKED_KEY);
    return new Set(raw ? (JSON.parse(raw) as number[]) : []);
  } catch {
    return new Set();
  }
}

function setLikedInStorage(id: number, liked: boolean) {
  try {
    const s = getLikedSet();
    if (liked) s.add(id);
    else s.delete(id);
    localStorage.setItem(LIKED_KEY, JSON.stringify([...s]));
  } catch {}
}

function openReportPopup(
  map: maplibregl.Map,
  lngLat: maplibregl.LngLatLike,
  report: ReportDto,
  popupRef: React.MutableRefObject<maplibregl.Popup | null>,
  onToggleLikeRef: React.MutableRefObject<((id: number) => Promise<{ liked: boolean; likeCount: number } | null>) | undefined>,
  onOpenDetailRef: React.MutableRefObject<((r: ReportDto) => void) | undefined>,
  reportsRef: React.MutableRefObject<ReportDto[]>
) {
  popupRef.current?.remove();

  const box = document.createElement("div");
  box.style.cssText = "font-size:12px;line-height:1.5;color:#0f172a;min-width:210px;max-width:240px";

  // 頂部列：左邊標題＋時間＋回報者 ｜ 右上角「👏 讚」按鈕
  const header = document.createElement("div");
  header.style.cssText = "display:flex;justify-content:space-between;align-items:flex-start;gap:8px";

  const info = document.createElement("div");
  const line = (text: string, bold = false, target: HTMLElement = box) => {
    const el = document.createElement("div");
    el.textContent = text;
    if (bold) el.style.fontWeight = "600";
    target.appendChild(el);
  };
  line(`${report.nameZh} × ${report.count}`, true, info);
  line(new Date(report.observedAt).toLocaleString("zh-TW"), false, info);
  if (report.observerName) line(`回報者：${report.observerName}`, false, info);
  header.appendChild(info);

  // 右上角直接按讚鈕
  const likeBtn = document.createElement("button");
  likeBtn.type = "button";
  const applyLikeStyle = (isLiked: boolean, count: number) => {
    likeBtn.textContent = `👏 ${count}`;
    likeBtn.style.cssText = isLiked
      ? "flex-shrink:0;border:1px solid #fb7185;background:#ffe4e6;color:#be123c;border-radius:9999px;padding:3px 9px;font-size:11px;font-weight:700;cursor:pointer"
      : "flex-shrink:0;border:1px solid #cbd5e1;background:#f8fafc;color:#334155;border-radius:9999px;padding:3px 9px;font-size:11px;font-weight:600;cursor:pointer";
  };
  applyLikeStyle(getLikedSet().has(report.id), report.likeCount ?? 0);

  let likeBusy = false;
  likeBtn.onclick = async (ev) => {
    ev.stopPropagation();
    if (likeBusy || !onToggleLikeRef.current) return;
    likeBusy = true;
    try {
      const res = await onToggleLikeRef.current(report.id);
      if (res) {
        setLikedInStorage(report.id, res.liked);
        applyLikeStyle(res.liked, res.likeCount);
      }
    } finally {
      likeBusy = false;
    }
  };
  header.appendChild(likeBtn);
  box.appendChild(header);

  if (report.notes) {
    const noteEl = document.createElement("div");
    noteEl.textContent = report.notes;
    noteEl.style.cssText = "margin-top:4px;color:#334155";
    box.appendChild(noteEl);
  }

  if (report.photoKey) {
    const img = document.createElement("img");
    img.src = mediaUrl(report.photoKey) ?? "";
    img.alt = "回報照片";
    img.loading = "lazy";
    img.style.cssText = "margin-top:6px;width:100%;max-height:170px;object-fit:cover;border-radius:6px;cursor:pointer";
    img.onerror = () => img.remove();
    img.onclick = (ev) => {
      ev.stopPropagation();
      const latest = reportsRef.current.find((r) => r.id === report.id) ?? report;
      popupRef.current?.remove();
      onOpenDetailRef.current?.(latest);
    };
    box.appendChild(img);
  }

  // 底部「詳情・留言 / 分享」按鈕
  const detailBtn = document.createElement("button");
  detailBtn.type = "button";
  const cCount = report.commentCount ?? 0;
  detailBtn.textContent = cCount > 0 ? `💬 詳情・留言 / 分享 (${cCount})` : "💬 詳情・留言 / 分享";
  detailBtn.style.cssText =
    "margin-top:6px;width:100%;border:none;border-radius:6px;background:#0f172a;color:#f8fafc;padding:6px 8px;font-size:11px;font-weight:600;cursor:pointer";
  detailBtn.onclick = (ev) => {
    ev.stopPropagation();
    const latest = reportsRef.current.find((r) => r.id === report.id) ?? report;
    popupRef.current?.remove();
    onOpenDetailRef.current?.(latest);
  };
  box.appendChild(detailBtn);

  popupRef.current = new maplibregl.Popup({ offset: 10, closeButton: false })
    .setLngLat(lngLat)
    .setDOMContent(box)
    .addTo(map);
}

function openInatPopup(
  map: maplibregl.Map,
  lngLat: maplibregl.LngLatLike,
  item: {
    nameZh: string;
    observedOn: string;
    placeGuess?: string | null;
    observerName: string;
    photoUrl?: string | null;
    uri: string;
  },
  popupRef: React.MutableRefObject<maplibregl.Popup | null>
) {
  popupRef.current?.remove();
  const box = document.createElement("div");
  box.style.cssText = "font-size:12px;line-height:1.5;color:#0f172a";
  const line = (text: string, bold = false) => {
    const el = document.createElement("div");
    el.textContent = text;
    if (bold) el.style.fontWeight = "600";
    box.appendChild(el);
  };
  line(`📡 ${item.nameZh}（iNaturalist 野外目擊）`, true);
  line(`日期：${item.observedOn}`);
  if (item.placeGuess) line(`地點：${item.placeGuess}`);
  line(`觀察者：${item.observerName}`);

  if (item.photoUrl?.startsWith("https://")) {
    const img = document.createElement("img");
    img.src = item.photoUrl;
    img.alt = item.nameZh;
    img.loading = "lazy";
    img.style.cssText = "margin-top:6px;width:200px;max-width:100%;border-radius:6px";
    img.onerror = () => img.remove();
    box.appendChild(img);
  }
  if (item.uri.startsWith("https://")) {
    const a = document.createElement("a");
    a.href = item.uri;
    a.target = "_blank";
    a.rel = "noreferrer";
    a.textContent = "🔗 在 iNaturalist 查看紀錄";
    a.style.cssText = "display:block;margin-top:6px;color:#0284c7;text-decoration:underline";
    box.appendChild(a);
  }

  popupRef.current = new maplibregl.Popup({ offset: 10, closeButton: false })
    .setLngLat(lngLat)
    .setDOMContent(box)
    .addTo(map);
}

interface Props {
  birds: BirdDto[];
  sightings: SightingDto[]; // 要以 3D 顯示的棲地（沒選鳥種時是空的）
  reports: ReportDto[];
  observations: ObservationsFile | null;
  filterSlug: string | null;
  selectedSightingId: number | null;
  onPick: (s: SightingDto | null) => void;
  pickMode: boolean;
  pickedCoords: LatLng | null;
  onMapPick: (c: LatLng) => void;
  filterMonth: number | null;
  routeCoords?: [number, number][];
  focusedReport?: { report: ReportDto; seq: number } | null;
  focusedInat?: { item: InatLiveDto; seq: number } | null;
  inatLive: InatLiveDto[];
  onToggleReportLike?: (id: number) => Promise<{ liked: boolean; likeCount: number } | null>;
  onOpenReportDetail?: (r: ReportDto) => void;
  timeOfDay?: TimeOfDay;
  ecoAlerts: EcoAlertDto[];
  jumpTarget?: { lat: number; lng: number; label: string; note?: string; birdSlug?: string | null; seq: number } | null;
  userLocation?: LatLng | null;
  onClearJump?: () => void;
  layerVis?: LayerVisibility;
}

export default function KinmenMap({
  birds, sightings, reports, observations, filterSlug, selectedSightingId, onPick, pickMode, pickedCoords, onMapPick, filterMonth, routeCoords, focusedReport, focusedInat, inatLive, onToggleReportLike, onOpenReportDetail, timeOfDay, ecoAlerts, jumpTarget, userLocation, onClearJump, layerVis
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const layerRef = useRef<BirdLayer | null>(null);
  const markerRef = useRef<maplibregl.Marker | null>(null);
  const didMount = useRef(false);
  const routeRef = useRef(routeCoords ?? []);
  const reportPopupRef = useRef<maplibregl.Popup | null>(null);
  const ecoRef = useRef(ecoAlerts); ecoRef.current = ecoAlerts;
  // 事件處理器與 load 回呼只註冊一次，所以用 ref 取得最新的 props
  const onPickRef = useRef(onPick);
  const onMapPickRef = useRef(onMapPick);
  const pickModeRef = useRef(pickMode);
  const reportsRef = useRef(reports);
  const obsRef = useRef(observations);
  const filterRef = useRef(filterSlug);
  const monthRef = useRef(filterMonth);
  const inatRef = useRef(inatLive);
  const onToggleLikeRef = useRef(onToggleReportLike);
  const onOpenDetailRef = useRef(onOpenReportDetail);
  const jumpMarkerRef = useRef<maplibregl.Marker | null>(null);
  const userMarkerRef = useRef<maplibregl.Marker | null>(null);
  const onClearJumpRef = useRef(onClearJump);
  const visRef = useRef(layerVis ?? DEFAULT_VIS);
  visRef.current = layerVis ?? DEFAULT_VIS;
  onPickRef.current = onPick;
  onMapPickRef.current = onMapPick;
  pickModeRef.current = pickMode;
  reportsRef.current = reports;
  obsRef.current = observations;
  filterRef.current = filterSlug;
  monthRef.current = filterMonth;
  routeRef.current = routeCoords ?? [];
  inatRef.current = inatLive;
  onToggleLikeRef.current = onToggleReportLike;
  onOpenDetailRef.current = onOpenReportDetail;
  onClearJumpRef.current = onClearJump;

  const applyVis = (map: maplibregl.Map, v: LayerVisibility) => {
    const setVis = (id: string, show: boolean) => {
      if (map.getLayer(id)) map.setLayoutProperty(id, "visibility", show ? "visible" : "none");
    };
    setVis(HEAT_LAYER, v.heat);
    setVis(REPORT_LAYER, v.reports);
    setVis(INAT_LAYER, v.inat);
    setVis(ECO_LAYER, v.eco);
    setVis(ECO_LABEL_LAYER, v.eco);
    layerRef.current?.setVisible(v.birds3d);
  };
  // 初始化地圖（只一次）
  useEffect(() => {
    const map = new maplibregl.Map({
      container: containerRef.current!,
      style: STYLE_URL,
      center: HOME.center,
      zoom: HOME.zoom,
      pitch: HOME.pitch,
      maxPitch: 70,
    });
    map.on("styleimagemissing", (e) => {
      if (!map.hasImage(e.id)) {
        map.addImage(e.id, { width: 1, height: 1, data: new Uint8Array(4) });
      }
    });
    const layer = new BirdLayer();

    map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), "top-right");

    map.on("load", () => {
      // 圖層順序（由下到上）：熱力圖 → 使用者回報圓點 → 3D 鳥類
      map.addSource(HEAT_SOURCE, { type: "geojson", data: obsToGeoJSON(obsRef.current) });
      map.addLayer({
        id: HEAT_LAYER,
        type: "heatmap",
        source: HEAT_SOURCE,
        maxzoom: 17,
        paint: {
          "heatmap-weight": 1,
          "heatmap-intensity": ["interpolate", ["linear"], ["zoom"], 10, 0.7, 15, 1.6],
          "heatmap-radius": ["interpolate", ["linear"], ["zoom"], 10, 9, 15, 34],
          "heatmap-color": [
            "interpolate", ["linear"], ["heatmap-density"],
            0, "rgba(16,185,129,0)",
            0.2, "rgba(110,231,183,0.55)",
            0.45, "rgba(250,204,21,0.8)",
            0.7, "rgba(249,115,22,0.9)",
            1, "rgba(220,38,38,0.95)",
          ],
          // 放大到很近時淡出，讓下面的底圖與 3D 鳥類看得清楚
          "heatmap-opacity": ["interpolate", ["linear"], ["zoom"], 13, 0.9, 17, 0.35],
        },
      });
      
      const initialFilter = heatFilter(obsRef.current, filterRef.current, monthRef.current);
      if (initialFilter) map.setFilter(HEAT_LAYER, initialFilter);

      map.addSource(ROUTE_SOURCE, { type: "geojson", data: routeToGeoJSON(routeRef.current) });
      map.addLayer({
        id: ROUTE_LAYER,
        type: "line",
        source: ROUTE_SOURCE,
        paint: {
          "line-color": "#38bdf8",
          "line-width": 4,
          "line-dasharray": [2, 1.5],
          "line-opacity": 0.9,
        },
      });

      map.addSource(JUMP_ROUTE_SOURCE, {
        type: "geojson",
        data: { type: "FeatureCollection", features: [] },
      });
      map.addLayer({
        id: JUMP_ROUTE_LAYER,
        type: "line",
        source: JUMP_ROUTE_SOURCE,
        paint: {
          "line-color": "#ef4444",
          "line-width": 3.5,
          "line-dasharray": [2, 1.5],
          "line-opacity": 0.9,
        },
      });

      map.addSource(INAT_SOURCE, { type: "geojson", data: inatToGeoJSON(inatRef.current) });
      map.addLayer({
        id: INAT_LAYER,
        type: "circle",
        source: INAT_SOURCE,
        paint: {
          "circle-radius": 7,
          "circle-color": "#06b6d4",
          "circle-stroke-width": 2,
          "circle-stroke-color": "#ffffff",
          "circle-opacity": 0.92,
        },
      });

      map.addSource(REPORT_SOURCE, { type: "geojson", data: reportsToGeoJSON(reportsRef.current) });
      map.addLayer({
        id: REPORT_LAYER,
        type: "circle",
        source: REPORT_SOURCE,
        paint: {
          "circle-radius": 7,
          "circle-color": "#f59e0b",
          "circle-stroke-width": 2,
          "circle-stroke-color": "#ffffff",
          "circle-opacity": 0.9,
        },
      });
      map.addSource(ECO_SOURCE, { type: "geojson", data: ecoToGeoJSON(ecoRef.current) });
      map.addLayer({
        id: ECO_LAYER,
        type: "circle",
        source: ECO_SOURCE,
        paint: {
          "circle-radius": 9,
          "circle-color": ["match", ["get", "status"], "open", "#ef4444", "in_progress", "#f97316", "#10b981"],
          "circle-stroke-width": 2.5,
          "circle-stroke-color": "#fef08a",
          "circle-opacity": 0.95,
        },
      });
      map.addLayer({
        id: ECO_LABEL_LAYER,
        type: "symbol",
        source: ECO_SOURCE,
        layout: {
          "text-field": ["match", ["get", "status"], "resolved", "✓", "!"],
          "text-size": 12,
          "text-allow-overlap": true,
        },
        paint: {
          "text-color": "#ffffff",
        },
      });
      map.addLayer(layer);
      applyVis(map, visRef.current);
    });

    map.on("click", (e) => {
      if (pickModeRef.current) {
        onMapPickRef.current({ lat: e.lngLat.lat, lng: e.lngLat.lng });
        return;
      }
      const picked = layer.pick(e.point);
      if (picked) layer.triggerAction(picked.id, "fly");
      onPickRef.current(picked);
    });

    // 回報圓點的資訊視窗（用 textContent / DOM API 建立，避免 XSS）
    map.on("click", REPORT_LAYER, (e) => {
      if (pickModeRef.current) return;
      const props = e.features?.[0]?.properties;
      if (!props) return;
      const found = reportsRef.current.find((r) => r.id === Number(props.id));
      if (!found) return;
      openReportPopup(map, e.lngLat, found, reportPopupRef, onToggleLikeRef, onOpenDetailRef, reportsRef);
    });

    map.on("click", INAT_LAYER, (e) => {
      if (pickModeRef.current) return;
      const props = e.features?.[0]?.properties;
      if (!props) return;
      openInatPopup(
        map,
        e.lngLat,
        {
          nameZh: String(props.nameZh ?? ""),
          observedOn: String(props.observedOn ?? ""),
          placeGuess: props.placeGuess ? String(props.placeGuess) : null,
          observerName: String(props.observerName ?? ""),
          photoUrl: props.photoUrl ? String(props.photoUrl) : null,
          uri: String(props.uri ?? ""),
        },
        reportPopupRef
      );
    });

    map.on("click", ECO_LAYER, (e) => {
      if (pickModeRef.current) return;
      const p = e.features?.[0]?.properties;
      if (!p) return;
      reportPopupRef.current?.remove();

      const box = document.createElement("div");
      box.style.cssText = "font-size:12px;line-height:1.5;color:#0f172a;max-width:240px";
      const line = (text: string, bold = false, color = "#0f172a") => {
        const el = document.createElement("div");
        el.textContent = text;
        if (bold) el.style.fontWeight = "700";
        el.style.color = color;
        box.appendChild(el);
      };
      
      const catLabel = ECO_CATEGORY_LABEL[String(p.category) as keyof typeof ECO_CATEGORY_LABEL] ?? "⚠️ 生態通報";
      const stLabel = ECO_STATUS_LABEL[String(p.status) as keyof typeof ECO_STATUS_LABEL] ?? "";
      line(`${catLabel}（${stLabel}）`, true, p.status === "resolved" ? "#047857" : "#b91c1c");
      if (p.locationHint) line(`地點：${p.locationHint}`);
      line(String(p.description));
      if (p.volunteerNote) line(`志工進度：${p.volunteerNote}`, true, "#0369a1");
      line(`通報：${p.reporterName || "匿名志工"} · ${new Date(String(p.updatedAt)).toLocaleDateString("zh-TW")}`, false, "#64748b");
      if (p.photoKey) {
        const img = document.createElement("img");
        img.src = mediaUrl(String(p.photoKey)) ?? "";
        img.alt = "現場通報照片";
        img.loading = "lazy";
        img.style.cssText = "margin-top:6px;width:200px;max-width:100%;border-radius:6px";
        img.onerror = () => img.remove();
        box.appendChild(img);
      }
      reportPopupRef.current = new maplibregl.Popup({ offset: 10, closeButton: false })
        .setLngLat(e.lngLat)
        .setDOMContent(box)
        .addTo(map);
    });

    map.on("mousemove", (e) => {
      const layers = [REPORT_LAYER, INAT_LAYER, ECO_LAYER].filter((id) => Boolean(map.getLayer(id)));
      const overDot = layers.length > 0 ? map.queryRenderedFeatures(e.point, { layers }).length > 0 : false;
      map.getCanvas().style.cursor = pickModeRef.current ? "crosshair" : layer.pick(e.point) || overDot ? "pointer" : "";
    });

    mapRef.current = map;
    layerRef.current = layer;
    return () => {
      markerRef.current?.remove();
      markerRef.current = null;
      reportPopupRef.current?.remove();
      reportPopupRef.current = null;
      jumpMarkerRef.current?.remove();
      jumpMarkerRef.current = null;
      userMarkerRef.current?.remove();
      userMarkerRef.current = null;
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (timeOfDay) layerRef.current?.setTimeOfDay(timeOfDay);
  }, [timeOfDay]);
  
  // 3D 鳥類：更新模型；有棲地就縮放到範圍，取消選取就回到全島視角
  useEffect(() => {
    layerRef.current?.setData(birds, sightings);

    const map = mapRef.current;
    const first = !didMount.current;
    didMount.current = true;
    if (!map) return;

    if (sightings.length === 0) {
      // 選了位置受保護的鳥種時沒有棲地可縮放，維持目前視角
      if (!filterSlug && !first) {
        map.easeTo({ center: HOME.center, zoom: HOME.zoom, pitch: HOME.pitch, duration: 900 });
      }
      return;
    }
    const bounds = new maplibregl.LngLatBounds();
    sightings.forEach((s) => bounds.extend([s.lng, s.lat]));
    map.fitBounds(bounds, { padding: 90, maxZoom: 14, duration: 900 });
  }, [birds, sightings, filterSlug]);

  // 熱力圖資料與篩選
  useEffect(() => {
    const src = mapRef.current?.getSource(HEAT_SOURCE) as GeoJSONSource | undefined;
    src?.setData(obsToGeoJSON(observations));
  }, [observations]);

  useEffect(() => {
    const map = mapRef.current;
    if (map?.getLayer(HEAT_LAYER)) map.setFilter(HEAT_LAYER, heatFilter(observations, filterSlug, filterMonth));
  }, [observations, filterSlug, filterMonth]);

  useEffect(() => {
    const src = mapRef.current?.getSource(ECO_SOURCE) as GeoJSONSource | undefined;
    src?.setData(ecoToGeoJSON(ecoAlerts));
  }, [ecoAlerts]);

  // 使用者回報資料
  useEffect(() => {
    const src = mapRef.current?.getSource(REPORT_SOURCE) as GeoJSONSource | undefined;
    src?.setData(reportsToGeoJSON(reports));
  }, [reports]);

  // 選取狀態
  useEffect(() => {
    layerRef.current?.setSelected(selectedSightingId);
    const map = mapRef.current;
    const s = sightings.find((x) => x.id === selectedSightingId);
    if (map && s) map.easeTo({ center: [s.lng, s.lat], zoom: Math.max(map.getZoom(), 14), duration: 700 });
  }, [selectedSightingId, sightings]);

  // 點選位置模式的游標
  useEffect(() => {
    if (mapRef.current) mapRef.current.getCanvas().style.cursor = pickMode ? "crosshair" : "";
  }, [pickMode]);

  // 已選位置的標記
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (!pickedCoords) {
      markerRef.current?.remove();
      markerRef.current = null;
      return;
    }
    if (!markerRef.current) {
      markerRef.current = new maplibregl.Marker({ color: "#f59e0b" }).setLngLat([pickedCoords.lng, pickedCoords.lat]).addTo(map);
    } else {
      markerRef.current.setLngLat([pickedCoords.lng, pickedCoords.lat]);
    }
  }, [pickedCoords]);

  useEffect(() => {
    const src = mapRef.current?.getSource(ROUTE_SOURCE) as GeoJSONSource | undefined;
    src?.setData(routeToGeoJSON(routeCoords ?? []));
  }, [routeCoords]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !focusedReport) return;
    const r = focusedReport.report;
    map.easeTo({ center: [r.lng, r.lat], zoom: Math.max(map.getZoom(), 14.5), duration: 800 });
    openReportPopup(map, [r.lng, r.lat], r, reportPopupRef, onToggleLikeRef, onOpenDetailRef, reportsRef);
  }, [focusedReport]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !focusedInat) return;
    const { item } = focusedInat;
    if (item.lat === null || item.lng === null) return;
    map.easeTo({ center: [item.lng, item.lat], zoom: Math.max(map.getZoom(), 14.5), duration: 800 });
    openInatPopup(map, [item.lng, item.lat], item, reportPopupRef);
  }, [focusedInat]);

  useEffect(() => {
    if (mapRef.current && layerVis) applyVis(mapRef.current, layerVis);
  }, [layerVis]);

  useEffect(() => {
    const src = mapRef.current?.getSource(INAT_SOURCE) as GeoJSONSource | undefined;
    src?.setData(inatToGeoJSON(inatLive));
  }, [inatLive]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    jumpMarkerRef.current?.remove();
    jumpMarkerRef.current = null;
    userMarkerRef.current?.remove();
    userMarkerRef.current = null;

    const routeSrc = map.getSource(JUMP_ROUTE_SOURCE) as GeoJSONSource | undefined;

    if (!jumpTarget) {
      routeSrc?.setData({ type: "FeatureCollection", features: [] });
      return;
    }

    // 建立紅色標記點擊後的彈窗（內含「前往 Google Maps」與「清除標記」）
    const box = document.createElement("div");
    box.style.cssText = "font-size:12px;line-height:1.5;color:#0f172a;min-width:190px;max-width:230px";
    const addLine = (txt: string, bold = false, color = "#0f172a") => {
      const d = document.createElement("div");
      d.textContent = txt;
      if (bold) d.style.fontWeight = "700";
      d.style.color = color;
      box.appendChild(d);
    };
    addLine(`📍 ${jumpTarget.label}`, true, "#b91c1c");
    if (jumpTarget.note) addLine(jumpTarget.note, false, "#334155");

    const distKm = userLocation ? kmDistance(userLocation, jumpTarget) : null;
    if (distKm !== null) {
      const distText = distKm < 1 ? `${Math.round(distKm * 1000)} 公尺` : `${distKm.toFixed(1)} 公里`;
      addLine(`距離你的位置約 ${distText}`, false, "#0369a1");
    } else {
      addLine("點擊下方按鈕可直接用 Google Maps 導航", false, "#64748b");
    }

    const navLink = document.createElement("a");
    const originParam = userLocation ? `&origin=${userLocation.lat},${userLocation.lng}` : "";
    navLink.href = `https://www.google.com/maps/dir/?api=1${originParam}&destination=${jumpTarget.lat},${jumpTarget.lng}`;
    navLink.target = "_blank";
    navLink.rel = "noreferrer";
    navLink.textContent = "🧭 前往（Google Maps 導航）";
    navLink.style.cssText =
      "display:block;margin-top:8px;text-align:center;border-radius:6px;background:#0284c7;color:#ffffff;padding:6px 8px;font-weight:600;text-decoration:none";
    box.appendChild(navLink);

    const clearBtn = document.createElement("button");
    clearBtn.type = "button";
    clearBtn.textContent = "✕ 清除標記與路線";
    clearBtn.style.cssText =
      "display:block;width:100%;margin-top:5px;border:none;border-radius:6px;background:#f1f5f9;color:#475569;padding:4px 8px;font-size:11px;cursor:pointer";
    clearBtn.onclick = (ev) => {
      ev.stopPropagation();
      onClearJumpRef.current?.();
    };
    box.appendChild(clearBtn);

    const popup = new maplibregl.Popup({ offset: 28, closeButton: false }).setDOMContent(box);
    const marker = new maplibregl.Marker({ color: "#ef4444" })
      .setLngLat([jumpTarget.lng, jumpTarget.lat])
      .setPopup(popup)
      .addTo(map);
    marker.getElement().style.cursor = "pointer";
    jumpMarkerRef.current = marker;

    if (userLocation) {
      userMarkerRef.current = new maplibregl.Marker({ color: "#3b82f6", scale: 0.78 })
        .setLngLat([userLocation.lng, userLocation.lat])
        .addTo(map);

      routeSrc?.setData({
        type: "FeatureCollection",
        features: [
          {
            type: "Feature",
            geometry: {
              type: "LineString",
              coordinates: [
                [userLocation.lng, userLocation.lat],
                [jumpTarget.lng, jumpTarget.lat],
              ],
            },
            properties: {},
          },
        ],
      });

      if (distKm !== null && distKm < 40) {
        const b = new maplibregl.LngLatBounds();
        b.extend([userLocation.lng, userLocation.lat]);
        b.extend([jumpTarget.lng, jumpTarget.lat]);
        map.fitBounds(b, { padding: 80, maxZoom: 15, duration: 850 });
        return;
      }
    } else {
      routeSrc?.setData({ type: "FeatureCollection", features: [] });
    }

    map.easeTo({ center: [jumpTarget.lng, jumpTarget.lat], zoom: Math.max(map.getZoom(), 14.5), duration: 850 });
  }, [jumpTarget, userLocation]);
  return <div ref={containerRef} className="h-full w-full" />;
}