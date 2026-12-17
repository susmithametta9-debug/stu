/**
 * SERVER ENTRY POINT
 * ==================
 * `pnpm dev`   -> runs this file with hot reload (NODE_ENV=development)
 * `pnpm start` -> runs the built copy in dist/ (NODE_ENV=production)
 *
 * Order of events
 *   1. Opening the database (importing app.ts does this) creates any
 *      missing tables.
 *   2. createApp() mounts every API route.
 *   3. The UI is attached (live Vite in dev, built files in production).
 *   4. Listen on 127.0.0.1 only: the app is never reachable from the network.
 */
import { createServer } from "node:http";
import net from "node:net";
import { createApp } from "./app";
import { DB_PATH } from "./database/connection";
import { serveBuiltFrontend, serveFrontendWithVite } from "./http/frontend";

const HOST = "127.0.0.1";

async function start() {
  const app = createApp();
  const server = createServer(app);

  if (process.env.NODE_ENV === "development") {
    await serveFrontendWithVite(app, server);
  } else {
    serveBuiltFrontend(app);
  }

  const port = await findFreePort(Number(process.env.PORT) || 3000);
  server.listen(port, HOST, () => {
    console.log(`Student Hub is running at http://localhost:${port}/`);
    console.log(`Data file: ${DB_PATH}`);
    // The desktop shell reads this line to know where to point its window.
    process.send?.({ type: "ready", port });
  });
}

/** Try the preferred port, then the next 20, so a busy port never blocks startup. */
async function findFreePort(preferred: number): Promise<number> {
  for (let port = preferred; port < preferred + 20; port++) {
    const free = await new Promise<boolean>(resolve => {
      const probe = net.createServer();
      probe.once("error", () => resolve(false));
      probe.listen(port, HOST, () => probe.close(() => resolve(true)));
    });
    if (free) return port;
  }
  throw new Error(`No free port between ${preferred} and ${preferred + 19}`);
}

start().catch(error => {
  console.error("Student Hub failed to start:", error);
  process.exit(1);
});
