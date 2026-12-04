const http = require("node:http"),
  fs = require("node:fs"),
  path = require("node:path");
const { initialiseCentre } = require("./occupancy.cjs");
let centres = [
  {
    id: "maxwell",
    name: "Maxwell Food Centre",
    address: "1 Kadayanallur Street",
    lat: 1.2803,
    lng: 103.8448,
    crowd: 72,
  },
  {
    id: "chinatown",
    name: "Chinatown Complex",
    address: "335 Smith Street",
    lat: 1.2825,
    lng: 103.8424,
    crowd: 85,
  },
  {
    id: "tiong",
    name: "Tiong Bahru Market",
    address: "30 Seng Poh Road",
    lat: 1.2847,
    lng: 103.8322,
    crowd: 39,
  },
  {
    id: "oldairport",
    name: "Old Airport Road Food Centre",
    address: "51 Old Airport Road",
    lat: 1.3082,
    lng: 103.8857,
    crowd: 53,
  },
  {
    id: "amoy",
    name: "Amoy Street Food Centre",
    address: "7 Maxwell Road",
    lat: 1.2793,
    lng: 103.8465,
    crowd: 31,
  },
];
const pilot = centres.map((c) => ({ ...c, seatingEnabled: true }));
centres = pilot;
let catalogue = {
  message: "Loading NEA directory. Showing five pilot centres.",
};
const file = path.join(__dirname, "state.json");
let seats = Object.create(null),
  seeded = new Set();
try {
  const saved = JSON.parse(fs.readFileSync(file, "utf8"));
  if (saved.version === 2 && saved.seats) {
    Object.assign(seats, saved.seats);
    seeded = new Set(saved.seededCentres || []);
  } else Object.assign(seats, saved);
} catch (e) {
  if (e.code !== "ENOENT") throw e;
}
function persist() {
  fs.writeFileSync(
    file + ".tmp",
    JSON.stringify({ version: 2, seats, seededCentres: [...seeded] }),
  );
  fs.renameSync(file + ".tmp", file);
}
function initialiseAll() {
  for (const c of centres) initialiseCentre(c, seats, seeded);
  persist();
}
initialiseAll();
const clients = new Set();
const snapshot = () => ({ centres, seats, catalogue });
function broadcast() {
  for (const r of clients)
    r.write("data: " + JSON.stringify(snapshot()) + "\n\n");
}
function json(r, status, data) {
  r.writeHead(status, {
    "Content-Type": "application/json",
    "Cache-Control": "no-store",
  });
  r.end(JSON.stringify(data));
}
http
  .createServer(async (q, r) => {
    let u = new URL(q.url, "http://localhost");
    if (u.pathname === "/api/state") return json(r, 200, snapshot());
    if (u.pathname === "/api/events") {
      r.writeHead(200, {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      });
      r.write("data: " + JSON.stringify(snapshot()) + "\n\n");
      clients.add(r);
      r.on("close", () => clients.delete(r));
      return;
    }
    if (u.pathname === "/api/seat" && q.method === "POST") {
      try {
        let s = "";
        for await (const b of q) {
          s += b;
          if (s.length > 4096) return json(r, 413, { error: "Too large" });
        }
        let { seat, user, action } = JSON.parse(s);
        if (
          !Object.hasOwn(seats, seat) ||
          typeof user !== "string" ||
          !/^[a-f0-9-]{36}$/.test(user) ||
          !["in", "out"].includes(action)
        )
          return json(r, 400, { error: "Invalid seat or request" });
        if (action === "in") {
          if (seats[seat] && seats[seat] !== user)
            return json(r, 409, { error: "Seat already occupied" });
          if (Object.entries(seats).some(([k, v]) => v === user && k !== seat))
            return json(r, 409, { error: "Release your current seat first" });
          seats[seat] = user;
        } else {
          if (seats[seat] !== user)
            return json(r, 403, {
              error: "Only the person checked in can release this seat",
            });
          seats[seat] = null;
        }
        persist();
        broadcast();
        return json(r, 200, snapshot());
      } catch (e) {
        return json(r, 400, { error: "Request failed" });
      }
    }
    if (q.method !== "GET")
      return json(r, 405, { error: "Method not allowed" });
    const root = path.resolve(__dirname, "dist");
    let p = path.resolve(
      root,
      "." + (u.pathname === "/" ? "/index.html" : u.pathname),
    );
    if (!p.startsWith(root + path.sep))
      return json(r, 404, { error: "Not found" });
    try {
      const data = fs.readFileSync(p);
      r.writeHead(200, {
        "Content-Type":
          {
            ".html": "text/html",
            ".js": "text/javascript",
            ".css": "text/css",
            ".json": "application/json",
            ".svg": "image/svg+xml",
            ".png": "image/png",
          }[path.extname(p)] || "application/octet-stream",
      });
      r.end(data);
    } catch {
      return json(r, 404, {
        error: "Not found. Run npm run build first, or use Vite dev server.",
      });
    }
  })
  .listen(process.env.PORT || 3000, "0.0.0.0", () =>
    console.log("Seatable: http://localhost:" + (process.env.PORT || 3000)),
  );

