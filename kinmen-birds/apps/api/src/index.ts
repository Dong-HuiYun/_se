import { Hono } from "hono";
import { cors } from "hono/cors";
import type { AppEnv } from "./env";
import { birdsRoute } from "./routes/birds";
import { sightingsRoute } from "./routes/sightings";
import { reportsRoute } from "./routes/reports";
import { mediaRoute } from "./routes/media";
import { adminRoute } from "./routes/admin";
import { aiRoute } from "./routes/ai";

const app = new Hono<AppEnv>();

app.use(
  "/api/*",
  cors({
    origin: (origin, c) =>
      origin === c.env.ALLOWED_ORIGIN || origin?.startsWith("http://localhost:") ? origin : null,
    allowMethods: ["GET", "POST", "PATCH", "OPTIONS"],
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

app.onError((err, c) => {
  console.error(err);
  return c.json({ error: "Internal Server Error" }, 500);
});

export default app;