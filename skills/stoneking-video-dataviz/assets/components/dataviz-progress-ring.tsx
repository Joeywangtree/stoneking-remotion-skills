/**
 * dataviz-progress-ring · 环形进度图
 *
 * 什么时候用：讲 1–3 个「占比 / 达成率」，比如报销比例、赔付率。每个环只讲一个百分比。
 * 怎么改：
 *   - 数据：改 DATA.data（label 名称，value 0–100 的百分比，note 环下的小字）；highlight 填要强调的那一项（红色），其余是墨黑。
 *   - 速度：改 TIMING，例如 draw: [20, 80] 表示第 20 帧开始描环、第 80 帧描满。
 *   - 出处：source 必填；换成真数据后把 sample 改成 false。
 *
 * AI 提示词模板：
 * ---
 * 我在做一期保险科普视频，口播这句是：「[口播原句]」。
 * 请给我 1–3 个百分比数据，用环形进度图展示 [主题，如：职工医保和居民医保的住院报销比例]。
 * 要求：每项给 label（≤8 个字）、value（0–100 的数字）、note（≤12 个字的补充说明）；
 * 指出最该强调的一项作为 highlight；给出数据来源（机构 + 年份 + 文件名），查不到就写「需核实」，不要编造。
 * 按这个格式输出：{ title, subtitle, highlight, source, data: [{ label, value, note }] }
 * ---
 */
import React from "react";
import { useCurrentFrame } from "remotion";
import { ChartFrame, DataVizThemeOverride, dur, stagger, useDataViz } from "./_kit";

export const DURATION = dur(150);

export const TIMING = {
  title: [0, 15],
  track: [8, 28], // 底环出现
  draw: [20, 80], // 进度环描线
  labels: [50, 80], // 名称和说明
} as const;

export const DATA = {
  title: "住院费用，医保能报多少？",
  subtitle: "政策范围内住院费用报销比例",
  highlight: "职工医保",
  source: "示例数据，出片前替换为国家医保局《全国医疗保障事业发展统计公报》",
  data: [
    { label: "职工医保", value: 80, note: "政策范围内" },
    { label: "居民医保", value: 70, note: "政策范围内" },
  ],
};

type Props = Partial<typeof DATA> & { sample?: boolean; transparent?: boolean; theme?: DataVizThemeOverride };

export const ProgressRing: React.FC<Props> = (p) => {
  const { DF, DV, NEU, SEQ, svgText } = useDataViz(p.theme);
  const d = { ...DATA, ...p };
  const frame = useCurrentFrame();
  const n = d.data.length;
  const r = n === 1 ? 250 : n === 2 ? 220 : 180;
  const sw = n === 3 ? 44 : 52;
  const cy = 590;
  const span = n === 1 ? 1920 : 1500; // 环之间不要隔太远
  const gap = span / n;
  const x0 = (1920 - span) / 2;
  const C = 2 * Math.PI * r;

  return (
    <ChartFrame title={d.title} subtitle={d.subtitle} source={d.source} sample={p.sample} transparent={p.transparent} theme={p.theme} titleIn={TIMING.title}>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        <defs>
          <linearGradient id="progress-ring-hi" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={SEQ[2]} />
            <stop offset="1" stopColor={DV.red} />
          </linearGradient>
          <linearGradient id="progress-ring-lo" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={NEU[5]} />
            <stop offset="1" stopColor={DV.ink} />
          </linearGradient>
        </defs>
        {d.data.map((row, i) => {
          const cx = x0 + gap * i + gap / 2;
          const isHi = row.label === d.highlight;
          const tr = stagger(frame, TIMING.track, i, 4);
          const g = stagger(frame, TIMING.draw, i, 8);
          const lab = stagger(frame, TIMING.labels, i, 6);
          const v = (row.value / 100) * g;
          return (
            <g key={row.label}>
              <circle cx={cx} cy={cy} r={r} fill="none" stroke={DV.grid} strokeWidth={sw} opacity={tr} />
              <circle
                cx={cx}
                cy={cy}
                r={r}
                fill="none"
                stroke={isHi ? "url(#progress-ring-hi)" : "url(#progress-ring-lo)"}
                strokeWidth={sw}
                strokeLinecap="round"
                strokeDasharray={C}
                strokeDashoffset={C * (1 - v)}
                transform={`rotate(-90 ${cx} ${cy})`}
                opacity={g > 0.001 ? 1 : 0}
              />
              <text x={cx} y={cy + (n === 3 ? 30 : 36)} textAnchor="middle" style={svgText(n === 3 ? 96 : 120, isHi ? DV.red : DV.ink, "num")}>
                {Math.round(row.value * g)}
                <tspan style={{ fontSize: n === 3 ? 48 : 60 }}>%</tspan>
              </text>
              <text x={cx} y={cy + r + sw / 2 + 64} textAnchor="middle" opacity={lab} style={{ ...svgText(38, DV.ink), fontFamily: DF.head }}>
                {row.label}
              </text>
              {row.note ? (
                <text x={cx} y={cy + r + sw / 2 + 108} textAnchor="middle" opacity={lab} style={svgText(26, DV.ink2)}>
                  {row.note}
                </text>
              ) : null}
            </g>
          );
        })}
      </svg>
    </ChartFrame>
  );
};

export default ProgressRing;
