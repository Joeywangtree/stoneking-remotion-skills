---
name: stoneking-video-dataviz
description: Remotion 视频数据图组件库（20 种图表：柱状、折线描线、面积、甜甜圈、瀑布、桑基、漏斗、雷达、热力图、K 线、甘特、树图、散点、气泡、子弹图、环形进度、大数字卡、左右对比等），风格由项目主题文件的 DATAVIZ 统一控制（纸艺 / 深蓝科技 / 包豪斯 / 等距信息图预设），并支持通过 DataVizThemeProvider 或 theme 属性逐镜自由换色。在 Remotion 视频里做任何数据画面、把分镜里的数据镜头做成图表、给新项目装数据图组件、换一期的数据图风格、或用户说「数据图」「图表」「dataviz」「把这组数据做成动画」时使用。通用的图表设计和配色校验方法见内置 dataviz skill，本 skill 负责视频里的现成组件和流程。
---

# stoneking-video-dataviz

20 个 Remotion 数据图组件（1920×1080、30fps），每个一个 `.tsx`，文件头带用法说明和 AI 提示词模板。动画是 SVG `strokeDashoffset` 描线 + 渐层填色。组件不写死颜色、字体和动效，全部读主题模块导出的 `DATAVIZ`。

## 1. 先看项目里装没装

在项目里搜 `_kit.tsx` 和 `export const DATAVIZ`。

- **已装**（例如组件在 `src/components/`，主题在 `src/theme.ts`）：直接用，跳到第 2 步。不要重装覆盖，项目里的组件可能有用户锁定的修改。
- **没装**：运行安装脚本（只用 Node 自带模块）：

```bash
node <本 skill 目录>/scripts/install.mjs --components <项目>/src/components [--theme <已有主题.ts>] [--preview <项目>/src/preview]
```

不传 `--theme` 会在组件目录新建 `dataviz-theme.ts` + `dataviz-presets.ts`。已存在且内容不同的组件默认跳过并列出，确认后才加 `--force`。装完确认 tsconfig 的 include 覆盖组件目录和主题文件，项目依赖里有 `remotion`（预览静帧还要 `@remotion/bundler`、`@remotion/renderer`）。

## 2. 每期开工先定风格

和用户确认本期风格，再改主题文件里的 `DATAVIZ`：换预设（`paper` / `techBlue` / `bauhaus` / `isoCream`）或覆盖几项。换了 `series` 或底色必须跑配色校验。字段、预设、动效对应关系、校验命令 → `references/theme.md`。

## 3. 做数据镜头

按 `references/workflow.md` 走：口播定「一个数」→ 选组件 → 找数据并核对出处 → 在分镜里传 props → 按 SRT 调 `TIMING` → 出静帧自检。

组件清单、每个组件的 DATA 字段和 TIMING 键 → `references/catalog.md`。改某个组件的数据前，先读那个组件文件头部的说明。

硬规则：
- 默认用项目主题 `DATAVIZ` 保持全片统一；需要逐镜换色（如配合 `stoneking-apple-transitions` 做黑白/蓝白反差切镜）时，通过 `<DataVizThemeProvider theme={...}>` 或组件 `theme` prop 传入局部/完整配色，不在分镜里手写零散色值。
- 每张图一个强调项；≥2 个系列要有图例；不用双 Y 轴。
- 数据没核实就保持 `sample` 为默认的 true（画面显示「示例数据」），并写清 `source`。不要编造数字。
- 拆账类图表各部分加起来必须等于总数，同一期讲同一笔钱的几张图拆法一致。

## 4. 出静帧验收

```bash
node <预览目录>/tools/stills.mjs --public <public 目录> [组件名 ...]
```

看图检查标签碰撞、溢出、刻度写法、强调项和图例；Studio 里 `dataviz-gallery` 是 4×5 总览。改了 `_kit.tsx` 或主题推算逻辑时，用默认主题重出全部静帧，和改前逐像素比对。

## 5. 改组件后同步回 skill

在项目里改好、用户确认的组件，存回本 skill 让其他项目也用上：

```bash
node <本 skill 目录>/scripts/install.mjs --pull --components <项目组件目录> [--presets <dataviz-presets.ts>]
node <本 skill 目录>/scripts/catalog.mjs
```

用户锁定的组件不要擅自改；要改先问。

## 资源

- `assets/components/`：`_kit.tsx`（主题推算、`prog`/`stagger`、`ChartFrame`、`Legend`）、20 个 `dataviz-*.tsx`、`index.ts`（`REGISTRY`）
- `assets/theme/`：`dataviz-presets.ts`（类型 + 四套预设）、`dataviz-theme.ts`（新项目的主题模板）
- `assets/fonts/Jost/`：Jost 可变字体和 OFL 许可（bauhaus 预设用）
- `assets/preview/`：预览入口、4×5 总览、批量静帧脚本 `tools/stills.mjs`
- `scripts/install.mjs`：安装 / 更新 / `--pull` 同步回 skill
- `scripts/catalog.mjs`：从源码重新生成 `references/catalog.md`
