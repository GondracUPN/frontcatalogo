// Ejecuta una prueba TypeScript que importa módulos de lib/ (con el alias @/).
// esbuild empaqueta en un archivo temporal y Node lo ejecuta. Uso: node scripts/run-ts.mjs scripts/x.ts
import { build } from "esbuild";
import { pathToFileURL } from "node:url";
import os from "node:os";
import path from "node:path";
import fs from "node:fs";

const entry = process.argv[2];
if (!entry) { console.error("Uso: node scripts/run-ts.mjs <archivo.ts>"); process.exit(1); }
const outfile = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "ms-test-")), "test.mjs");
await build({ entryPoints: [entry], bundle: true, platform: "node", format: "esm", outfile, tsconfig: "tsconfig.json", logLevel: "error" });
await import(pathToFileURL(outfile).href);
