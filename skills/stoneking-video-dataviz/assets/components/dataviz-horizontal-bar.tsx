/**
 * dataviz-horizontal-bar · 水平长条排行（竞赛式生长）
 *
 * 什么时候用：5–10 项排名，类别名比较长，比如「常见重疾的平均治疗费用」。会自动从大到小排序。
 * 怎么改：
 *   - 数据：改 DATA.data（label 名称，value 数值）。第一名自动标红，其余灰色。
 *   - 单位：unit 写在数值后面。
 *   - 速度：改 TIMING，例如 grow: [20, 80] 表示第 20 帧开始长、第 80 帧长满；每条之间错开 gap 帧。
 *
 * AI 提示词模板：
 * ---
 * 我在做一期保险科普视频，口播这句是：「[口播原句]」。
 * 请给我一组 [排行主题，如：常见重大疾病平均治疗费用] 的排行数据。
 * 要求：5–10 项；每项给 label（≤8 个字）和 value（数字，单位 [单位]）；
 * 费用类数据写清是治疗费还是含康复费、哪一年、哪个地区；给出来源（机构 + 年份 + 报告名），
 * 查不到就写「需核实」，不要编造。
 * 按这个格式输出：{ title, subtitle, unit, source, data: [{ label, value }] }
 * ---
 */
import React from "react";
import { useCurrentFrame } from "remotion";
import { axisFmt, ChartFrame, DataVizThemeOverride, dur, fmt, niceTicks, prog, stagger, useDataViz } from "./_kit";

export const DURATION = dur(180);

export const TIMING = {
  title: [0, 15],
  grid: [8, 30],
  rows: [10, 40], // 类别名逐行出现
  grow: [20, 80], // 长条生长
  gap: 5, // 每条错开的帧数
  focus: [110, 130], // 非第一名变淡
} as const;

export const DATA = {
  title: "一场大病要花多少钱？",
  subtitle: "示例：常见重大疾病平均治疗费用，单位：万元",
  unit: "万",
  source: "示例数据，出片前替换为中国保险行业协会重疾表 / 卫健统计年鉴",
  data: [
    { label: "重大器官移植", value: 40 },
    { label: "恶性肿瘤", value: 35 },
    { label: "良性脑肿瘤", value: 30 },
    { label: "冠状动脉搭桥", value: 20 },
    { label: "脑中风后遗症", value: 18 },
    { label: "急性心肌梗死", value: 15 },
    { label: "终末期肾病", value: 12 },
    { label: "重型肝炎", value: 10 },
  ],
};

type Props = Partial<typeof DATA> & { sample?: boolean; transparent?: boolean; theme?: DataVizThemeOverride };

export const HorizontalBar: React.FC<Props> = (p) => {
  const { DV, NEU, svgText } = useDataViz(p.theme);
  const d = { ...DATA, ...p };
  const frame = useCurrentFrame();
  const rows = [...d.data].sort((a, b) => b.value - a.value);
  const box = { x: 460, y: 290, w: 1260, h: 600 };
  const n = rows.length;
  const rowH = box.h / n;
  const bh = Math.min(52, rowH * 0.62);
  const { ticks, hi } = niceTicks(rows[0].value, 4);
  const x = (v: number) => box.x + (v / hi) * box.w;
  const focus = prog(frame, TIMING.focus);

  return (
    <ChartFrame title={d.title} subtitle={d.subtitle} source={d.source} sample={p.sample} transparent={p.transparent} theme={p.theme} titleIn={TIMING.title}>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        <defs>
          <linearGradient id="hbar-hi" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor={DV.accentDeep} />
            <stop offset="1" stopColor={DV.red} />
          </linearGradient>
          <linearGradient id="hbar-lo" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor={NEU[0]} />
            <stop offset="1" stopColor={NEU[4]} />
          </linearGradient>
        </defs>
        {ticks.map((t, i) => (
          <g key={t} opacity={stagger(frame, TIMING.grid, i, 2)}>
            <line x1={x(t)} x2={x(t)} y1={box.y - 10} y2={box.y + box.h} stroke={t === 0 ? DV.axis : DV.grid} strokeWidth={t === 0 ? 3 : 2} />
            <text x={x(t)} y={box.y + box.h + 42} textAnchor="middle" style={svgText(26)}>
              {axisFmt(t, hi)}
            </text>
          </g>
        ))}
        {rows.map((r, i) => {
          const isHi = i === 0;
          const cy = box.y + rowH * i + rowH / 2;
          const g = stagger(frame, TIMING.grow, i, TIMING.gap);
          const rowIn = stagger(frame, TIMING.rows, i, 3);
          const w = x(r.value * g) - box.x;
          const per = 2 * w + bh;
          const dim = isHi ? 1 : 1 - focus * 0.4;
          return (
            <g key={r.label} opacity={dim}>
              <text x={box.x - 24} y={cy + 11} textAnchor="end" opacity={rowIn} style={svgText(30, DV.ink)}>
                {r.label}
              </text>
              <path
                d={`M${box.x},${cy - bh / 2} L${box.x + w - 6},${cy - bh / 2} Q${box.x + w},${cy - bh / 2} ${box.x + w},${cy - bh / 2 + 6} L${box.x + w},${cy + bh / 2 - 6} Q${box.x + w},${cy + bh / 2} ${box.x + w - 6},${cy + bh / 2} L${box.x},${cy + bh / 2} Z`}
                fill={isHi ? "url(#hbar-hi)" : "url(#hbar-lo)"}
                fillOpacity={0.15 + 0.85 * g}
              />
              <path
                d={`M${box.x},${cy - bh / 2} L${box.x + w},${cy - bh / 2} L${box.x + w},${cy + bh / 2} L${box.x},${cy + bh / 2}`}
                fill="none"
                stroke={isHi ? DV.red : DV.ink}
                strokeWidth={3}
                strokeDasharray={per}
                strokeDashoffset={per * (1 - Math.min(1, g * 1.2))}
              />
              <text x={box.x + w + 18} y={cy + 12} opacity={g > 0.02 ? 1 : 0} style={svgText(isHi ? 40 : 32, isHi ? DV.red : DV.ink, "num")}>
                {`${fmt(r.value * g, 0, false)}${d.unit}`}
              </text>
            </g>
          );
        })}
      </svg>
    </ChartFrame>
  );
};

export default HorizontalBar;
