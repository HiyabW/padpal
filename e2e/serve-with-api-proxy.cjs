/**
 * Static file server for `dist/` with SPA fallback and a same-origin
 * `/api/*` reverse proxy to the PadPal API (avoids CORS + credentials).
 */
const http = require("http");
const https = require("https");
const fs = require("fs");
const path = require("path");
const { URL } = require("url");

const PORT = Number(process.env.E2E_PORT || 4173);
const API_ORIGIN = process.env.E2E_API_ORIGIN || "https://palpal-api.onrender.com";
const DIST = path.resolve(__dirname, "..", "dist");

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".bin": "application/octet-stream",
  ".txt": "text/plain",
  ".webp": "image/webp",
  ".map": "application/json",
};

function sendFile(res, filePath) {
  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
  fs.createReadStream(filePath).pipe(res);
}

function proxyApi(req, res) {
  const target = new URL(req.url.replace(/^\/api/, "") || "/", API_ORIGIN);
  const headers = {
    host: target.host,
    accept: req.headers.accept || "application/json",
    "content-type": req.headers["content-type"] || "application/json",
  };
  if (req.headers.authorization) {
    headers.authorization = req.headers.authorization;
  }
  if (req.headers.cookie) {
    headers.cookie = req.headers.cookie;
  }
  if (req.headers["content-length"]) {
    headers["content-length"] = req.headers["content-length"];
  }

  const upstream = https.request(
    target,
    { method: req.method, headers },
    (proxyRes) => {
      const outHeaders = { ...proxyRes.headers };
      delete outHeaders["access-control-allow-origin"];
      delete outHeaders["access-control-allow-credentials"];
      res.writeHead(proxyRes.statusCode || 502, outHeaders);
      proxyRes.pipe(res);
    }
  );

  upstream.on("error", (err) => {
    console.error("[e2e-proxy] upstream error", err.message);
    res.writeHead(502, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: { message: err.message } }));
  });

  req.pipe(upstream);
}

const server = http.createServer((req, res) => {
  if (!req.url) {
    res.writeHead(400);
    res.end("Bad request");
    return;
  }

  if (req.url.startsWith("/api/") || req.url === "/api") {
    proxyApi(req, res);
    return;
  }

  const urlPath = decodeURIComponent(req.url.split("?")[0]);
  const safePath = path
    .normalize(urlPath)
    .replace(/^(\.\.[/\\])+/, "")
    .replace(/^[/\\]+/, "");
  const candidate = path.join(DIST, safePath);
  const filePath =
    safePath && fs.existsSync(candidate) && fs.statSync(candidate).isFile()
      ? candidate
      : path.join(DIST, "index.html");

  if (!fs.existsSync(filePath)) {
    res.writeHead(404);
    res.end("Not found");
    return;
  }

  sendFile(res, filePath);
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(
    `[e2e-proxy] http://127.0.0.1:${PORT}  (API → ${API_ORIGIN} via /api)`
  );
});
