import { useEffect, useRef } from "react";
import maplibregl from "maplibre-gl";
import type { GeoJSONSource } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import type { BirdDto, LatLng, ReportDto, SightingDto } from "@kinmen/shared";
import { BirdLayer } from "../three/BirdLayer";
import { mediaUrl } from "../../api/client";

const STYLE_URL = "https://tiles.openfreemap.org/styles/liberty";
const REPORT_SOURCE = "reports";
const REPORT_LAYER = "reports-circle";

type GeoData = Parameters<GeoJSONSource["setData"]>[0];

const toGeoJSON = (reports: ReportDto[]): GeoData => ({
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

interface Props {
  birds: BirdDto[];
  sightings: SightingDto[];
  reports: ReportDto[];
  selectedSightingId: number | null;
  onPick: (s: SightingDto | null) => void;
  pickMode: boolean;
  pickedCoords: LatLng | null;
  onMapPick: (c: LatLng) => void;
}

export default function KinmenMap({
  birds, sightings, reports, selectedSightingId, onPick, pickMode, pickedCoords, onMapPick,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const layerRef = useRef<BirdLayer | null>(null);
  const markerRef = useRef<maplibregl.Marker | null>(null);

  // 事件處理器只註冊一次，所以用 ref 取得最新的 props
  const onPickRef = useRef(onPick);
  const onMapPickRef = useRef(onMapPick);
  const pickModeRef = useRef(pickMode);
  const reportsRef = useRef(reports);
  onPickRef.current = onPick;
  onMapPickRef.current = onMapPick;
  pickModeRef.current = pickMode;
  reportsRef.current = reports;

  // 初始化地圖（只一次）
  useEffect(() => {
    const map = new maplibregl.Map({
      container: containerRef.current!,
      style: STYLE_URL,
      center: [118.36, 24.45],
      zoom: 11.2,
      pitch: 40,
      maxPitch: 70,
    });
    const layer = new BirdLayer();

    map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), "top-right");

    map.on("load", () => {
      // 使用者回報圖層（琥珀色圓點），先加入，3D 鳥類疊在上面
      map.addSource(REPORT_SOURCE, { type: "geojson", data: toGeoJSON(reportsRef.current) });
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

    // 回報圓點的資訊視窗（用 textContent 建立 DOM，避免 XSS）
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

  // 鳥類資料：更新模型並縮放到範圍
  useEffect(() => {
    layerRef.current?.setData(birds, sightings);

    const map = mapRef.current;
    if (!map || sightings.length === 0) return;
    const bounds = new maplibregl.LngLatBounds();
    sightings.forEach((s) => bounds.extend([s.lng, s.lat]));
    map.fitBounds(bounds, { padding: 90, maxZoom: 14, duration: 900 });
  }, [birds, sightings]);

  // 使用者回報資料
  useEffect(() => {
    const src = mapRef.current?.getSource(REPORT_SOURCE) as GeoJSONSource | undefined;
    src?.setData(toGeoJSON(reports));
  }, [reports]);

  // 選取狀態
  useEffect(() => {
    layerRef.current?.setSelected(selectedSightingId);
    const map = mapRef.current;
    const s = sightings.find((x) => x.id === selectedSightingId);
    if (map && s) map.easeTo({ center: [s.lng, s.lat], zoom: Math.max(map.getZoom(), 14), duration: 700 });
  }, [selectedSightingId, sightings]);

  // 點選模式的游標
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