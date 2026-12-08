/**
 * dataviz-comparison-split · 左右分屏对比
 *
 * 什么时候用：同一件事的两种情况放一起比，比如「同一次 30 万住院：只有医保 vs 医保 + 百万医疗险」。
 *   观众要记住的是一个数字的反差（自己掏多少），每边下面用一根分段条说明钱是谁出的。
 * 怎么改：
 *   - 数据：改 DATA.left / DATA.right（label 标题，parts 分段：name 名称、value 金额），
 *     keyPart 是要用大数字展示的那一段（默认「自己掏」）。两边 parts 加起来应该都等于 total。
 *   - 颜色：PART_COLORS 按段名对应颜色，同一段在两边颜色一样。
 *   - 速度：改 TIMING，left: [20, 70] / right: [45, 95] 是两边数字计数和分段条长出来的时间。
 *   - 出处：source 必填；换成真数据后把 sample 改成 false。
 *
 * AI 提示词模板：
 * ---
 * 我在做一期保险科普视频，口播这句是：「[口播原句]」。
 * 请按一个具体案例算账：[案例，如：一次 30 万元的住院，参保地 XX，职工医保]，
 * 分别算「[情况 A，如：只有医保]」和「[情况 B，如：医保 + 百万医疗险（免赔额 1 万）]」下，钱分别由谁出。
 * 每边给 parts：[{ name, value }]，两边合计都等于 total，单位元；写清楚计算用到的起付线、报销比例、免赔额等假设。
 * 给出政策或条款来源，查不到就写「需核实」，不要编造。
 * 按这个格式输出：{ title, subtitle, total, keyPart, source, left: { label, parts }, right: { label, parts } }
 * ---
 */
import React from "react";
import { useCurrentFrame } from "remotion";
import { ChartFrame, DataVizThemeOverride, dur, fmt, Legend, prog, useDataViz } from "./_kit";

export const DURATION = dur(150);

export const TIMING = {
  title: [0, 15],
  divider: [5, 35], // 中间撕纸线描出来
  left: [20, 70],
  right: [45, 95],
  legend: [80, 105],
} as const;

export const DATA = {
  title: "同一次 30 万住院，结局差很多",
  subtitle: "假设：职工医保（起付线 1,000 元，目录内报销 70%）+ 百万医疗险（免赔额 1 万元）",
  total: 300000,
  keyPart: "自己掏",
  source: "示例数据，出片前按参保地医保政策和保险条款重新测算",
  left: {
    label: "只有医保",
    parts: [
      { name: "医保报销", value: 146300 },
      { name: "自己掏", value: 153700 },
    ],
  },
  right: {
    label: "医保 + 百万医疗险",
    parts: [
      { name: "医保报销", value: 146300 },
      { name: "百万医疗赔付", value: 143700 },
      { name: "自己掏", value: 10000 },
    ],
  },
};

type Props = Partial<typeof DATA> & { sample?: boolean; transparent?: boolean; theme?: DataVizThemeOverride };

const makeColorOf = (CAT: readonly string[], red: string) => {
  const partColors: Record<string, string> = {
    医保报销: CAT[1],
    百万医疗赔付: CAT[3],
    自己掏: red,
  };
  return (name: string, i: number) => partColors[name] ?? CAT[(i + 1) % CAT.length];
};

// 撕纸分割线：确定性锯齿（不用随机数）
const tornPoints = (x: number, y0: number, y1: number, seed = 3) => {
  const pts: [number, number][] = [];
  const steps = 26;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const h = Math.sin((i + seed) * 12.9898) * 43758.5453;
    const j = (h - Math.floor(h) - 0.5) * 26;
    pts.push([x + j, y0 + (y1 - y0) * t]);
  }
  return pts;
};

