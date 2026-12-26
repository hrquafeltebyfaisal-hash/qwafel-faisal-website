import { copyFile, mkdir, readdir, rm, writeFile } from "node:fs/promises";
import { basename, join } from "node:path";
import tailwindPlugin from "bun-plugin-tailwind";

const outdir = new URL("../qwafel-faisal-github-pages/", import.meta.url)
  .pathname;

await rm(outdir, { force: true, recursive: true });
await mkdir(outdir, { recursive: true });

const result = await Bun.build({
  entrypoints: ["./index.html"],
  outdir,
  minify: true,
  define: {
    "process.env.NODE_ENV": JSON.stringify("production"),
  },
  naming: {
    asset: "assets/[name]-[hash].[ext]",
    chunk: "assets/[name]-[hash].[ext]",
    entry: "[name].[ext]",
  },
  plugins: [tailwindPlugin],
});

if (!result.success) {
  for (const log of result.logs) console.error(log);
  throw new Error("Static build failed");
}

// Bun emits imported image URLs without the assets/ prefix; restore it so
// the page works from a GitHub Pages project subpath with relative URLs.
const assetFiles = result.outputs
  .filter((output) => output.kind === "asset")
  .map((output) => basename(output.path));
for (const output of result.outputs) {
  if (!/\.(js|css|html)$/.test(output.path)) continue;
  let text = await output.text();
  let changed = false;
  for (const name of assetFiles) {
    const bare = `./${name}`;
    if (text.includes(bare)) {
      text = text.split(bare).join(`./assets/${name}`);
      changed = true;
    }
  }
  if (changed) await Bun.write(output.path, text);
}

{
  const indexPath = join(outdir, "index.html");
  let index = await Bun.file(indexPath).text();
  index = index.replace(/\.\/assets\/manifest-[^"']+\.webmanifest/g, "./manifest.webmanifest")
               .replace(/\.\/assets\/icon-[^"']+\.svg/g, "./icon.svg");
  await writeFile(indexPath, index);
}
for (const name of await readdir(new URL("./public/", import.meta.url))) {
  await copyFile(new URL(`./public/${name}`, import.meta.url), join(outdir, name));
}
await writeFile(join(outdir, ".nojekyll"), "");
console.log(`Static GitHub Pages copy written to ${outdir}`);
