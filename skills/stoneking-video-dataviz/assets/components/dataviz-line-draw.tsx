/**
 * dataviz-line-draw · 月度趋势折线（描线）
 *
 * 什么时候用：一个指标随时间怎么变，12–36 个点，比如「惠民保参保人数这两年怎么涨的」。只有一条线。
 *   要比两条线用 dataviz-area-chart；两个单位不同的指标拆成两张图，不要做双轴。
 * 怎么改：
 *   - 数据：改 DATA.data（label 横轴文字，value 数值）。labelEvery 控制横轴每隔几个点写一次。
 *   - 标注：改 DATA.notes（at 对应 data 里的 label，text 标注文字），最多 3 条。
 *   - 速度：改 TIMING，例如 draw: [20, 100] 表示第 20 帧开始描线、第 100 帧画到末端。
 *
 * AI 提示词模板：
 * ---
 * 我在做一期保险科普视频，口播这句是：「[口播原句]」。
 * 请给我 [城市/全国] [指标，如：惠民保参保人数] 最近 [N] 个月的月度数据。
 * 要求：每个点给 label（如「23.1」）和 value（数字，单位 [单位]）；
 * 挑 1–3 个值得说的月份写成 notes: [{ at, text }]（text ≤8 个字，例如「投保季」）；
 * 给出来源（机构 + 发布时间 + 链接或报告名），月度数据查不到就写「需核实」，不要编造或插值。
 * 按这个格式输出：{ title, subtitle, unit, source, data: [{ label, value }], notes: [{ at, text }] }
 * ---
 */
import React from "react";
import { useCurrentFrame } from "remotion";
import { axisFmt, ChartFrame, DataVizThemeOverride, dur, fmt, linePath, niceTicks, pathLength, prog, stagger, useDataViz } from "./_kit";

export const DURATION = dur(180);

export const lineStrokeWidth = 3; // 主折线粗细（px）

export const TIMING = {
  title: [0, 15],
  grid: [8, 30],
  draw: [20, 100], // 描线
  fill: [40, 120], // 线下渐层跟着描线填进来
  notes: [70, 120], // 标注依次出现
  end: [100, 120], // 末端点 + 数值
} as const;

export const DATA = {
  title: "惠民保，两年翻了一倍",
  subtitle: "示例：某城市惠民保累计参保人数，单位：万人",
  unit: "万人",
  labelEvery: 3,
  source: "示例数据，出片前替换为当地医保局 / 承保公司公开数据",
  data: [
    { label: "23.1", value: 182 }, { label: "23.2", value: 186 }, { label: "23.3", value: 188 },
    { label: "23.4", value: 190 }, { label: "23.5", value: 191 }, { label: "23.6", value: 192 },
    { label: "23.7", value: 193 }, { label: "23.8", value: 194 }, { label: "23.9", value: 195 },
    { label: "23.10", value: 198 }, { label: "23.11", value: 226 }, { label: "23.12", value: 262 },
    { label: "24.1", value: 298 }, { label: "24.2", value: 305 }, { label: "24.3", value: 308 },
    { label: "24.4", value: 310 }, { label: "24.5", value: 311 }, { label: "24.6", value: 312 },
    { label: "24.7", value: 313 }, { label: "24.8", value: 314 }, { label: "24.9", value: 315 },
    { label: "24.10", value: 320 }, { label: "24.11", value: 352 }, { label: "24.12", value: 386 },
  ],
  notes: [
    { at: "23.12", text: "第一个投保季" },
    { at: "24.11", text: "第二个投保季" },
  ],
};

type Props = Partial<typeof DATA> & { sample?: boolean; transparent?: boolean; theme?: DataVizThemeOverride };

