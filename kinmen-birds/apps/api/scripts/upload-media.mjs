import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, extname, relative, sep } from "node:path";

const baseArg = process.argv.find((a) => a.startsWith("--base="));
const BASE = baseArg ? baseArg.slice("--base=".length) : "http://localhost:8787";
const TOKEN = process.env.ADMIN_TOKEN ?? "dev-admin-token-change-me";

const TYPES = {
  ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp",
  ".mp3": "audio/mpeg", ".glb": "model/gltf-binary",
};

function* walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) yield* walk(p);
    else yield p;
  }
}

let failed = 0;
for (const file of walk("media")) {
  const type = TYPES[extname(file).toLowerCase()];
  if (!type) { console.log(`skip  ${file}`); continue; }

  const key = relative("media", file).split(sep).join("/");
  const res = await fetch(`${BASE}/api/admin/media/${key}`, {
    method: "PUT",
    headers: { Authorization: `Bearer ${TOKEN}`, "Content-Type": type },
    body: readFileSync(file),
  });

  if (res.ok) console.log(`ok    ${key}`);
  else { failed++; console.log(`FAIL  ${key}  ${res.status} ${await res.text()}`); }
}
process.exit(failed ? 1 : 0);