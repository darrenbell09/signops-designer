import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as esbuild from "esbuild";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "dist");
const libOnly = process.argv.includes("--lib-only");

rmSync(dist, { recursive: true, force: true });
mkdirSync(dist, { recursive: true });

await esbuild.build({
  entryPoints: [join(root, "src/index.ts")],
  bundle: true,
  format: "iife",
  globalName: "SignOpsDesigner",
  outfile: join(dist, "designer.js"),
  sourcemap: true,
  target: ["es2020"],
});

await esbuild.build({
  entryPoints: [join(root, "src/api.ts")],
  bundle: true,
  format: "esm",
  outfile: join(dist, "signops-designer.mjs"),
  sourcemap: true,
  target: ["es2020"],
});

if (!libOnly) {
  await esbuild.build({
    entryPoints: [join(root, "demo/main.ts")],
    bundle: true,
    format: "iife",
    outfile: join(dist, "demo.js"),
    sourcemap: true,
    target: ["es2020"],
  });
  cpSync(join(root, "demo/index.html"), join(dist, "index.html"));
  cpSync(join(root, "demo/demo.css"), join(dist, "demo.css"));
  const cssSource = readFileSync(join(root, "src/editor/css.ts"), "utf8");
  const cssMatch = cssSource.match(/export const DESIGNER_CSS = `([\s\S]*?)`;/);
  writeFileSync(join(dist, "designer.css"), cssMatch?.[1] ?? "");
  cpSync(join(root, "demo/fonts"), join(dist, "fonts"), { recursive: true });
  cpSync(join(root, "demo/assets"), join(dist, "assets"), { recursive: true });
  cpSync(join(root, "tokens"), join(dist, "tokens"), { recursive: true });
  const tokenCss = readFileSync(join(root, "tokens/signops.tokens.css"), "utf8");
  const designerCss = readFileSync(join(dist, "designer.css"), "utf8");
  writeFileSync(join(dist, "designer.css"), `${tokenCss}\n${designerCss}`);
  writeFileSync(
    join(dist, "BUILD.txt"),
    "Static prototype output. Serve this directory. Entry: index.html\n",
  );
}

console.log(libOnly ? "Built library into dist/" : "Built static prototype into dist/");
