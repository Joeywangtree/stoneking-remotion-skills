# 主题：DATAVIZ

组件不写死任何颜色、字体或动效。`_kit.tsx` 默认从主题模块的 `DATAVIZ` 推算出全局 token；同时也支持通过 `<DataVizThemeProvider theme={...}>` 或直接给单个图表传 `theme` 属性，在**同一支视频内逐镜自由换色**（只需覆盖 `primary` / `secondary` / `accent` 即可自动重算全部派生色与深浅底适配）。

## 逐镜自由换色（同一支视频内多配色）

支持两种用法，均 100% 向后兼容默认 `DATAVIZ`：

```tsx
import { DataVizThemeProvider } from "./components/_kit";

// 方式 1：单个图表直接传 theme（支持只改 1–3 个色，其余自动推算）
<BarChart {...data} theme={{ palette: { primary: "#000000", secondary: "#FFFFFF", accent: "#0A7BFF" } }} />

// 方式 2：用 Provider 包裹一段或一组镜头（适合配合 stoneking-apple-transitions 做黑白蓝反差切镜）
<DataVizThemeProvider theme={{ palette: { primary: "#0A192F", secondary: "#F8FAFC", accent: "#00D4FF" } }}>
  <Waterfall transparent {...data} />
</DataVizThemeProvider>
```

## 字段（类型 `DataVizTheme`，定义在 `dataviz-presets.ts`）

| 字段 | 作用 | 不填时 |
|---|---|---|
| `palette.primary` | 画面底色 | 必填 |
| `palette.secondary` | 主文字色，也是非重点数据的基色 | 必填 |
| `palette.accent` | 唯一强调色：观众要盯住的那个数 | 必填 |
| `palette.text2` | 副标题、刻度 | secondary 与底色 7:3 混合 |
| `palette.muted` | 弱化数据 | secondary 与底色各半 |
| `palette.good` | 状态色（达标 / 赔付 / 下跌） | `#2E8A5A` |
| `palette.series` | 多系列分类色，最多 6 个；第 1 位会被换成 accent | 纸艺默认色 |
| `palette.seq` / `neutral` / `bands` / `accentDeep` / `accentLight` / `goodLight` / `goodDeep` / `halo` / `card` | 色阶、灰阶、区间带、渐变暗部 | 按上面几个颜色自动推算；深色底会反向推 |
| `font.heading` / `body` / `mono` / `number` | CSS font-family | number 用 heading |
| `font.files` | `[family, public/ 下路径, 可选字重][]`，预览入口按这里加载字体；可变字体写字重（如 `"700"`）就固定用这个粗细 | 不加载 |
| `motion.easing` | `spring` / `easeOut` / `easeOutLong` / `linear` | 必填 |
| `motion.duration` | 全片时长倍率，乘到所有 TIMING 帧数和 DURATION 上 | 必填 |
| `motion.stagger` | 错落间隔倍率 | 必填 |
| `background.texture` | `solid` / `gradient`（`color2`、`angle`）/ `texture`（`src`、`size`） | 必填 |

## 预设

| 预设 | 底 | 强调 | 动效 | 适合 |
|---|---|---|---|---|
| `paper` | #F2EBDD | #D62E1F | easeOut ×1 | 纸艺拼贴、历史、科普（默认预设） |
| `techBlue` | #0A192F 渐变 | #00D4FF | spring ×0.85 | 深蓝科技风保险科普 |
| `bauhaus` | #1A1A2E | #E63946 | easeOut ×1 | 设计科普；数字和西文用 Jost Bold（照 Futura 设计，OFL 免费商用），中文退回思源黑体 |
| `isoCream` | #FFF8E7 + 纸纹 | #FF6B35 | linear ×0.8、stagger ×0.6 | 等距信息图、金融数据密集 |

动效速查：保险科普 → spring，紧凑；文艺 / 历史 → easeOutLong，duration 1.4、stagger 1.3；数据密集 → linear，duration 0.8、stagger 0.6。

`spring` 只让图表主体整体轻弹入场，`prog()` 本身不过冲：数值标签永远不会短暂显示比真实值大的数。不要改成会过冲的缓动。

## 字体文件

主题 `font.files` 里列的文件要放进项目的 `public/` 对应路径。skill 自带 `assets/fonts/Jost/`（Jost 可变字体 + OFL 许可），bauhaus 预设用它：复制 `Jost-VariableFont_wght.ttf` 到 `public/fonts/`。中文字体不随 skill 分发（体积大，授权也各自不同），预设默认要求 public/fonts/ 下有这些文件：

| 预设 | 文件 | 来源 |
|---|---|---|
| paper | SourceHanSerifSC-Heavy.ttf、NotoSansSC-Medium.otf | 思源宋体 / Noto Sans SC，OFL |
| techBlue | HarmonyOS_Sans_SC_Bold.ttf、HarmonyOS_Sans_SC_Medium.ttf | HarmonyOS Sans SC，华为开发者联盟，免费商用 |
| bauhaus | Jost-VariableFont_wght.ttf、AlibabaPuHuiTi-3-95-ExtraBold.ttf、AlibabaPuHuiTi-3-65-Medium.ttf | Jost（skill 自带）+ 阿里巴巴普惠体 3.0 |
| isoCream | AlibabaPuHuiTi-3-95-ExtraBold.ttf、AlibabaPuHuiTi-3-55-Regular.ttf | 阿里巴巴普惠体 3.0，fonts.alibabagroup.com，免费商用 |

普惠体 3.0 的 105 Heavy、115 Black 只收了约 9700 个字形，生僻字会缺，标题建议用 95 ExtraBold。下载后将字体文件放入项目的 `public/fonts/` 目录即可。

## 切换和新建

改主题文件里的 `DATAVIZ`：

```ts
export const DATAVIZ: DataVizTheme = {
  ...DATAVIZ_PRESETS.techBlue,
  palette: { ...DATAVIZ_PRESETS.techBlue.palette, accent: "#00E0B0" },
};
```

新风格常用时，加进 `dataviz-presets.ts` 的 `DATAVIZ_PRESETS`，再用 `install.mjs --pull --presets <文件>` 存回 skill。

## 配色校验（换了 series / 底色就必须做）

用内置 dataviz skill 的校验脚本（先调用 dataviz skill 拿到它的 base directory）：

```bash
node <dataviz skill 目录>/scripts/validate_palette.js "<series 逗号分隔>" --mode light --surface "<primary>"
node <dataviz skill 目录>/scripts/validate_palette.js "<series>" --mode dark --surface "<primary>"   # 深色底
```

找不到 dataviz skill（比如在别的 agent 里）时：只用已校验的四套预设的 series，要改配色就告诉用户这一步需要在装了 dataviz skill 的环境里做。

FAIL 必须调色或换顺序后重跑；相邻两色太像时优先换顺序。强调色如果超出亮度带或对比度低于 3:1（techBlue、isoCream 就是这样），被强调的那一项必须带数值标签，组件默认都带。

## 验证主题没改坏

改 `_kit.tsx` 或预设后，用默认主题重出全部静帧，和改前逐像素比对；预期改动以外的组件必须完全一致。
