/**
 * dataviz-bar-chart · 柱状图（数据对比）
 *
 * 什么时候用：3–8 个类别比大小，比如各季度保费、各年龄段赔付。超过 8 项改用 dataviz-horizontal-bar。
 * 怎么改：
 *   - 数据：改下面的 DATA（label 类别名，value 数值），highlight 填要强调的那一项（红色），其余是灰色。
 *   - 速度：改 TIMING 里的帧数范围，例如 grow: [20, 80] 表示第 20 帧开始长、第 80 帧长满。
 *   - 出处：source 必填；换成真数据后把 sample 改成 false。
 *
 * AI 提示词模板（把方括号换成你的内容，发给 AI 生成数据）：
 * ---
 * 我在做一期保险科普视频，口播这句是：「[口播原句]」。
 * 请给我一组柱状图数据，用于对比 [比较对象，如：2020–2024 年健康险保费]。
 * 要求：3–8 项；每项给 label（≤6 个字）和 value（数字，单位 [单位]）；
 * 指出最该强调的一项作为 highlight；给出数据来源（机构 + 年份 + 报告名），查不到就写「需核实」，不要编造。
 * 按这个格式输出：{ title, subtitle, unit, highlight, source, data: [{ label, value }] }
 * ---
 */
import React from "react";
import { useCurrentFrame } from "remotion";
import { axisFmt, ChartFrame, DataVizThemeOverride, dur, fmt, niceTicks, prog, stagger, useDataViz } from "./_kit";

export const DURATION = dur(150); // 建议镜头时长（帧，30fps）

export const TIMING = {
  title: [0, 15],
  grid: [8, 30],
  grow: [20, 80], // 柱子生长
  labels: [60, 90], // 数值出现
  focus: [90, 110], // 非重点柱变灰
} as const;

export const DATA = {
  title: "健康险保费逐年上涨",
  subtitle: "全国健康险原保费收入，单位：亿元",
  unit: "亿元",
  highlight: "2024",
  source: "示例数据，出片前替换为国家金融监管总局公开数据",
  data: [
    { label: "2020", value: 8173 },
    { label: "2021", value: 8447 },
    { label: "2022", value: 8653 },
    { label: "2023", value: 9035 },
    { label: "2024", value: 9774 },
  ],
};

type Props = Partial<typeof DATA> & { sample?: boolean; transparent?: boolean; theme?: DataVizThemeOverride };

export const BarChart: React.FC<Props> = (p) => {
  const { DV, DF, NEU, svgText } = useDataViz(p.theme);
  const d = { ...DATA, ...p };
  const frame = useCurrentFrame();
  const box = { x: 220, y: 280, w: 1480, h: 600 };
  const max = Math.max(...d.data.map((r) => r.value));
  const { ticks, hi } = niceTicks(max, 4);
  const n = d.data.length;
  const slot = box.w / n;
  const bw = Math.min(160, slot * 0.56);
  const y = (v: number) => box.y + box.h - (v / hi) * box.h;
  const focus = prog(frame, TIMING.focus);

  return (
    <ChartFrame title={d.title} subtitle={d.subtitle} source={d.source} sample={p.sample} transparent={p.transparent} theme={p.theme} titleIn={TIMING.title}>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        <defs>
          <linearGradient id="bar-hi" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={DV.red} />
            <stop offset="1" stopColor={DV.accentDeep} />
          </linearGradient>
          <linearGradient id="bar-lo" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={NEU[4]} />
            <stop offset="1" stopColor={NEU[0]} />
          </linearGradient>
        </defs>
        {/* 网格和刻度 */}
        {ticks.map((t, i) => (
          <g key={t} opacity={stagger(frame, TIMING.grid, i, 2)}>
            <line x1={box.x} x2={box.x + box.w} y1={y(t)} y2={y(t)} stroke={t === 0 ? DV.axis : DV.grid} strokeWidth={t === 0 ? 3 : 2} />
            <text x={box.x - 20} y={y(t) + 9} textAnchor="end" style={svgText(26)}>
              {axisFmt(t, hi)}
            </text>
          </g>
        ))}
        {d.data.map((r, i) => {
          const g = stagger(frame, TIMING.grow, i, 5);
          const isHi = r.label === d.highlight;
          const top = y(r.value * g);
          const x = box.x + slot * i + (slot - bw) / 2;
          const h = box.y + box.h - top;
          const per = 2 * h + bw; // 描边长度（左、上、右三边）
          const lab = stagger(frame, TIMING.labels, i, 4);
          const dim = isHi ? 1 : 1 - focus * 0.45;
          return (
            <g key={r.label} opacity={dim}>
              {/* 渐层填色 */}
              <path
                d={`M${x},${box.y + box.h} L${x},${top + 6} Q${x},${top} ${x + 6},${top} L${x + bw - 6},${top} Q${x + bw},${top} ${x + bw},${top + 6} L${x + bw},${box.y + box.h}`}
                fill={isHi ? "url(#bar-hi)" : "url(#bar-lo)"}
                fillOpacity={0.15 + 0.85 * g}
              />
              {/* 描线：strokeDashoffset */}
              <path
                d={`M${x},${box.y + box.h} L${x},${top} L${x + bw},${top} L${x + bw},${box.y + box.h}`}
                fill="none"
                stroke={isHi ? DV.red : DV.ink}
                strokeWidth={3}
                strokeDasharray={per}
                strokeDashoffset={per * (1 - g)}
              />
              <text x={x + bw / 2} y={top - 22} textAnchor="middle" opacity={lab} style={svgText(isHi ? 46 : 34, isHi ? DV.red : DV.ink, "num")}>
                {fmt(r.value * g, 0)}
              </text>
              <text x={x + bw / 2} y={box.y + box.h + 50} textAnchor="middle" style={{ ...svgText(30, DV.ink), fontFamily: DF.body }}>
                {r.label}
              </text>
            </g>
          );
        })}
      </svg>
    </ChartFrame>
  );
};

export default BarChart;
