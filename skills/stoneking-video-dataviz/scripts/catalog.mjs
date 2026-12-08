#!/usr/bin/env node
// 从 assets/components 的源码重新生成 references/catalog.md（组件改了、加了新组件之后运行）
//   node catalog.mjs
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SKILL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const cd = path.join(SKILL, "assets", "components");
const rows = [];
const det = [];
for (const f of fs.readdirSync(cd).filter((x) => /^dataviz-.*\.tsx$/.test(x)).sort()) {
  const s = fs.readFileSync(path.join(cd, f), "utf8").replace(/\r\n/g, "\n");
  const title = (s.match(/^ \* (dataviz-[^\n]+)/m) || [])[1] || f;
  const when = (s.match(/什么时候用[：:]\s*([^\n]+)/) || [])[1] || "";
  const name = (s.match(/export const (\w+): React\.FC/) || [])[1];
  const durm = s.match(/export const DURATION = dur\((\d+)\)/);
  const timing = (s.match(/export const TIMING = \{([\s\S]*?)\} as const/) || [])[1] || "";
  const tkeys = [...timing.matchAll(/^\s*(\w+):/gm)].map((m) => m[1]);
  const dataBlock = (s.match(/export const DATA[^=]*= \{([\s\S]*?)\n\};/) || [])[1] || "";
  const dkeys = [...dataBlock.matchAll(/^  (\w+):/gm)].map((m) => m[1]);
  const extra = [...s.matchAll(/^export const (\w+)\b/gm)].map((m) => m[1]).filter((k) => !["DURATION", "TIMING", "DATA", name].includes(k));
  rows.push(`| \`${f.replace(".tsx", "")}\` | \`${name}\` | ${when.replace(/\|/g, "/")} |`);
  det.push(
    `### ${title}\n- 导出：\`${name}\`（也是 default），\`DURATION\` = dur(${durm ? durm[1] : "?"})\n- DATA 字段：${dkeys.map((k) => "`" + k + "`").join("、")}\n- TIMING：${tkeys
      .map((k) => "`" + k + "`")
      .join("、")}${extra.length ? "\n- 其他可调常量：" + extra.map((k) => "`" + k + "`").join("、") : ""}\n`,
  );
}
const md = `# 组件目录（由 scripts/catalog.mjs 生成，不要手改）

20 个组件都是 1920×1080、30fps，props = \`Partial<typeof DATA> & { sample?: boolean; transparent?: boolean }\`。
每个文件头部注释有「什么时候用 / 怎么改 / AI 提示词模板」，改数据前先读那一段。

| 文件 | 组件 | 什么时候用 |
|---|---|---|
${rows.join("\n")}

## 每个组件的字段

${det.join("\n")}`;
fs.writeFileSync(path.join(SKILL, "references", "catalog.md"), md);
console.log(`已生成 references/catalog.md（${rows.length} 个组件）`);
