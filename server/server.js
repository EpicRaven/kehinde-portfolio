#!/usr/bin/env node
"use strict";

/**
 * Zero-dependency portfolio server.
 * Serves the static site from the parent directory and exposes
 * POST /api/contact which validates and appends to inbox.jsonl.
 *
 * Usage:  node server/server.js [port]
 * Default port: 3000
 */

const http = require("http");
const fs = require("fs");
const path = require("path");
const url = require("url");

const PORT = parseInt(process.argv[2], 10) || 3000;
const STATIC_ROOT = path.join(__dirname, "..");
const INBOX_PATH = path.join(__dirname, "inbox.jsonl");

// --- Simple in-memory rate limiter (per IP, rolling window) ---
const RATE_WINDOW_MS = 60_000; // 1 minute
const RATE_MAX = 5; // 5 requests per minute per IP
const rateMap = new Map();

function rateCheck(ip) {
  const now = Date.now();
  let entries = rateMap.get(ip) || [];
  entries = entries.filter((t) => now - t < RATE_WINDOW_MS);
  if (entries.length >= RATE_MAX) {
    rateMap.set(ip, entries);
    return false;
  }
  entries.push(now);
  rateMap.set(ip, entries);
  return true;
}

// --- MIME types ---
const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".txt": "text/plain; charset=utf-8",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
};

// --- Helpers ---
function sendJSON(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(body),
  });
  res.end(body);
}

function sendFile(res, filePath) {
  const ext = path.extname(filePath).toLowerCase();
  const mime = MIME[ext] || "application/octet-stream";

  // Don't serve server files
  if (filePath.startsWith(path.join(STATIC_ROOT, "server") + path.sep)) {
    sendJSON(res, 403, { error: "Forbidden" });
    return;
  }

  fs.stat(filePath, (err, stat) => {
    if (err || !stat.isFile()) {
      sendJSON(res, 404, { error: "Not found" });
      return;
    }
    res.writeHead(200, { "Content-Type": mime });
    fs.createReadStream(filePath).pipe(res);
  });
}

// --- Contact form validation ---
function validateContact(data) {
  const errors = [];

  const name = (data.name || "").toString().trim();
  const email = (data.email || "").toString().trim();
  const message = (data.message || "").toString().trim();

  if (!name) {
    errors.push({ field: "name", message: "Name is required." });
  } else if (name.length > 200) {
    errors.push({ field: "name", message: "Name must be 200 characters or fewer." });
  }

  if (!email) {
    errors.push({ field: "email", message: "Email is required." });
  } else if (email.length > 300) {
    errors.push({ field: "email", message: "Email must be 300 characters or fewer." });
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.push({ field: "email", message: "Please enter a valid email address." });
  }

  if (!message) {
    errors.push({ field: "message", message: "Message is required." });
  } else if (message.length > 5000) {
    errors.push({ field: "message", message: "Message must be 5000 characters or fewer." });
  }

  return { name, email, message, errors };
}

function appendInbox(entry, cb) {
  const line = JSON.stringify(entry) + "\n";
  fs.appendFile(INBOX_PATH, line, cb);
}

// --- Request handler ---
function handler(req, res) {
  const parsed = url.parse(req.url, true);
  const pathname = parsed.pathname;

  // CORS for local dev (harmless on static hosts that don't proxy)
  res.setHeader("Access-Control-Allow-Origin", "*");

  // --- API: POST /api/contact ---
  if (pathname === "/api/contact" && req.method === "POST") {
    const ip =
      (req.headers["x-forwarded-for"] || "").split(",")[0].trim() ||
      req.socket.remoteAddress ||
      "unknown";

    if (!rateCheck(ip)) {
      sendJSON(res, 429, { error: "Too many requests. Please try again in a minute." });
      return;
    }

    let raw = "";
    let tooBig = false;
    req.on("data", (chunk) => {
      raw += chunk;
      if (raw.length > 100_000) {
        tooBig = true;
        req.destroy();
      }
    });
    req.on("end", () => {
      if (tooBig) {
        sendJSON(res, 413, { error: "Payload too large." });
        return;
      }

      let data;
      try {
        data = JSON.parse(raw);
      } catch {
        sendJSON(res, 400, { error: "Invalid JSON body." });
        return;
      }

      const { name, email, message, errors } = validateContact(data);
      if (errors.length) {
        sendJSON(res, 422, { error: "Validation failed.", errors });
        return;
      }

      const entry = {
        name,
        email,
        message,
        ip,
        timestamp: new Date().toISOString(),
      };

      appendInbox(entry, (err) => {
        if (err) {
          console.error("Inbox write error:", err);
          sendJSON(res, 500, { error: "Could not save message. Please try again later." });
          return;
        }
        sendJSON(res, 200, { ok: true, message: "Thanks! Your message has been received." });
      });
    });
    req.on("error", () => {
      sendJSON(res, 400, { error: "Request error." });
    });
    return;
  }

  // --- API: other methods on /api/contact ---
  if (pathname === "/api/contact") {
    sendJSON(res, 405, { error: "Method not allowed." });
    return;
  }

  // --- Static files ---
  let safePath = decodeURIComponent(pathname);
  if (safePath === "/" || safePath === "") {
    safePath = "/index.html";
  }

  // Prevent path traversal
  const resolved = path.join(STATIC_ROOT, safePath);
  if (!resolved.startsWith(STATIC_ROOT)) {
    sendJSON(res, 403, { error: "Forbidden" });
    return;
  }

  sendFile(res, resolved);
}

// --- Start ---
const server = http.createServer(handler);
server.listen(PORT, () => {
  console.log(`Portfolio server running at http://localhost:${PORT}`);
  console.log(`Serving from: ${STATIC_ROOT}`);
  console.log(`Contact inbox: ${INBOX_PATH}`);
  console.log("Press Ctrl+C to stop.");
});

server.on("error", (err) => {
  if (err.code === "EADDRINUSE") {
    console.error(`Port ${PORT} is already in use. Try a different port: node server/server.js <port>`);
  } else {
    console.error("Server error:", err);
  }
  process.exit(1);
});
