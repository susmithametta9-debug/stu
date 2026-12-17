/**
 * SERVER PROCESS
 * ==============
 * Runs the Student Hub server (the same one `pnpm start` runs) as a
 * background process, and tells us which port it is listening on.
 *
 * Why a separate process?
 *   - If the server ever crashes, the window survives and can show a message.
 *   - Restoring a backup needs a fresh database connection: we simply stop
 *     the server and start it again.
 *
 * How it works
 *   Electron can act as plain Node.js when ELECTRON_RUN_AS_NODE=1, so no
 *   separate Node install is needed. The server sends {type:"ready", port}
 *   back over the IPC channel once it is listening (see server/main.ts).
 */
import { fork, type ChildProcess } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

/** A fixed preferred port keeps settings like the theme between launches. */
const PREFERRED_PORT = 47615;
const STARTUP_TIMEOUT_MS = 20_000;

export interface ServerOptions {
  /** server/main.mjs inside the packaged app */
  entry: string;
  /** where student-hub.db and uploaded files live */
  dataDir: string;
  /** server output is appended here, for troubleshooting */
  logFile: string;
}

export class ServerProcess {
  private child: ChildProcess | null = null;
  private stopping = false;

  /** Called if the server stops on its own (a crash). */
  onUnexpectedExit: (code: number | null) => void = () => {};

  constructor(private options: ServerOptions) {}

  /** Start the server and resolve with its port. */
  start(): Promise<number> {
    const { entry, dataDir, logFile } = this.options;
    fs.mkdirSync(path.dirname(logFile), { recursive: true });
    const log = fs.createWriteStream(logFile, { flags: "a" });
    log.write(`\n--- ${new Date().toISOString()} starting server ---\n`);

    this.stopping = false;
    const child = fork(entry, [], {
      env: {
        ...process.env,
        ELECTRON_RUN_AS_NODE: "1",
        NODE_ENV: "production",
        STUDENT_HUB_DATA_DIR: dataDir,
        PORT: String(PREFERRED_PORT),
      },
      stdio: ["ignore", "pipe", "pipe", "ipc"],
    });
    this.child = child;
    child.stdout?.pipe(log);
    child.stderr?.pipe(log);

    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        reject(new Error(`The server did not start within ${STARTUP_TIMEOUT_MS / 1000} seconds.`));
        child.kill();
      }, STARTUP_TIMEOUT_MS);

      child.on("message", (message: { type?: string; port?: number }) => {
        if (message?.type === "ready" && message.port) {
          clearTimeout(timer);
          resolve(message.port);
        }
      });

      child.once("exit", code => {
        clearTimeout(timer);
        this.child = null;
        if (this.stopping) return;
        reject(new Error(`The server stopped during startup (exit code ${code}).`));
        this.onUnexpectedExit(code);
      });
    });
  }

  /** Stop the server and wait until it has fully exited. */
  stop(): Promise<void> {
    const child = this.child;
    if (!child) return Promise.resolve();
    this.stopping = true;
    return new Promise(resolve => {
      child.once("exit", () => resolve());
      child.kill();
      // If it doesn't stop politely, make it stop.
      setTimeout(() => child.exitCode === null && child.kill("SIGKILL"), 3000);
    });
  }

  async restart(): Promise<number> {
    await this.stop();
    return this.start();
  }
}
