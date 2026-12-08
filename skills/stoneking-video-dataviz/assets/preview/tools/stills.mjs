// 一次打包，批量出图表的收尾静帧
// 用法（在项目根目录）：node <预览目录>/tools/stills.mjs --public <public 目录> [组件名 ...]
//   组件名例如 line-draw waterfall；不写就出全部。DV_OUT=<目录> 可改输出位置（默认 <预览目录>/stills）。
import { bundle } from "@remotion/bundler";
import { getCompositions, renderStill } from "@remotion/renderer";
import path from "node:path";
import { fileURLToPath } from "node:url";
const here = path.dirname(fileURLToPath(import.meta.url));
const previewDir = path.resolve(here, "..");
const args = process.argv.slice(2);
const pi = args.indexOf("--public");
const publicDir = pi >= 0 ? path.resolve(args[pi + 1]) : undefined;
const only = args.filter((a, i) => a !== "--public" && (pi < 0 || i !== pi + 1));
const outDir = path.resolve(process.env.DV_OUT ?? path.join(previewDir, "stills"));
const serveUrl = await bundle({ entryPoint: path.join(previewDir, "index.ts"), publicDir });
const comps = await getCompositions(serveUrl);
for (const c of comps.filter((x) => x.id !== "dataviz-gallery" && (!only.length || only.includes(x.id.replace("dataviz-", ""))))) {
  const output = path.join(outDir, `${c.id.replace("dataviz-", "")}.png`);
  await renderStill({ serveUrl, composition: c, output, frame: c.durationInFrames - 5 });
  console.log("ok", c.id, output);
}