const Side: React.FC<{
  side: { label: string; parts: { name: string; value: number }[] };
  total: number;
  keyPart: string;
  x: number;
  w: number;
  t: number;
  isHi: boolean;
  idp: string;
  theme?: DataVizThemeOverride;
}> = ({ side, total, keyPart, x, w, t, isHi, idp, theme }) => {
  const { CAT, DF, DV } = useDataViz(theme);
  const colorOf = makeColorOf(CAT, DV.red);
  const key = side.parts.find((pp) => pp.name === keyPart)?.value ?? 0;
  const barY = 720;
  const barH = 64;
  let acc = 0;
  return (
    <>
      <div style={{ position: "absolute", left: x, top: 290, width: w, textAlign: "center", opacity: t }}>
        <div style={{ fontFamily: DF.head, fontSize: 48, color: DV.ink, letterSpacing: 2 }}>{side.label}</div>
        <div style={{ marginTop: 40, fontSize: 30, color: DV.ink2 }}>{keyPart}</div>
        <div style={{ fontFamily: DF.num, fontSize: 168, lineHeight: 1.05, color: isHi ? DV.red : DV.ink, letterSpacing: -2 }}>
          {key >= 1e4 ? `${((key * t) / 1e4).toFixed(key % 1e4 === 0 ? 0 : 1)}万` : Math.round(key * t).toLocaleString("en-US")}
          <span style={{ fontSize: 48, marginLeft: 8 }}>元</span>
        </div>
      </div>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        <defs>
          {side.parts.map((pp, i) => (
            <linearGradient key={pp.name} id={`${idp}-${i}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={colorOf(pp.name, i)} stopOpacity={0.95} />
              <stop offset="1" stopColor={colorOf(pp.name, i)} stopOpacity={0.7} />
            </linearGradient>
          ))}
        </defs>
        {side.parts.map((pp, i) => {
          const g = Math.min(1, Math.max(0, t * side.parts.length - i));
          const x0 = x + (acc / total) * w;
          const pw = (pp.value / total) * w;
          acc += pp.value;
          const per = 2 * (pw * g + barH);
          return (
            <g key={pp.name}>
              <rect x={x0 + 1} y={barY} width={Math.max(0, pw * g - 2)} height={barH} fill={`url(#${idp}-${i})`} />
              <rect
                x={x0 + 1}
                y={barY}
                width={Math.max(0, pw * g - 2)}
                height={barH}
                fill="none"
                stroke={DV.surface}
                strokeWidth={2}
                strokeDasharray={per}
                strokeDashoffset={per * (1 - g)}
              />
              {pw > 140 ? (
                <text x={x0 + pw / 2} y={barY + barH + 46} textAnchor="middle" opacity={g} style={{ fontFamily: DF.body, fontSize: 26, fill: DV.ink2 }}>
                  {fmt(pp.value, pp.value % 1e4 === 0 ? 0 : 1)}
                </text>
              ) : (
                <text x={x0 + pw} y={barY + barH + 46} textAnchor="end" opacity={g} style={{ fontFamily: DF.body, fontSize: 26, fill: DV.ink2 }}>
                  {fmt(pp.value, pp.value % 1e4 === 0 ? 0 : 1)}
                </text>
              )}
            </g>
          );
        })}
        <text x={x} y={barY - 18} opacity={t} style={{ fontFamily: DF.body, fontSize: 26, fill: DV.ink2 }}>
          总费用 {fmt(total, 0)}元 由谁出
        </text>
      </svg>
    </>
  );
};

export const ComparisonSplit: React.FC<Props> = (p) => {
  const { CAT, DV } = useDataViz(p.theme);
  const colorOf = makeColorOf(CAT, DV.red);
  const d = { ...DATA, ...p };
  const frame = useCurrentFrame();
  const div = prog(frame, TIMING.divider);
  const pts = tornPoints(960, 270, 900);
  const path = pts.map((pt, i) => `${i ? "L" : "M"}${pt[0].toFixed(1)},${pt[1].toFixed(1)}`).join(" ");
  const len = pts.reduce((s, pt, i) => (i ? s + Math.hypot(pt[0] - pts[i - 1][0], pt[1] - pts[i - 1][1]) : 0), 0);
  const leftKey = d.left.parts.find((pp) => pp.name === d.keyPart)?.value ?? 0;
  const rightKey = d.right.parts.find((pp) => pp.name === d.keyPart)?.value ?? 0;
  // 大数字只有一边用红：数字更大（更痛）的那一边
  const leftHi = leftKey >= rightKey;
  const names = Array.from(new Set([...d.left.parts, ...d.right.parts].map((pp) => pp.name)));

  return (
    <ChartFrame title={d.title} subtitle={d.subtitle} source={d.source} sample={p.sample} transparent={p.transparent} theme={p.theme} titleIn={TIMING.title}>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        <path d={path} fill="none" stroke={DV.ink} strokeWidth={5} strokeLinejoin="round" strokeDasharray={len} strokeDashoffset={len * (1 - div)} />
      </svg>
      <Side side={d.left} total={d.total} keyPart={d.keyPart} x={160} w={680} t={prog(frame, TIMING.left)} isHi={leftHi} idp="comparison-split-l" theme={p.theme} />
      <Side side={d.right} total={d.total} keyPart={d.keyPart} x={1080} w={680} t={prog(frame, TIMING.right)} isHi={!leftHi} idp="comparison-split-r" theme={p.theme} />
      <Legend theme={p.theme} x={160} y={900} opacity={prog(frame, TIMING.legend)} items={names.map((nm, i) => ({ label: nm, color: colorOf(nm, i) }))} />
    </ChartFrame>
  );
};

export default ComparisonSplit;
