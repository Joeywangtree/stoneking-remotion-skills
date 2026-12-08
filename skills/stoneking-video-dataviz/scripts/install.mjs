#!/usr/bin/env node
// video-dataviz 安装 / 同步脚本（只用 Node 自带模块）
//
// 安装到项目：
//   node install.mjs --components <组件目录> [--theme <主题模块.ts>] [--preview <预览目录>] [--force]
//     --components  组件放哪，例如 src/components
//     --theme       已有的主题文件（要 export const DATAVIZ）。不传就在组件目录里新建
//                   dataviz-theme.ts + dataviz-presets.ts
//     --preview     可选：生成 Remotion 预览入口（4×5 总览 + 每个图表一个 Composition + 批量静帧脚本）
//     --force       覆盖项目里已经改过的组件文件。默认跳过并列出来，避免冲掉别人锁定的修改
//
// 把项目里改好的组件同步回 skill（让别的项目也用上）：
//   node install.mjs --pull --components <组件目录> [--presets <dataviz-presets.ts>]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SKILL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const A = path.join(SKILL, "assets");
const THEME_PH = "__DATAVIZ_THEME__";
const COMP_PH = "__COMPONENTS_DIR__";
const IMPORT_RE = /import \{ DATAVIZ \} from "[^"]+";/;

const argv = process.argv.slice(2);
const flag = (n) => argv.includes(n);
const opt = (n) => {
  const i = argv.indexOf(n);
  return i >= 0 ? argv[i + 1] : undefined;
};
const die = (m) => {
  console.error("错误：" + m);
  process.exit(1);
};

const compDir = opt("--components") && path.resolve(opt("--components"));
if (!compDir) die("必须传 --components <组件目录>");

// 生成相对 import 路径（去掉 .ts/.tsx，统一用 /）
const rel = (fromDir, file) => {
  let r = path.relative(fromDir, file).replace(/\\/g, "/").replace(/\.(tsx?|mjs|js)$/, "");
  if (r.endsWith("/index")) r = r.slice(0, -6);
  return r.startsWith(".") ? r : "./" + r;
};
const read = (f) => fs.readFileSync(f, "utf8");
const norm = (s) => s.replace(/\r\n/g, "\n");
const assetFiles = (dir) => fs.readdirSync(dir).filter((f) => fs.statSync(path.join(dir, f)).isFile());

// ---------- pull：项目 → skill ----------
if (flag("--pull")) {
  if (!fs.existsSync(compDir)) die("组件目录不存在：" + compDir);
  const files = fs.readdirSync(compDir).filter((f) => f === "_kit.tsx" || f === "index.ts" || /^dataviz-.*\.tsx$/.test(f));
  if (!files.includes("_kit.tsx")) die("这个目录里没有 _kit.tsx，不像是 video-dataviz 组件目录");
  const changed = [];
  for (const f of files) {
    let s = norm(read(path.join(compDir, f)));
    if (f === "_kit.tsx") s = s.replace(IMPORT_RE, `import { DATAVIZ } from "${THEME_PH}"; // install.mjs 安装时换成本项目的主题模块路径`);
    const dst = path.join(A, "components", f);
    if (!fs.existsSync(dst) || norm(read(dst)) !== s) {
      fs.writeFileSync(dst, s);
      changed.push(f);
    }
  }
  const presets = opt("--presets");
  if (presets) {
    fs.copyFileSync(path.resolve(presets), path.join(A, "theme", "dataviz-presets.ts"));
    changed.push("dataviz-presets.ts");
  }
  console.log(changed.length ? "已同步回 skill：\n  " + changed.join("\n  ") : "没有变化");
  process.exit(0);
}

// ---------- install：skill → 项目 ----------
fs.mkdirSync(compDir, { recursive: true });

// 1. 主题
let themeFile;
if (opt("--theme")) {
  themeFile = path.resolve(opt("--theme"));
  if (!fs.existsSync(themeFile)) die("主题文件不存在：" + themeFile);
  if (!/export const DATAVIZ\b/.test(read(themeFile)))
    die(`${themeFile} 里没有 export const DATAVIZ。照 assets/theme/dataviz-theme.ts 加上，或者不传 --theme 让脚本新建。`);
  console.log("主题：使用已有文件 " + themeFile);
} else {
  themeFile = path.join(compDir, "dataviz-theme.ts");
  for (const f of ["dataviz-theme.ts", "dataviz-presets.ts"]) {
    const dst = path.join(compDir, f);
    if (fs.existsSync(dst)) console.log(`主题：${f} 已存在，保留不动`);
    else {
      fs.copyFileSync(path.join(A, "theme", f), dst);
      console.log(`主题：新建 ${dst}`);
    }
  }
}
const themeImport = rel(compDir, themeFile);

// 2. 组件
const skipped = [];
let written = 0;
for (const f of assetFiles(path.join(A, "components"))) {
  let s = norm(read(path.join(A, "components", f)));
  if (f === "_kit.tsx") s = s.replace(`"${THEME_PH}"; // install.mjs 安装时换成本项目的主题模块路径`, `"${themeImport}";`);
  const dst = path.join(compDir, f);
  if (fs.existsSync(dst)) {
    let cur = norm(read(dst));
    if (cur === s) continue;
    // 只是主题路径不同的 _kit 也算没改
    if (f === "_kit.tsx" && cur.replace(IMPORT_RE, "") === s.replace(IMPORT_RE, "")) {
      fs.writeFileSync(dst, s);
      written++;
      continue;
    }
    if (!flag("--force")) {
      skipped.push(f);
      continue;
    }
  }
  fs.writeFileSync(dst, s);
  written++;
}
console.log(`组件：写入 ${written} 个文件 → ${compDir}`);
if (skipped.length)
  console.log(`组件：下面这些文件和 skill 里的版本不同，已跳过（确认要覆盖再加 --force；要把项目里的改动存回 skill 用 --pull）：\n  ${skipped.join("\n  ")}`);

// 3. 预览
if (opt("--preview")) {
  const pv = path.resolve(opt("--preview"));
  fs.mkdirSync(path.join(pv, "tools"), { recursive: true });
  const fill = (s) => s.split(COMP_PH).join(rel(pv, path.join(compDir, "index.ts"))).split(THEME_PH).join(rel(pv, themeFile));
  for (const f of ["index.ts", "Root.tsx"]) fs.writeFileSync(path.join(pv, f), fill(norm(read(path.join(A, "preview", f)))));
  fs.copyFileSync(path.join(A, "preview", "tools", "stills.mjs"), path.join(pv, "tools", "stills.mjs"));
  console.log(`预览：已生成 ${pv}`);
  console.log(`  Studio：npx remotion studio ${path.relative(process.cwd(), path.join(pv, "index.ts"))} --public-dir <放字体的 public 目录>`);
  console.log(`  静帧：  node ${path.relative(process.cwd(), path.join(pv, "tools", "stills.mjs"))} --public <public 目录>`);
}

console.log("\n下一步：确认 tsconfig 的 include 覆盖了组件目录和主题文件；字体文件按主题 font.files 放进 public/。");
