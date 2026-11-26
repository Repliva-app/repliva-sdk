// Writes repliva.v1.json from repliva.v1.yaml (the source of truth). The JSON
// copy is committed; Repliva serves it at /api/v1/openapi.json.
// `node build.mjs --check` fails when the JSON is out of date.
import { readFileSync, writeFileSync } from "node:fs";
import { parse } from "yaml";

const source = new URL("./repliva.v1.yaml", import.meta.url);
const target = new URL("./repliva.v1.json", import.meta.url);

const spec = parse(readFileSync(source, "utf8"));
if (spec?.openapi !== "3.1.0")
  throw new Error("Expected an OpenAPI 3.1 document.");
const json = `${JSON.stringify(spec, null, 2)}\n`;

if (process.argv.includes("--check")) {
  const current = JSON.stringify(JSON.parse(readFileSync(target, "utf8")));
  if (current !== JSON.stringify(spec)) {
    console.error(
      "repliva.v1.json is out of date: run `pnpm --filter @repliva/openapi build`.",
    );
    process.exit(1);
  }
  console.log("repliva.v1.json matches repliva.v1.yaml.");
} else {
  writeFileSync(target, json);
  console.log("Wrote repliva.v1.json.");
}