const cache = path.join(__dirname, "hawkers-cache.json");
const dataset =
  "https://api-open.data.gov.sg/v1/public/api/datasets/d_4a086da0a5553be1d89383cd90d07ecd/poll-download";
function stableHash(s) {
  let h = 0;
  for (const ch of s) h = (Math.imul(h, 31) + ch.charCodeAt(0)) >>> 0;
  return h;
}
function installCatalogue(raw, fromCache = false) {
  if (raw.type !== "FeatureCollection" || !Array.isArray(raw.features))
    throw Error("Invalid GeoJSON");
  const seen = new Set(),
    all = [];
  for (const f of raw.features) {
    const p = f.properties || {},
      coords = f.geometry?.coordinates;
    if (f.geometry?.type !== "Point" || !Array.isArray(coords)) continue;
    const [lng, lat] = coords;
    if (
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      lat < 1 ||
      lat > 2 ||
      lng < 103 ||
      lng > 105
    )
      continue;
    const name = String(p.NAME || p.ADDRESSBUILDINGNAME || "").trim();
    if (!name) continue;
    const address = String(
      p.ADDRESS_MYENV ||
        [p.ADDRESSBLOCKHOUSENUMBER, p.ADDRESSSTREETNAME, p.ADDRESSPOSTALCODE]
          .filter(Boolean)
          .join(" "),
    );
    const existing = pilot.find(
      (c) =>
        Math.abs(c.lat - lat) < 0.002 &&
        Math.abs(c.lng - lng) < 0.002 &&
        name
          .toLowerCase()
          .includes(
            {
              maxwell: "maxwell",
              chinatown: "chinatown",
              tiong: "tiong bahru",
              oldairport: "old airport",
              amoy: "amoy",
            }[c.id],
          ),
    );
    const id =
      existing?.id ||
      "nea-" +
        (p.OBJECTID ?? Buffer.from(name + "|" + address).toString("hex"));
    if (seen.has(id)) continue;
    seen.add(id);
    all.push({
      ...existing,
      id,
      name,
      address,
      lat,
      lng,
      seatingEnabled: true,
      crowd: existing?.crowd ?? 25 + (stableHash(id) % 61),
      layout:
        existing?.id === "maxwell"
          ? "classic"
          : ["classic", "side-stalls", "central-aisle"][stableHash(id) % 3],
      status: p.STATUS || null,
    });
  }
  if (!all.length) throw Error("Empty directory");
  centres = [...all, ...pilot.filter((c) => !seen.has(c.id))];
  initialiseAll();
  catalogue = {
    message: `${all.length} NEA records${fromCache ? " (cached)" : ""}. Seating directory available for all centres.`,
  };
  broadcast();
}
try {
  installCatalogue(JSON.parse(fs.readFileSync(cache)), true);
} catch {}
async function refreshCatalogue() {
  try {
    let result;
    for (let i = 0; i < 4; i++) {
      const r = await fetch(dataset, { signal: AbortSignal.timeout(15000) });
      if (!r.ok) throw Error("NEA HTTP " + r.status);
      result = await r.json();
      if (result.data?.url) break;
      await new Promise((r) => setTimeout(r, 1500));
    }
    if (!result?.data?.url) throw Error("Download unavailable");
    const r = await fetch(result.data.url, {
      signal: AbortSignal.timeout(20000),
    });
    if (!r.ok) throw Error("Dataset HTTP " + r.status);
    const raw = await r.json();
    installCatalogue(raw);
    fs.writeFileSync(cache, JSON.stringify(raw));
  } catch (e) {
    catalogue = {
      message:
        centres.length > 5
          ? "NEA refresh unavailable; showing cached directory."
          : "NEA directory unavailable; showing five pilot centres. Restart server to retry.",
    };
    broadcast();
    console.warn("NEA directory:", e.message);
  }
}
refreshCatalogue();
setInterval(refreshCatalogue, 6 * 60 * 60 * 1000).unref();
