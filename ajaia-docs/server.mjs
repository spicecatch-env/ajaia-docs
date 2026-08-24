import { createServer } from "node:http";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join, extname } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL(".", import.meta.url));
const storePath = join(root, "data", "store.json");
const dist = join(root, "dist");
const types = { ".html": "text/html", ".js": "application/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".json": "application/json" };
const readStore = async () => JSON.parse(await readFile(storePath, "utf8"));
const send = (res, status, data) => { res.writeHead(status, { "Content-Type": "application/json" }); res.end(JSON.stringify(data)); };
const canAccess = (doc, userId) => doc.ownerId === userId || doc.sharedWith.some((share) => share.userId === userId);
const body = (req) => new Promise((resolve, reject) => { let value = ""; req.on("data", (chunk) => value += chunk); req.on("end", () => { try { resolve(value ? JSON.parse(value) : {}); } catch { reject(new Error("Invalid JSON")); } }); });

createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");
  try {
    if (url.pathname === "/api/state" && req.method === "GET") return send(res, 200, await readStore());
    if (url.pathname === "/api/documents" && req.method === "POST") {
      const data = await body(req); const store = await readStore();
      if (!data.ownerId || !data.title?.trim()) return send(res, 400, { error: "A title and owner are required." });
      const doc = { id: crypto.randomUUID(), title: data.title.trim(), content: data.content || "<p></p>", ownerId: data.ownerId, sharedWith: [], updatedAt: new Date().toISOString() };
      store.documents.unshift(doc); await writeFile(storePath, JSON.stringify(store, null, 2)); return send(res, 201, doc);
    }
    const match = url.pathname.match(/^\/api\/documents\/([^/]+)(?:\/(share))?$/);
    if (match && req.method === "PATCH") {
      const data = await body(req); const store = await readStore(); const doc = store.documents.find((item) => item.id === match[1]);
      if (!doc) return send(res, 404, { error: "Document not found." });
      if (match[2]) { if (doc.ownerId !== data.currentUserId) return send(res, 403, { error: "Only the owner can manage sharing." }); if (!data.userId || data.userId === doc.ownerId) return send(res, 400, { error: "Choose a different teammate." }); const existing = doc.sharedWith.find((item) => item.userId === data.userId); if (existing) existing.permission = data.permission || "edit"; else doc.sharedWith.push({ userId: data.userId, permission: data.permission || "edit" }); }
      else { if (!canAccess(doc, data.currentUserId)) return send(res, 403, { error: "You no longer have access to this document." }); const share = doc.sharedWith.find((item) => item.userId === data.currentUserId); if (share?.permission === "view") return send(res, 403, { error: "This document is view-only." }); if (typeof data.title === "string" && data.title.trim()) doc.title = data.title.trim(); if (typeof data.content === "string") doc.content = data.content; }
      doc.updatedAt = new Date().toISOString(); await writeFile(storePath, JSON.stringify(store, null, 2)); return send(res, 200, doc);
    }
    if (url.pathname === "/api/import" && req.method === "POST") { const data = await body(req); if (!data.name?.match(/\.(txt|md)$/i)) return send(res, 400, { error: "Only .txt and .md files are supported." }); const html = String(data.content || "").split(/\r?\n/).map((line) => line.startsWith("# ") ? `<h1>${line.slice(2)}</h1>` : line.startsWith("## ") ? `<h2>${line.slice(3)}</h2>` : `<p>${line || "<br>"}</p>`).join(""); const store = await readStore(); const doc = { id: crypto.randomUUID(), title: data.name.replace(/\.(txt|md)$/i, ""), content: html, ownerId: data.ownerId, sharedWith: [], updatedAt: new Date().toISOString() }; store.documents.unshift(doc); await writeFile(storePath, JSON.stringify(store, null, 2)); return send(res, 201, doc); }
    const requested = url.pathname === "/" ? "/index.html" : url.pathname; const file = join(dist, requested);
    if (existsSync(file)) { res.writeHead(200, { "Content-Type": types[extname(file)] || "application/octet-stream" }); return res.end(await readFile(file)); }
    res.writeHead(200, { "Content-Type": "text/html" }); return res.end(await readFile(join(dist, "index.html")));
  } catch (error) { return send(res, 500, { error: error.message || "Unexpected server error." }); }
}).listen(3002, () => console.log("Papertrail is running at http://localhost:3002"));
