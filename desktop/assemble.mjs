/**
 * ASSEMBLE THE DESKTOP APP
 * ========================
 * Turns the project into a small, self-contained folder that Electron runs
 * and electron-builder packages:
 *
 *   release/app/
 *     package.json        name, version, and the ONE runtime dependency
 *     shell/main.cjs      the Electron main process   (from desktop/*.ts)
 *     shell/preload.cjs   the window bridge           (from desktop/preload.ts)
 *     server/main.mjs     the whole server, bundled   (from server/)
 *     server/public/      the built UI                (from dist/public)
 *     node_modules/better-sqlite3   the SQLite driver, compiled for Electron
 *
 * Why bundle? Everything except the SQLite driver is plain JavaScript, so
 * esbuild packs it into one file. The installer stays small and nothing
 * from the dev toolchain (Vite, TypeScript, React sources) ships.
 *
 * Run after `pnpm build`:   node desktop/assemble.mjs [--arch x64|arm64]
 * (or set TARGET_ARCH / TARGET_PLATFORM; both default to this computer)
 */
import { build } from "esbuild";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

const require = createRequire(import.meta.url);
const ROOT = path.resolve(import.meta.dirname, "..");
const OUT = path.join(ROOT, "release", "app");
const rootPackage = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf-8"));
const electronVersion = require("electron/package.json").version;
// The exact driver version used in development, so the desktop app matches.
const sqliteVersion = require("better-sqlite3/package.json").version;
const archArg = process.argv.indexOf("--arch");
const arch = archArg > -1 ? process.argv[archArg + 1] : process.env.TARGET_ARCH || process.arch;
// Usually this computer's OS; set TARGET_PLATFORM=win32 to build Windows from Linux.
const platform = process.env.TARGET_PLATFORM || process.platform;

step("Checking the UI build", () => {
  if (!fs.existsSync(path.join(ROOT, "dist", "public", "index.html"))) {
    throw new Error('dist/public is missing. Run "pnpm build" first.');
  }
  fs.rmSync(OUT, { recursive: true, force: true });
  fs.mkdirSync(OUT, { recursive: true });
});

await stepAsync("Bundling the server", () =>
  build({
    entryPoints: [path.join(ROOT, "server", "main.ts")],
    outfile: path.join(OUT, "server", "main.mjs"),
    bundle: true,
    platform: "node",
    format: "esm",
    target: "node22",
    // CommonJS packages (Express etc.) need `require` inside an ES module.
    banner: { js: 'import { createRequire as __createRequire } from "node:module"; const require = __createRequire(import.meta.url);' },
    external: ["better-sqlite3"],
    plugins: [devOnlyImportsAreExternal()],
    logLevel: "warning",
  })
);

step("Copying the UI", () => {
  fs.cpSync(path.join(ROOT, "dist", "public"), path.join(OUT, "server", "public"), { recursive: true });
});

await stepAsync("Bundling the desktop shell", () =>
  build({
    entryPoints: {
      main: path.join(ROOT, "desktop", "main.ts"),
      preload: path.join(ROOT, "desktop", "preload.ts"),
    },
    outdir: path.join(OUT, "shell"),
    outExtension: { ".js": ".cjs" },
    bundle: true,
    platform: "node",
    format: "cjs",
    target: "node22",
    external: ["electron"],
    logLevel: "warning",
  })
);

step("Writing package.json", () => {
  const appPackage = {
    name: "student-hub",
    productName: "Student Hub",
    version: rootPackage.version,
    description: "Your whole semester in one calm place. Works offline.",
    author: rootPackage.author ?? "Student Hub",
    homepage: rootPackage.homepage,
    license: rootPackage.license,
    main: "shell/main.cjs",
    dependencies: { "better-sqlite3": sqliteVersion },
    // Tells electron-builder which Electron to package (not installed here).
    devDependencies: { electron: electronVersion },
  };
  fs.writeFileSync(path.join(OUT, "package.json"), JSON.stringify(appPackage, null, 2) + "\n");
});

step("Installing the SQLite driver", () => {
  // --ignore-scripts: don't compile it for plain Node; we fetch the Electron build next.
  run("npm", ["install", "--omit=dev", "--ignore-scripts", "--no-audit", "--no-fund", "--no-package-lock"], OUT);
});

step(`Fetching SQLite driver for Electron ${electronVersion} (${platform}-${arch})`, () => {
  const moduleDir = path.join(OUT, "node_modules", "better-sqlite3");
  const prebuildInstall = path.join(OUT, "node_modules", "prebuild-install", "bin.js");
  try {
    run(process.execPath, [prebuildInstall, "--runtime=electron", `--target=${electronVersion}`, `--arch=${arch}`, `--platform=${platform}`], moduleDir);
  } catch {
    // Prebuilt drivers appear a few weeks after each new Electron release.
    throw new Error(
      `better-sqlite3 ${sqliteVersion} has no prebuilt driver for Electron ${electronVersion} yet.\n` +
        `Use an Electron version it supports (see desktop/README.md, "Upgrading Electron").`
    );
  }
  // Keep only the compiled driver; the C sources are ~10 MB we don't need.
  for (const folder of ["deps", "src", "build/Release/obj", "build/Release/obj.target"]) {
    fs.rmSync(path.join(moduleDir, folder), { recursive: true, force: true });
  }
  keepOnlyRuntimeModules();
});

console.log(`\nDesktop app assembled in ${path.relative(ROOT, OUT)}/`);

// ---------------------------------------------------------------------------

/**
 * prebuild-install (and its ~35 helpers) was only needed to download the
 * driver. Keep better-sqlite3 and what it needs at runtime, nothing else.
 */
function keepOnlyRuntimeModules() {
  const modulesDir = path.join(OUT, "node_modules");
  const keep = new Set();
  const visit = name => {
    if (keep.has(name) || name === "prebuild-install") return;
    keep.add(name);
    const pkg = JSON.parse(fs.readFileSync(path.join(modulesDir, name, "package.json"), "utf-8"));
    Object.keys(pkg.dependencies ?? {}).forEach(visit);
  };
  visit("better-sqlite3");
  // Also drop it from the driver's own dependency list, so packaging tools
  // checking the tree don't go looking for it.
  const driverPackagePath = path.join(modulesDir, "better-sqlite3", "package.json");
  const driverPackage = JSON.parse(fs.readFileSync(driverPackagePath, "utf-8"));
  delete driverPackage.dependencies["prebuild-install"];
  fs.writeFileSync(driverPackagePath, JSON.stringify(driverPackage, null, 2) + "\n");
  for (const entry of fs.readdirSync(modulesDir)) {
    if (!keep.has(entry)) fs.rmSync(path.join(modulesDir, entry), { recursive: true, force: true });
  }
}

/** The dev server imports Vite lazily; the desktop app never takes that path. */
function devOnlyImportsAreExternal() {
  return {
    name: "dev-only-imports",
    setup(b) {
      b.onResolve({ filter: /^vite$|vite\.config/ }, args => ({ path: args.path, external: true }));
    },
  };
}

function run(command, args, cwd) {
  execFileSync(command, args, { cwd, stdio: "inherit", shell: process.platform === "win32" });
}

function step(label, fn) {
  console.log(`• ${label}`);
  fn();
}

async function stepAsync(label, fn) {
  console.log(`• ${label}`);
  await fn();
}
