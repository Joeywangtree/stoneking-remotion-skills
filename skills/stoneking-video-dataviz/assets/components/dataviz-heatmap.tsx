/**
 * dataviz-heatmap · 热力图（两个维度看分布）
 *
 * 什么时候用：一张表格里找「哪里最多」，比如「哪个年龄段、哪个月理赔最多」。行 ≤8，列 ≤12。
 * 怎么改：
 *   - 行列：改 ROW_LABELS（行标签）、COL_LABELS（列标签）。
 *   - 数值：改 VALUES 二维数组，VALUES[行][列]，行数、列数要和标签一致。
 *   - 颜色：改 COLORS（浅 → 深的渐变色，默认用 _kit 的 SEQ 红色系）。
 *   - 速度：改 TIMING，例如 cells: [20, 80] 表示格子从第 20 帧开始逐个淡入。
 *
 * AI 提示词模板：
 * ---
 * 我在做一期保险科普视频，口播这句是：「[口播原句]」。
 * 请给我一张 [行维度，如：年龄段] × [列维度，如：月份] 的 [指标，如：医疗险理赔件数] 表。
 * 要求：行 ≤8、列 ≤12；给 ROW_LABELS、COL_LABELS、VALUES（二维数组，VALUES[行][列]，整数）；
 * 指出最值得说的一格；给出来源（机构 + 年份 + 报告名），查不到就写「需核实」，不要编造。
 * 按这个格式输出：{ title, subtitle, unit, source, ROW_LABELS, COL_LABELS, VALUES }
 * ---
 */
import React from "react";
import { interpolateColors, useCurrentFrame } from "remotion";
import { ChartFrame, DataVizThemeOverride, dur, fmt, prog, SEQ as DEFAULT_SEQ, stagger, useDataViz } from "./_kit";

export const DURATION = dur(180);

export const TIMING = {
  title: [0, 15],
  labels: [10, 30],
  cells: [20, 80], // 格子逐个淡入（按对角线顺序）
  scale: [70, 95], // 色标图例
  focus: [100, 120], // 最大值那格描框
} as const;

export const ROW_LABELS = ["0–17岁", "18–30岁", "31–45岁", "46–60岁", "60岁以上"];
export const COL_LABELS = ["1月", "2月", "3月", "4月", "5月", "6月", "7月", "8月", "9月", "10月", "11月", "12月"];
// VALUES[行][列]：每月理赔件数（示例）
export const VALUES = [
  [420, 360, 300, 240, 210, 230, 310, 330, 220, 200, 280, 410],
  [180, 150, 160, 150, 140, 150, 170, 180, 150, 140, 150, 170],
  [260, 220, 240, 230, 220, 230, 240, 250, 230, 220, 240, 260],
  [430, 360, 390, 370, 350, 340, 350, 360, 360, 350, 380, 440],
  [720, 610, 560, 500, 450, 430, 460, 470, 480, 510, 600, 760],
];
export const COLORS = [...DEFAULT_SEQ];

export const DATA = {
  title: "冬天、老人，理赔最集中",
  subtitle: "示例：某地医疗险每月理赔件数，按被保人年龄段",
  unit: "件",
  source: "示例数据，出片前替换为保险公司年度理赔报告",
  rows: ROW_LABELS,
  cols: COL_LABELS,
  values: VALUES,
  colors: COLORS,
};

type Props = Partial<typeof DATA> & { sample?: boolean; transparent?: boolean; theme?: DataVizThemeOverride };

export const Heatmap: React.FC<Props> = (p) => {
  const { DV, SEQ, svgText } = useDataViz(p.theme);
  const d = { ...DATA, ...p, colors: p.colors ?? [...SEQ] };
  const frame = useCurrentFrame();
  const box = { x: 330, y: 280, w: 1440, h: 560 };
  const nr = d.rows.length;
  const nc = d.cols.length;
  const cw = box.w / nc;
  const ch = box.h / nr;
  const flat = d.values.flat();
  const lo = Math.min(...flat);
  const hi = Math.max(...flat);
  const stops = d.colors.map((_, i) => i / (d.colors.length - 1));
  const color = (v: number) => interpolateColors((v - lo) / (hi - lo || 1), stops, d.colors);
  let maxR = 0;
  let maxC = 0;
  d.values.forEach((row, r) => row.forEach((v, c) => v === hi && ((maxR = r), (maxC = c))));
  const lab = prog(frame, TIMING.labels);
  const sc = prog(frame, TIMING.scale);
  const focus = prog(frame, TIMING.focus);
  const fx = box.x + maxC * cw;
  const fy = box.y + maxR * ch;
  const fPer = 2 * (cw + ch);
  const legend = { x: box.x + box.w - 520, y: box.y + box.h + 50, w: 520, h: 20 };

  return (
    <ChartFrame title={d.title} subtitle={d.subtitle} source={d.source} sample={p.sample} transparent={p.transparent} theme={p.theme} titleIn={TIMING.title}>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        <defs>
          <linearGradient id="heatmap-scale" x1="0" y1="0" x2="1" y2="0">
            {d.colors.map((c, i) => (
              <stop key={i} offset={stops[i]} stopColor={c} />
            ))}
          </linearGradient>
        </defs>
        {d.rows.map((r, i) => (
          <text key={r} x={box.x - 24} y={box.y + ch * i + ch / 2 + 10} textAnchor="end" opacity={lab} style={svgText(28, DV.ink)}>
            {r}
          </text>
        ))}
        {d.cols.map((c, j) => (
          <text key={c} x={box.x + cw * j + cw / 2} y={box.y - 20} textAnchor="middle" opacity={lab} style={svgText(26)}>
            {c}
          </text>
        ))}
        {d.values.map((row, r) =>
          row.map((v, c) => {
            const t = stagger(frame, TIMING.cells, r + c, 3); // 对角线顺序
            return (
              <rect
                key={`${r}-${c}`}
                x={box.x + c * cw + 2}
                y={box.y + r * ch + 2}
                width={cw - 4}
                height={ch - 4}
                rx={4}
                fill={color(v)}
                opacity={t}
                style={{ transformOrigin: `${box.x + c * cw + cw / 2}px ${box.y + r * ch + ch / 2}px`, transform: `scale(${0.6 + 0.4 * t})` }}
              />
            );
          }),
        )}
        {/* 最大值：描框 + 标数 */}
        <rect x={fx - 2} y={fy - 2} width={cw + 4} height={ch + 4} rx={6} fill="none" stroke={DV.ink} strokeWidth={5} strokeDasharray={fPer} strokeDashoffset={fPer * (1 - focus)} />
        <text x={fx + cw / 2} y={fy + ch / 2 + 12} textAnchor="middle" opacity={focus} style={svgText(32, DV.surface, "num")}>
          {fmt(hi, 0, false)}
        </text>
        {/* 色标 */}
        <g opacity={sc}>
          <rect x={legend.x} y={legend.y} width={legend.w * sc} height={legend.h} rx={4} fill="url(#heatmap-scale)" />
          <text x={legend.x - 16} y={legend.y + 18} textAnchor="end" style={svgText(26)}>
            {`${fmt(lo, 0, false)} ${d.unit}`}
          </text>
          <text x={legend.x + legend.w + 16} y={legend.y + 18} style={svgText(26)}>
            {`${fmt(hi, 0, false)} ${d.unit}`}
          </text>
        </g>
      </svg>
    </ChartFrame>
  );
};

export default Heatmap;