export const LineDraw: React.FC<Props> = (p) => {
  const { DV, svgText } = useDataViz(p.theme);
  const d = { ...DATA, ...p };
  const frame = useCurrentFrame();
  const box = { x: 220, y: 290, w: 1440, h: 560 };
  const vals = d.data.map((r) => r.value);
  const { ticks, lo, hi } = niceTicks(Math.max(...vals), 4, Math.min(...vals) * 0.8);
  const n = d.data.length;
  const X = (i: number) => box.x + (i / (n - 1)) * box.w;
  const Y = (v: number) => box.y + box.h - ((v - lo) / (hi - lo)) * box.h;
  const pts: [number, number][] = d.data.map((r, i) => [X(i), Y(r.value)]);
  const len = pathLength(pts);
  const draw = prog(frame, TIMING.draw);
  const fill = prog(frame, TIMING.fill);
  const end = prog(frame, TIMING.end);
  const area = `${linePath(pts)} L${X(n - 1)},${box.y + box.h} L${box.x},${box.y + box.h} Z`;
  const last = pts[n - 1];

  return (
    <ChartFrame title={d.title} subtitle={d.subtitle} source={d.source} sample={p.sample} transparent={p.transparent} theme={p.theme} titleIn={TIMING.title}>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        <defs>
          <linearGradient id="line-draw-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={DV.red} stopOpacity={0.35} />
            <stop offset="1" stopColor={DV.red} stopOpacity={0} />
          </linearGradient>
          <clipPath id="line-draw-clip">
            <rect x={box.x} y={box.y - 40} width={box.w * fill} height={box.h + 40} />
          </clipPath>
        </defs>
        {ticks.map((t, i) => (
          <g key={t} opacity={stagger(frame, TIMING.grid, i, 2)}>
            <line x1={box.x} x2={box.x + box.w} y1={Y(t)} y2={Y(t)} stroke={i === 0 ? DV.axis : DV.grid} strokeWidth={i === 0 ? 3 : 2} />
            <text x={box.x - 20} y={Y(t) + 9} textAnchor="end" style={svgText(26)}>
              {axisFmt(t, hi)}
            </text>
          </g>
        ))}
        {d.data.map((r, i) =>
          i % d.labelEvery === 0 || i === n - 1 ? (
            <text key={r.label} x={X(i)} y={box.y + box.h + 44} textAnchor="middle" opacity={prog(frame, TIMING.grid)} style={svgText(26)}>
              {r.label}
            </text>
          ) : null,
        )}
        <path d={area} fill="url(#line-draw-fill)" clipPath="url(#line-draw-clip)" />
        <path d={linePath(pts)} fill="none" stroke={DV.red} strokeWidth={lineStrokeWidth} strokeLinejoin="round" strokeLinecap="round" strokeDasharray={len} strokeDashoffset={len * (1 - draw)} />
        {d.notes.map((nt, k) => {
          const i = d.data.findIndex((r) => r.label === nt.at);
          if (i < 0) return null;
          const t = stagger(frame, TIMING.notes, k, 15);
          const [px, py] = pts[i];
          const ly = py - 110;
          return (
            <g key={nt.at} opacity={t}>
              <line x1={px} x2={px} y1={py - 14} y2={ly + 16} stroke={DV.ink} strokeWidth={2} strokeDasharray="5 6" />
              <circle cx={px} cy={py} r={9} fill={DV.surface} stroke={DV.ink} strokeWidth={4} />
              <text x={px} y={ly} textAnchor="middle" style={svgText(28, DV.ink)}>
                {nt.text}
              </text>
            </g>
          );
        })}
        <g opacity={end}>
          <circle cx={last[0]} cy={last[1]} r={12 + 4 * end} fill={DV.red} stroke={DV.surface} strokeWidth={4} />
          <text x={last[0] + 28} y={last[1] + 14} style={svgText(44, DV.red, "num")}>
            {fmt(vals[n - 1], 0, false)}
          </text>
          <text x={last[0] + 28} y={last[1] + 50} style={svgText(26, DV.ink2)}>
            {d.unit}
          </text>
        </g>
      </svg>
    </ChartFrame>
  );
};

export default LineDraw;
