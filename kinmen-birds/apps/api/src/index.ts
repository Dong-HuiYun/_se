import { Hono } from "hono";
import { cors } from "hono/cors";
import type { AppEnv } from "./env";
import { birdsRoute } from "./routes/birds";
import { sightingsRoute } from "./routes/sightings";
import { reportsRoute } from "./routes/reports";
import { mediaRoute } from "./routes/media";
import { adminRoute } from "./routes/admin";
import { aiRoute } from "./routes/ai";
import { quizRoute } from "./routes/quiz";
import { inatRoute } from "./routes/inat";
import { syncKinmenInat } from "./services/inatSync";
import type { Bindings } from "./env";
export { LiveHub } from "./do/LiveHub";
import { weatherRoute } from "./routes/weather";
import { ecoRoute } from "./routes/eco";
import { communityRoute } from "./routes/community";

const app = new Hono<AppEnv>();

app.use(
  "/api/*",
  cors({
    origin: (origin, c) =>
      origin === c.env.ALLOWED_ORIGIN || origin?.startsWith("http://localhost:") ? origin : null,
    allowMethods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allowHeaders: ["Content-Type", "Authorization"],
  })
);

app.get("/api/health", (c) => c.json({ ok: true }));
app.route("/api/birds", birdsRoute);
app.route("/api/sightings", sightingsRoute);
app.route("/api/reports", reportsRoute);
app.route("/api/media", mediaRoute);
app.route("/api/admin", adminRoute);
app.route("/api/ai", aiRoute);
app.route("/api/weather", weatherRoute);
app.route("/api/eco-alerts", ecoRoute);
app.route("/api/community", communityRoute);

app.onError((err, c) => {
  console.error(err);
  return c.json({ error: "Internal Server Error" }, 500);
});
app.route("/api/quiz", quizRoute);
app.route("/api/inat-live", inatRoute);

export default {
  async fetch(request: Request, env: Bindings, ctx: ExecutionContext) {
    const url = new URL(request.url);
    if (url.pathname === "/api/live" && request.headers.get("Upgrade") === "websocket") {
      const origin = request.headers.get("Origin");
      const allowed = !origin || origin === env.ALLOWED_ORIGIN || origin.startsWith("http://localhost:");
      if (!allowed) return new Response("Forbidden", { status: 403 });
      if (!env.LIVE_HUB) return new Response("LiveHub not configured", { status: 503 });
      const stub = env.LIVE_HUB.get(env.LIVE_HUB.idFromName("kinmen-global"));
      return stub.fetch(request);
    }
    return app.fetch(request, env, ctx);
  },
  scheduled(_controller: unknown, env: Bindings, ctx: ExecutionContext) {
    ctx.waitUntil(syncKinmenInat(env));
  },
};