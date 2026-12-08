#!/usr/bin/env node
/**
 * apple-transitions 全局 Skill 安装与同步脚本（零第三方依赖）
 *
 * 用法：
 *   安装到项目：
 *     node install.mjs --target <项目>/src/transitions [--with-showcase] [--force]
 *   从项目反向同步回 skill：
 *     node install.mjs --pull --target <项目>/src/transitions
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ASSETS_DIR = path.resolve(__dirname, '../assets/transitions');

const args = process.argv.slice(2);
const hasFlag = (name) => args.includes(name);
const getArg = (name) => {
  const idx = args.indexOf(name);
  return idx >= 0 && idx + 1 < args.length ? args[idx + 1] : null;
};

const targetDir = getArg('--target');
const isPull = hasFlag('--pull');
const force = hasFlag('--force');
const withShowcase = hasFlag('--with-showcase');

if (!targetDir) {
  console.error('缺少 --target 参数。示例：node install.mjs --target ./src/transitions');
  process.exit(1);
}

const resolvedTarget = path.resolve(targetDir);

const CORE_FILES = [
  'index.ts',
  'types.ts',
  'math.ts',
  'CutDebugOverlay.tsx',
  'MatchCut.tsx',
  'SharedElementTransition.tsx',
  'MorphCut.tsx',
  'VelocityMatch.tsx',
  'OcclusionCut.tsx',
];

const SHOWCASE_FILES = ['showcase/AppleTransitionsShowcase.tsx'];

const fileList = withShowcase || isPull ? [...CORE_FILES, ...SHOWCASE_FILES] : CORE_FILES;

let copied = 0;
let skipped = 0;

for (const rel of fileList) {
  const src = isPull ? path.join(resolvedTarget, rel) : path.join(ASSETS_DIR, rel);
  const dst = isPull ? path.join(ASSETS_DIR, rel) : path.join(resolvedTarget, rel);

  if (!fs.existsSync(src)) {
    if (isPull && rel.startsWith('showcase/')) continue;
    console.warn(`[WARN] 源文件不存在，已跳过: ${src}`);
    skipped++;
    continue;
  }

  fs.mkdirSync(path.dirname(dst), { recursive: true });

  if (fs.existsSync(dst) && !force && !isPull) {
    const a = fs.readFileSync(src, 'utf8');
    const b = fs.readFileSync(dst, 'utf8');
    if (a === b) {
      skipped++;
      continue;
    }
    console.log(`[SKIP] 目标已存在且内容不同（加 --force 覆盖）: ${rel}`);
    skipped++;
    continue;
  }

  fs.copyFileSync(src, dst);
  console.log(`[OK] ${isPull ? 'PULL' : 'INSTALL'} ${rel}`);
  copied++;
}

console.log(`\n完成：处理 ${copied} 个文件，跳过 ${skipped} 个文件。`);
