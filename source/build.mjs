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

// Inline images as data URIs: the GitHub push route is text-only, so
// separate .jpg asset files never reach the repo and show as broken.
{
  const mime = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp" };
  const imageOutputs = result.outputs.filter((o) => /\.(jpe?g|png|webp)$/.test(o.path));
  for (const output of result.outputs) {
    if (!/\.(js|css|html)$/.test(output.path)) continue;
    let text = await output.text();
    let changed = false;
    for (const img of imageOutputs) {
      const name = basename(img.path);
      const ref = `./assets/${name}`;
      if (!text.includes(ref)) continue;
      const ext = name.split(".").pop();
      const b64 = Buffer.from(await img.arrayBuffer()).toString("base64");
      text = text.split(ref).join(`data:${mime[ext]};base64,${b64}`);
      changed = true;
    }
    if (changed) await Bun.write(output.path, text);
  }
  for (const img of imageOutputs) await rm(img.path, { force: true });
}

{
  const indexPath = join(outdir, "index.html");
  let index = await Bun.file(indexPath).text();
  index = index.replace(/\.\/assets\/manifest-[^"']+\.webmanifest/g, "./manifest.webmanifest")
               .replace(/\.\/assets\/icon-[^"']+\.svg/g, "./icon.svg");
  // Cache-bust JS/CSS: inlining images changes content without changing
  // Bun's hashed filename, so browsers would keep the old broken bundle.
  for (const output of result.outputs) {
    if (!/\.(js|css)$/.test(output.path)) continue;
    const name = basename(output.path);
    const hash = new Bun.CryptoHasher("sha256")
      .update(await Bun.file(output.path).arrayBuffer())
      .digest("hex")
      .slice(0, 10);
    index = index.split(`./assets/${name}`).join(`./assets/${name}?v=${hash}`);
  }
  await writeFile(indexPath, index);
}
for (const name of await readdir(new URL("./public/", import.meta.url))) {
  await copyFile(new URL(`./public/${name}`, import.meta.url), join(outdir, name));
}
await writeFile(join(outdir, ".nojekyll"), "");
console.log(`Static GitHub Pages copy written to ${outdir}`);
