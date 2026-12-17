/**
 * FRONTEND SERVING
 * ================
 * The browser UI (client/) is served by this same Express server.
 *
 *   development  Vite compiles React on the fly with hot reload.
 *   production   the pre-built files in dist/public are served as-is.
 *
 * Vite is imported lazily so the packaged desktop app does not need it.
 */
import express, { type Express } from "express";
import fs from "node:fs";
import type { Server } from "node:http";
import path from "node:path";

const PROJECT_ROOT = path.resolve(import.meta.dirname, "../..");

export async function serveFrontendWithVite(app: Express, server: Server) {
  const { createServer } = await import("vite");
  const { default: viteConfig } = await import("../../vite.config");

  const vite = await createServer({
    ...viteConfig,
    configFile: false,
    server: { middlewareMode: true, hmr: { server } },
    appType: "custom",
  });
  app.use(vite.middlewares);

  // Every non-API URL returns index.html; React decides what to show.
  app.use("*", async (req, res, next) => {
    if (req.originalUrl.startsWith("/api/")) return next();
    try {
      const templatePath = path.join(PROJECT_ROOT, "client", "index.html");
      const template = await fs.promises.readFile(templatePath, "utf-8");
      const html = await vite.transformIndexHtml(req.originalUrl, template);
      res.status(200).set({ "Content-Type": "text/html" }).end(html);
    } catch (error) {
      vite.ssrFixStacktrace(error as Error);
      next(error);
    }
  });
}

export function serveBuiltFrontend(app: Express) {
  // After `pnpm build`, the server bundle sits in dist/ and the UI in dist/public.
  const publicDir = path.resolve(import.meta.dirname, "public");
  if (!fs.existsSync(publicDir)) {
    console.error(`[frontend] Missing ${publicDir}. Run "pnpm build" first.`);
  }
  app.use(express.static(publicDir));
  app.use("*", (req, res, next) => {
    if (req.originalUrl.startsWith("/api/")) return next();
    res.sendFile(path.join(publicDir, "index.html"));
  });
}
