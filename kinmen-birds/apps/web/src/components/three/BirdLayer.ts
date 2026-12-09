import * as THREE from "three";
import { MercatorCoordinate } from "maplibre-gl";
import type { CustomLayerInterface, CustomRenderMethodInput, Map as MlMap } from "maplibre-gl";
import type { BirdDto, SightingDto, TimeOfDay } from "@kinmen/shared";
import { animateBird, buildBirdModel, disposeModel, type BirdAction } from "./birdModel";
import { placeSightings } from "../../lib/placement";

const ORIGIN_LNGLAT: [number, number] = [118.35, 24.45];
const ACTION_DURATION: Record<BirdAction, number> = {
  idle: 1,
  fly: 2.0,
  nod: 1.2,
  flap: 1.4,
  peck: 1.6,
};

export class BirdLayer implements CustomLayerInterface {
  readonly id = "bird-3d";
  readonly type = "custom" as const;
  readonly renderingMode = "3d" as const;

  private map?: MlMap;
  private renderer?: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.Camera();
  private ambient = new THREE.AmbientLight(0xffffff, 1.2);
  private sun = new THREE.DirectionalLight(0xffffff, 1.6);
  private models = new Map<number, THREE.Group>();
  private actions = new Map<number, { type: BirdAction; start: number }>();
  private sightings: SightingDto[] = [];
  private selectedId: number | null = null;
  private origin = MercatorCoordinate.fromLngLat(ORIGIN_LNGLAT, 0);
  private unit = this.origin.meterInMercatorCoordinateUnits();
  private visible = true;
  
  constructor() {
    this.scene.add(this.ambient);
    this.sun.position.set(-1, -1.5, 2.5);
    this.scene.add(this.sun);
  }

  setData(birds: BirdDto[], sightings: SightingDto[]) {
    for (const g of this.models.values()) {
      this.scene.remove(g);
      disposeModel(g);
    }
    this.models.clear();
    this.actions.clear();
    this.sightings = sightings;

    const scaleBySlug = new Map(birds.map((b) => [b.slug, b.modelScale]));
    for (const s of sightings) {
      const g = buildBirdModel(s.birdSlug, scaleBySlug.get(s.birdSlug) ?? 1);
      this.scene.add(g);
      this.models.set(s.id, g);
    }
    this.map?.triggerRepaint();
  }

  setSelected(id: number | null) {
    this.selectedId = id;
    if (id !== null) this.triggerAction(id, "fly");
    this.map?.triggerRepaint();
  }

  setTimeOfDay(tod: TimeOfDay) {
    if (tod === "dawn") {
      this.ambient.color.setHex(0xdbeafe);
      this.ambient.intensity = 1.05;
      this.sun.color.setHex(0xfdba74);
      this.sun.intensity = 1.65;
    } else if (tod === "dusk") {
      this.ambient.color.setHex(0xe9d5ff);
      this.ambient.intensity = 0.95;
      this.sun.color.setHex(0xf97316);
      this.sun.intensity = 1.9;
    } else if (tod === "night") {
      this.ambient.color.setHex(0x93c5fd);
      this.ambient.intensity = 0.75;
      this.sun.color.setHex(0xbfdbfe);
      this.sun.intensity = 1.1;
    } else {
      this.ambient.color.setHex(0xffffff);
      this.ambient.intensity = 1.2;
      this.sun.color.setHex(0xffffff);
      this.sun.intensity = 1.6;
    }
    this.map?.triggerRepaint();
  }

  triggerAction(id: number, type: BirdAction) {
    this.actions.set(id, { type, start: performance.now() / 1000 });
    this.map?.triggerRepaint();
  }

  setVisible(v: boolean) {
    this.visible = v;
    this.map?.triggerRepaint();
  }

  pick(point: { x: number; y: number }): SightingDto | null {
    if (!this.map || !this.visible) return null;
    let best: SightingDto | null = null;
    let bestD = Infinity;
    for (const p of placeSightings(this.sightings, this.map.getZoom())) {
      const sp = this.map.project([p.lng, p.lat]);
      const d = Math.hypot(sp.x - point.x, sp.y - point.y);
      if (d < p.px * 0.75 && d < bestD) {
        best = p.sighting;
        bestD = d;
      }
    }
    return best;
  }

  onAdd(map: MlMap, gl: WebGLRenderingContext | WebGL2RenderingContext) {
    this.map = map;
    this.renderer = new THREE.WebGLRenderer({ canvas: map.getCanvas(), context: gl, antialias: true });
    this.renderer.autoClear = false;
  }

  onRemove() {
    this.renderer?.dispose();
    this.renderer = undefined;
    this.map = undefined;
  }

  render(_gl: WebGLRenderingContext | WebGL2RenderingContext, args: CustomRenderMethodInput) {
    if (!this.map || !this.renderer || !this.visible) return;
    const t = performance.now() / 1000;
    const placed = placeSightings(this.sightings, this.map.getZoom());

    placed.forEach((p, i) => {
      const g = this.models.get(p.sighting.id);
      if (!g) return;
      const m = MercatorCoordinate.fromLngLat([p.lng, p.lat], 0);
      const x = (m.x - this.origin.x) / this.unit;
      const y = -(m.y - this.origin.y) / this.unit;

      let act = this.actions.get(p.sighting.id);
      let progress = 0;
      let actionType: BirdAction = "idle";
      if (act) {
        const dur = ACTION_DURATION[act.type];
        progress = (t - act.start) / dur;
        if (progress >= 1) {
          this.actions.delete(p.sighting.id);
          act = undefined;
        } else {
          actionType = act.type;
        }
      }

      const flyLift = animateBird(g, actionType, progress, t + i);
      const k = p.sizeM * (g.userData.modelScale as number) * (p.sighting.id === this.selectedId ? 1.45 : 1);
      g.scale.setScalar(k);
      g.position.set(x, y, k * (0.1 + 0.04 * Math.sin(t * 2 + i) + flyLift * 1.4));
      g.rotation.z = t * 0.5 + i + (actionType === "fly" ? progress * Math.PI * 2 : 0);
    });

    const mainMatrix = new THREE.Matrix4().fromArray(args.defaultProjectionData.mainMatrix);
    const local = new THREE.Matrix4()
      .makeTranslation(this.origin.x, this.origin.y, this.origin.z)
      .scale(new THREE.Vector3(this.unit, -this.unit, this.unit));
    this.camera.projectionMatrix = mainMatrix.multiply(local);

    this.renderer.resetState();
    this.renderer.render(this.scene, this.camera);
    this.map.triggerRepaint();
  }
}