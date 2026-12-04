import { useEffect, useRef } from "react";
import maplibregl from "maplibre-gl";
import type { FilterSpecification, GeoJSONSource } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import type { BirdDto, LatLng, ObservationsFile, ReportDto, SightingDto } from "@kinmen/shared";
import { mediaUrl } from "../../api/client";
import { BirdLayer } from "../three/BirdLayer";

const STYLE_URL = "https://tiles.openfreemap.org/styles/liberty";
const HOME = { center: [118.36, 24.45] as [number, number], zoom: 11.2, pitch: 40 };

const REPORT_SOURCE = "reports";
const REPORT_LAYER = "reports-circle";
const HEAT_SOURCE = "observations";
const HEAT_LAYER = "observations-heat";

type GeoData = Parameters<GeoJSONSource["setData"]>[0];

const reportsToGeoJSON = (reports: ReportDto[]): GeoData => ({
  type: "FeatureCollection",
  features: reports.map((r) => ({
    type: "Feature" as const,
    geometry: { type: "Point" as const, coordinates: [r.lng, r.lat] },
    properties: {
      birdName: r.nameZh,
      count: r.count,
      observedAt: r.observedAt,
      observer: r.observerName ?? "",
      notes: r.notes ?? "",
      photoKey: r.photoKey ?? "",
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
const heatFilter = (o: ObservationsFile | null, slug: string | null): FilterSpecification | null =>
  slug ? ["==", ["get", "s"], o?.species.indexOf(slug) ?? -1] : null;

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
}

export default function KinmenMap({
  birds, sightings, reports, observations, filterSlug, selectedSightingId, onPick, pickMode, pickedCoords, onMapPick,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const layerRef = useRef<BirdLayer | null>(null);
  const markerRef = useRef<maplibregl.Marker | null>(null);
  const didMount = useRef(false);

  // 事件處理器與 load 回呼只註冊一次，所以用 ref 取得最新的 props
  const onPickRef = useRef(onPick);
  const onMapPickRef = useRef(onMapPick);
  const pickModeRef = useRef(pickMode);
  const reportsRef = useRef(reports);
  const obsRef = useRef(observations);
  const filterRef = useRef(filterSlug);
  onPickRef.current = onPick;
  onMapPickRef.current = onMapPick;
  pickModeRef.current = pickMode;
  reportsRef.current = reports;
  obsRef.current = observations;
  filterRef.current = filterSlug;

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
        filter: heatFilter(obsRef.current, filterRef.current) ?? undefined,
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
      map.addLayer(layer);
    });

    map.on("click", (e) => {
      if (pickModeRef.current) {
        onMapPickRef.current({ lat: e.lngLat.lat, lng: e.lngLat.lng });
        return;
      }
      onPickRef.current(layer.pick(e.point));
    });

    // 回報圓點的資訊視窗（用 textContent / DOM API 建立，避免 XSS）
    map.on("click", REPORT_LAYER, (e) => {
      if (pickModeRef.current) return;
      const props = e.features?.[0]?.properties;
      if (!props) return;

      const box = document.createElement("div");
      box.style.cssText = "font-size:12px;line-height:1.5;color:#0f172a";
      const line = (text: string, bold = false) => {
        const el = document.createElement("div");
        el.textContent = text;
        if (bold) el.style.fontWeight = "600";
        box.appendChild(el);
      };
      line(`${props.birdName} × ${props.count}`, true);
      line(new Date(String(props.observedAt)).toLocaleString("zh-TW"));
      if (props.observer) line(`回報者：${props.observer}`);
      if (props.notes) line(String(props.notes));
      if (props.photoKey) {
        const img = document.createElement("img");
        img.src = mediaUrl(String(props.photoKey)) ?? "";
        img.alt = "回報照片";
        img.loading = "lazy";
        img.style.cssText = "margin-top:6px;width:200px;max-width:100%;border-radius:6px";
        img.onerror = () => img.remove();
        box.appendChild(img);
      }

      new maplibregl.Popup({ offset: 10, closeButton: false }).setLngLat(e.lngLat).setDOMContent(box).addTo(map);
    });

    map.on("mousemove", (e) => {
      const overReport = map.getLayer(REPORT_LAYER)
        ? map.queryRenderedFeatures(e.point, { layers: [REPORT_LAYER] }).length > 0
        : false;
      map.getCanvas().style.cursor = pickModeRef.current ? "crosshair" : layer.pick(e.point) || overReport ? "pointer" : "";
    });

    mapRef.current = map;
    layerRef.current = layer;
    return () => {
      markerRef.current?.remove();
      markerRef.current = null;
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
    };
  }, []);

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
    if (map?.getLayer(HEAT_LAYER)) map.setFilter(HEAT_LAYER, heatFilter(observations, filterSlug));
  }, [observations, filterSlug]);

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

  return <div ref={containerRef} className="h-full w-full" />;
}
