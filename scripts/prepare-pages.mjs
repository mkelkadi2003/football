import { cp, mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const stage = path.join(root, ".pages-build");
await rm(stage, { recursive: true, force: true });
await mkdir(stage, { recursive: true });
await cp(path.join(root, "src"), path.join(stage, "src"), {
  recursive: true,
  filter: source => source !== path.join(root, "src", "app", "api")
});
for (const name of ["public", "package.json", "tsconfig.json"]) {
  await cp(path.join(root, name), path.join(stage, name), { recursive: true });
}
await writeFile(path.join(stage, "next.config.ts"), `
import type { NextConfig } from "next";
const config: NextConfig = {
  output: "export",
  basePath: process.env.PAGES_BASE_PATH || "",
  env: { NEXT_PUBLIC_BASE_PATH: process.env.PAGES_BASE_PATH || "" },
  trailingSlash: true,
  images: { unoptimized: true },
  turbopack: {
    root: ${JSON.stringify(root)},
    rules: { "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" } }
  }
};
export default config;
`);
console.log("Prepared static GitHub Pages build.");
