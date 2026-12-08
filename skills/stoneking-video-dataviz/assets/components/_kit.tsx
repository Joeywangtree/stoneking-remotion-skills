// DataViz 共享底座：配色、字体、时间工具、画框、图例。
// 组件本身不写死颜色、字体和动效：默认从主题模块的 DATAVIZ 读取（预设见 dataviz-presets.ts），
// 也支持通过 <DataVizThemeProvider theme={...}> 或图表 props.theme 实现同一支视频内「逐镜自由换色」。
import React from "react";
import { AbsoluteFill, Easing, interpolate, spring, staticFile, useCurrentFrame } from "remotion";
import { DATAVIZ } from "__DATAVIZ_THEME__"; // install.mjs 安装时换成本项目的主题模块路径

type BaseTheme = typeof DATAVIZ;

export type DataVizThemeOverride = {
  name?: string;
  palette?: Partial<BaseTheme["palette"]>;
  font?: Partial<BaseTheme["font"]>;
  motion?: Partial<BaseTheme["motion"]>;
  background?: Partial<BaseTheme["background"]>;
};

// ---------- 颜色推算 ----------
const hex2rgb = (h: string) => {
  const s = h.replace("#", "");
  const n = parseInt(s.length === 3 ? s.split("").map((c) => c + c).join("") : s, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const rgb2hex = (r: number, g: number, b: number) =>
  "#" +
  [r, g, b]
    .map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0"))
    .join("")
    .toUpperCase();

// mix(a, b, t)：t=0 是 a，t=1 是 b
export const mix = (a: string, b: string, t: number) => {
  const x = hex2rgb(a);
  const y = hex2rgb(b);
  const m = (i: number) => x[i] + (y[i] - x[i]) * t;
  return rgb2hex(m(0), m(1), m(2));
};

export const alpha = (c: string, a: number) => {
  const [r, g, b] = hex2rgb(c);
  return `rgba(${r},${g},${b},${a})`;
};

const lum = (c: string) => {
  const [r, g, b] = hex2rgb(c).map((v) => v / 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

const BLACK = "#000000";
const WHITE = "#FFFFFF";

const mergeTheme = (base: BaseTheme, override?: DataVizThemeOverride): BaseTheme => {
  if (!override) return base;
  const op = override.palette;
  // 若局部覆盖了核心三原色（底/字/强调），未显式传入的派生色清空，交由 resolveDataViz 按新三原色重算
  const coreChanged = Boolean(
    op && (op.primary !== undefined || op.secondary !== undefined || op.accent !== undefined),
  );
  const basePalette = coreChanged
    ? {
        primary: base.palette.primary,
        secondary: base.palette.secondary,
        accent: base.palette.accent,
        good: base.palette.good,
        series: base.palette.series,
      }
    : base.palette;

  return {
    ...base,
    name: override.name ?? base.name,
    palette: { ...basePalette, ...op } as BaseTheme["palette"],
    font: { ...base.font, ...override.font } as BaseTheme["font"],
    motion: { ...base.motion, ...override.motion } as BaseTheme["motion"],
    background: {
      ...(coreChanged && !override.background ? { texture: "solid" as const } : base.background),
      ...override.background,
    } as BaseTheme["background"],
  };
};

export const resolveDataViz = (override?: DataVizThemeOverride, base: BaseTheme = DATAVIZ) => {
  const T = mergeTheme(base, override);
  const P = T.palette;
  const isDark = lum(P.primary) < 0.4;
  // 往「更深 / 更亮」推一点：深色底时反过来，保证强调色的暗部仍然和底色拉开
  const deeper = (c: string, t: number) => mix(c, isDark ? WHITE : BLACK, t);
  const lighter = (c: string, t: number) => mix(c, isDark ? BLACK : WHITE, t);

  const DV = {
    surface: P.primary, // 画面底
    paper: P.card ?? mix(P.primary, P.secondary, 0.07), // 卡片底
    ink: P.secondary, // 主文字
    ink2: P.text2 ?? mix(P.secondary, P.primary, 0.3), // 次文字
    muted: P.muted ?? mix(P.secondary, P.primary, 0.5), // 弱化数据（非重点项）
    grid: alpha(P.secondary, 0.12), // 网格线：要退后
    axis: alpha(P.secondary, 0.45),
    red: P.accent, // 唯一强调色（历史名称，等同 accent）
    accent: P.accent,
    accentDeep: P.accentDeep ?? deeper(P.accent, 0.22),
    accentLight: P.accentLight ?? lighter(P.accent, 0.2),
    good: P.good ?? "#2E8A5A", // 状态：达标 / 赔付（配图标或文字，不单靠颜色）
    goodLight: P.goodLight ?? lighter(P.good ?? "#2E8A5A", 0.12),
    goodDeep: P.goodDeep ?? deeper(P.good ?? "#2E8A5A", 0.3),
    bad: P.accent, // 状态：未达标 / 自付
    halo: P.halo ?? mix(P.secondary, P.primary, 0.75), // 散点下的半透明底色圆
  } as const;

  // 分类色：按顺序取，不循环。超过 6 项就合并成「其他」。换了要重新校验。
  const CAT = [
    P.accent,
    ...(P.series ?? [P.accent, "#1A86A6", "#A87818", "#2E62B0", "#2E8A5A", "#8E4FA0"]).slice(1),
  ] as readonly string[];

  // 顺序色（量级）：强调色单一色系，浅 → 深（深色底时「浅」指更接近底色）
  const SEQ = (P.seq ??
    [0.85, 0.65, 0.35, 0, -0.22, -0.48].map((t) =>
      t >= 0 ? mix(P.accent, P.primary, t) : deeper(P.accent, -t),
    )) as readonly string[];

  // 非重点数据的灰阶：和底色反差从强到弱，9 级
  const NEU = (P.neutral ??
    [0.12, 0.17, 0.19, 0.25, 0.3, 0.36, 0.42, 0.5, 0.62].map((t) =>
      mix(P.secondary, P.primary, t),
    )) as readonly string[];

  // 区间带 / 卡片暗部，4 级
  const BAND = (P.bands ??
    [0.78, 0.86, 0.92, 0.82].map((t) => mix(P.secondary, P.primary, t))) as readonly string[];

  // 发散色（正负）：系列第 4 色 ↔ 灰 ↔ 强调色
  const DIV = { neg: CAT[3] ?? CAT[1], mid: mix(P.secondary, P.primary, 0.68), pos: P.accent } as const;

  const DF = {
    head: T.font.heading,
    num: T.font.number ?? T.font.heading,
    body: T.font.body,
    mono: T.font.mono,
  } as const;

  const bgStyle = (): React.CSSProperties => {
    const b = T.background;
    if (b.texture === "gradient")
      return { background: `linear-gradient(${b.angle ?? 180}deg, ${P.primary}, ${b.color2 ?? P.primary})` };
    if (b.texture === "texture" && b.src)
      return {
        backgroundColor: P.primary,
        backgroundImage: `url(${staticFile(b.src)})`,
        backgroundSize: `${b.size ?? 900}px`,
        backgroundBlendMode: isDark ? "screen" : "multiply",
      };
    return { background: P.primary };
  };

  const svgText = (
    size: number,
    color: string = DV.ink2,
    weight: "num" | "body" = "body",
  ): React.CSSProperties => ({
    fontFamily: weight === "num" ? DF.num : DF.body,
    fontSize: size,
    fill: color,
  });

  return { T, P, isDark, DV, CAT, SEQ, NEU, BAND, DIV, DF, bgStyle, svgText };
};

export type DataVizBundle = ReturnType<typeof resolveDataViz>;

// 默认全局主题包（100% 向后兼容所有既有静态导入）
const DEFAULT_BUNDLE = resolveDataViz();
const T = DEFAULT_BUNDLE.T;

export const DV = DEFAULT_BUNDLE.DV;
export const CAT = DEFAULT_BUNDLE.CAT;
export const SEQ = DEFAULT_BUNDLE.SEQ;
export const NEU = DEFAULT_BUNDLE.NEU;
export const BAND = DEFAULT_BUNDLE.BAND;
export const DIV = DEFAULT_BUNDLE.DIV;
export const DF = DEFAULT_BUNDLE.DF;

// ---------- 逐镜动态主题 Context ----------
const DataVizThemeContext = React.createContext<DataVizBundle>(DEFAULT_BUNDLE);

/**
 * 逐镜主题容器：支持在一支视频内部为不同镜头/不同图表自由切换配色、字体、底纹。
 * 可传完整预设（如 DATAVIZ_PRESETS.techBlue），也可只传 1–3 个核心色，其余自动推算。
 */
export const DataVizThemeProvider: React.FC<{
  theme?: DataVizThemeOverride;
  children: React.ReactNode;
}> = ({ theme, children }) => {
  const parent = React.useContext(DataVizThemeContext);
  const bundle = React.useMemo(
    () => (theme ? resolveDataViz(theme, parent.T) : parent),
    [theme, parent],
  );
  return <DataVizThemeContext.Provider value={bundle}>{children}</DataVizThemeContext.Provider>;
};

/**
 * 读取当前镜头的活动主题（若外层未包 Provider，自动回退到全局 DATAVIZ；
 * 若传入局部 theme override，则直接在该图表内生效，无需额外包 Provider）。
 */
export const useDataViz = (override?: DataVizThemeOverride): DataVizBundle => {
  const ctx = React.useContext(DataVizThemeContext);
  return React.useMemo(() => (override ? resolveDataViz(override, ctx.T) : ctx), [override, ctx]);
};

// 画面尺寸（横版 1080p）
export const W = 1920;
export const H = 1080;

// ---------- 时间工具（动效风格由 DATAVIZ.motion 决定）----------
export type Range = readonly [number, number];

const EASE = {
  spring: Easing.bezier(0.12, 0.9, 0.2, 1), // 快起快停；弹性感由 ChartFrame 的整体轻弹提供，数字本身不过冲
  easeOut: Easing.bezier(0.16, 1, 0.3, 1),
  easeOutLong: Easing.bezier(0.22, 1, 0.36, 1),
  linear: Easing.linear,
} as const;
const K = T.motion.duration;
const SK = T.motion.stagger;

// 镜头时长跟着动效倍率缩放：export const DURATION = dur(150)
export const dur = (frames: number) => Math.round(frames * K);

// 0→1 的进度。range 就是 interpolate 的帧数范围，改它就改这一段的速度；
// 本期整体快慢改 DATAVIZ.motion.duration。
export const prog = (frame: number, range: Range) =>
  interpolate(frame, [range[0] * K, Math.max(range[0] * K + 1, range[1] * K)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE[T.motion.easing],
  });

// 第 i 项错落入场：每项晚 gap 帧（再乘 DATAVIZ.motion.stagger）
export const stagger = (frame: number, range: Range, i: number, gap = 4) => {
  const off = (i * gap * SK) / K; // prog 内部会再乘 K，这里先除掉，让错落只受 stagger 倍率影响
  return prog(frame, [range[0] + off, range[1] + off]);
};

// 线性插值
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

// ---------- 数字格式 ----------
// fmt(1234567) → "123.5万"；unit 传 "" 则只做千分位
export const fmt = (n: number, digits = 1, cn = true) => {
  if (!cn) return n.toLocaleString("en-US", { maximumFractionDigits: digits });
  const a = Math.abs(n);
  if (a >= 1e8) return `${(n / 1e8).toFixed(digits)}亿`;
  if (a >= 1e4) return `${(n / 1e4).toFixed(digits)}万`;
  return n.toLocaleString("en-US", { maximumFractionDigits: digits });
};

// 坐标轴刻度文字：同一根轴用同一种写法（最大刻度 ≥10 万才用「万/亿」）
export const axisFmt = (v: number, hi: number, digits = 0) =>
  Math.abs(hi) >= 1e5 ? fmt(v, digits) : fmt(v, digits, false);

// 坐标轴取整刻度
export const niceTicks = (max: number, count = 5, min = 0) => {
  const span = max - min || 1;
  const raw = span / count;
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? raw;
  const lo = Math.floor(min / step) * step;
  const hi = Math.ceil(max / step) * step;
  const ticks: number[] = [];
  for (let v = lo; v <= hi + step / 2; v += step) ticks.push(+v.toFixed(10));
  return { ticks, lo, hi };
};

// 折线路径 + 长度（strokeDashoffset 描线用）
export const linePath = (pts: [number, number][]) =>
  pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" ");
export const pathLength = (pts: [number, number][]) =>
  pts.reduce((s, p, i) => (i ? s + Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0), 0);

// 扇形 / 圆环路径（角度用弧度，0 在 12 点方向，顺时针）
export const arcPath = (cx: number, cy: number, r0: number, r1: number, a0: number, a1: number) => {
  const p = (r: number, a: number) => [cx + r * Math.sin(a), cy - r * Math.cos(a)];
  const large = a1 - a0 > Math.PI ? 1 : 0;
  const [x0, y0] = p(r1, a0);
  const [x1, y1] = p(r1, a1);
  const [x2, y2] = p(r0, a1);
  const [x3, y3] = p(r0, a0);
  return `M${x0},${y0} A${r1},${r1} 0 ${large} 1 ${x1},${y1} L${x2},${y2} A${r0},${r0} 0 ${large} 0 ${x3},${y3} Z`;
};

// ---------- 画框：标题 + 副标题 + 出处 + 示例数据标记 ----------
export type FrameProps = {
  title: string;
  subtitle?: string;
  source?: string; // 数据出处，出片必填
  sample?: boolean; // true = 画面右上角标「示例数据」，换成真数据后改 false
  transparent?: boolean; // true = 不画底色，叠在已有场景或转场容器上
  theme?: DataVizThemeOverride; // 可选：当前画框单独覆写主题配色
  titleIn?: Range;
  children: React.ReactNode;
};

export const ChartFrame: React.FC<FrameProps> = ({
  title,
  subtitle,
  source,
  sample = true,
  transparent = false,
  theme,
  titleIn = [0, 15],
  children,
}) => {
  const frame = useCurrentFrame();
  const { DV: dv, DF: df, T: activeT, bgStyle } = useDataViz(theme);
  const t = prog(frame, titleIn);
  // spring 动效：图表主体整体轻弹入场（只缩放画面，不改数据值）
  const pop =
    activeT.motion.easing === "spring"
      ? spring({ frame: frame - titleIn[0] * K, fps: 30, config: { damping: 9, mass: 0.6, stiffness: 140 } })
      : 1;
  return (
    <AbsoluteFill style={{ ...(transparent ? {} : bgStyle()), fontFamily: df.body, color: dv.ink }}>
      <div style={{ position: "absolute", left: 120, top: 70, opacity: t, translate: `0 ${(1 - t) * 16}px` }}>
        <div style={{ fontFamily: df.head, fontSize: 60, letterSpacing: 2, lineHeight: 1.15 }}>{title}</div>
        {subtitle ? <div style={{ marginTop: 10, fontSize: 28, color: dv.ink2, letterSpacing: 1 }}>{subtitle}</div> : null}
        <div style={{ marginTop: 18, width: 96 * t, height: 8, background: dv.red }} />
      </div>
      {sample ? (
        <div
          style={{
            position: "absolute",
            right: 120,
            top: 84,
            fontSize: 22,
            color: dv.red,
            border: `2px solid ${dv.red}`,
            padding: "4px 14px",
            letterSpacing: 2,
            opacity: t,
          }}
        >
          示例数据
        </div>
      ) : null}
      <AbsoluteFill style={{ scale: String(0.94 + 0.06 * pop), transformOrigin: "50% 55%" }}>{children}</AbsoluteFill>
      {source ? (
        <div style={{ position: "absolute", left: 120, bottom: 50, fontSize: 22, color: dv.ink2, letterSpacing: 1, opacity: t }}>
          数据来源：{source}
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

// ---------- 图例：≥2 个系列时必须有 ----------
export const Legend: React.FC<{
  items: { label: string; color: string }[];
  x: number;
  y: number;
  opacity?: number;
  shape?: "square" | "line";
  theme?: DataVizThemeOverride;
}> = ({ items, x, y, opacity = 1, shape = "square", theme }) => {
  const { DV: dv } = useDataViz(theme);
  return (
    <div style={{ position: "absolute", left: x, top: y, display: "flex", gap: 36, opacity, fontSize: 26, color: dv.ink2 }}>
      {items.map((it) => (
        <div key={it.label} style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div
            style={{
              width: shape === "line" ? 36 : 22,
              height: shape === "line" ? 6 : 22,
              borderRadius: shape === "line" ? 3 : 4,
              background: it.color,
            }}
          />
          {it.label}
        </div>
      ))}
    </div>
  );
};

// SVG 文字的统一样式（静态默认版；组件内推荐从 useDataViz() 取动态 svgText）
export const svgText = DEFAULT_BUNDLE.svgText;
