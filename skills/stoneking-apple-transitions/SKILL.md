---
name: stoneking-apple-transitions
description: 苹果发布会 5 种无痕转场 Remotion 通用组件库（MatchCut 匹配剪辑、SharedElementTransition 共享元素转场、MorphCut 形态变换、VelocityMatch 速度匹配、OcclusionCut 遮挡剪辑），遵循「先定 cutFrame 切点，再设计切点前/匹配帧/切点后三状态，最后核对位置/尺度/方向/速度四要素」的工程心法。当用户说「加苹果发布会转场」「用匹配剪辑/共享元素/形态变换/速度匹配/遮挡剪辑」「把转场做得像没剪过」「给新项目装苹果转场组件」「优化这期视频的转场」时使用。
---

# stoneking-apple-transitions

5 种苹果发布会无痕转场的 Remotion 通用组件库，零第三方动画库依赖，仅依赖标准 `react` 与 `remotion`，可直接复用目标项目已安装的 `node_modules`。

## 1. 先看项目里装没装

在当前 Remotion 项目中搜索 `VelocityMatch.tsx` 或 `MatchCut.tsx`。

- **已装**（例如 `src/transitions/`）：直接 `import` 使用，不要盲目覆盖，避免冲掉项目定制修改。
- **没装**：运行本 Skill 自带的安装脚本（仅使用 Node 内置模块）：

```bash
node <本 skill 目录>/scripts/install.mjs --target "<项目路径>/src/transitions"
```

- 默认跳过已存在且内容不同的文件并列出清单；确认要覆盖时再加 `--force`。
- 若希望同时拷入 5 合 1 预览演示合集（`showcase/AppleTransitionsShowcase.tsx`），追加 `--with-showcase`。

## 2. 按镜头关系选型（5 种模式决策表）

不要直接套黑盒 `<Transition preset />`。先观察切点前后两个镜头的关系，再选组件：

| 镜头关系 | 选用组件 | 核心机制 | 关键 Props |
|---|---|---|---|
| 前后对象不同，但形状/外框可在切点重合 | `MatchCut` | 锚点收敛到共享 `matchBox`，`cutFrame` 瞬间硬切背景与新主体 | `cutFrame`, `fromBox`, `matchBox`, `toBox` |
| 同一个词/数字/图标/圆点跨场景保留，只换周边布局 | `SharedElementTransition` | 父级常驻层永不卸载、不做淡入淡出 | `cutFrame`, `items[{ id, from, to, render }]` |
| 字形/圆点/下划线连续形变成新结构（图标、柱状图 X 轴） | `MorphCut` | 盒模型跨切点连续形变 + `detailProgress` 生长新细节 | `cutFrame`, `fromShape`, `toShape`, `renderMorphObject` |
| 卡片列表切换、视角旋转、节奏提速 | `VelocityMatch` | **一阶导数自动配平**，将速度峰值卡在 `cutFrame` | `mode` (`translate`/`rotate`), `direction`, `beforeDuration`, `afterDuration`, `motionBlurPx` |
| 前后两幕完全无关，需要大跨度换景 | `OcclusionCut` | 前景遮罩在全遮挡瞬间换景（`wipe` 椭圆横扫 / `iris` 虹膜扩张 / `shutter` 卡片快门） | `variant`, `maskColor`, `holdMaskAsAfterBg` |

## 3. 工程硬规则与四维自检

1. **先定切点**：每个转场必须有唯一显式 `cutFrame`（对应 `const CUT = 60`），切点时间须对齐口播气口或 BGM 重拍。
2. **禁止多余淡出淡入**：`SharedElementTransition` 和 `MatchCut` 的锚点主体全程保持 `opacity: 1`，淡出只用于退场次要干扰文字。
3. **速度峰值卡切点**：`VelocityMatch` 切点前必为加速（Ease-In），切点后必为减速（Ease-Out）；不手动传 `afterDistance` 时，内置公式 $D_{\text{after}} = D_{\text{before}} \cdot \frac{T_{\text{after}}}{T_{\text{before}}}$ 会自动配平切点瞬时速度。
4. **开启 `debug={true}` 逐帧验收**：在 Remotion Studio 检查 `cutFrame - 1`、`cutFrame`、`cutFrame + 1` 三帧，核对四要素：
   - **位置 ✓**（锚点坐标无像素跳变）
   - **尺度 ✓**（宽高、圆角、字号连续）
   - **方向 ✓**（位移或旋转同向）
   - **速度 ✓**（切点无骤停断档）
5. 正式渲染前务必关闭 `debug`（默认 `false`）。

## 4. 项目改好后反向同步回 Skill

若在某个项目中升级了转场组件并希望沉淀给后续项目复用：

```bash
node <本 skill 目录>/scripts/install.mjs --pull --target "<项目路径>/src/transitions"
```

## 5. 资源清单

- `assets/transitions/index.ts`：统一出口
- `assets/transitions/types.ts`、`math.ts`、`CutDebugOverlay.tsx`：几何盒类型、速度导数配平引擎、调试 HUD
- `assets/transitions/MatchCut.tsx`、`SharedElementTransition.tsx`、`MorphCut.tsx`、`VelocityMatch.tsx`、`OcclusionCut.tsx`：5 种核心转场组件
- `assets/transitions/showcase/AppleTransitionsShowcase.tsx`：450 帧（15s @ 30fps）5 合 1 可预览演示合集
- `scripts/install.mjs`：安装 / 更新 / `--pull` 反向同步脚本
