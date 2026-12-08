/**
 * dataviz-area-chart · 面积折线图（趋势对比）
 *
 * 什么时候用：两条随时间变化的数，想让观众看见「两条线中间的差距」在变大或变小。
 *   比如人均医疗费用 vs 医保人均报销，中间那块就是自己掏的钱。
 * 怎么改：
 *   - 数据：改 DATA.data（year 年份，total 上面那条，covered 下面那条），seriesNames 改图例名字。
 *   - 速度：改 TIMING，draw: [20, 90] 表示第 20 帧开始描线、第 90 帧画完；gap 是红色缺口填色的时间。
 *   - 出处：source 必填；换成真数据后把 sample 改成 false。
 *
 * AI 提示词模板：
 * ---
 * 我在做一期保险科普视频，口播这句是：「[口播原句]」。
 * 请给我两条按年份变化的数据，用于对比 [上面那条，如：人均医疗费用] 和 [下面那条，如：医保人均报销]，
 * 时间范围 [起止年份]，单位 [单位]。上面那条每年都要大于等于下面那条。
 * 给出数据来源（机构 + 年份 + 报告名），查不到就写「需核实」，不要编造。
 * 按这个格式输出：{ title, subtitle, unit, seriesNames: [上, 下, 差值名], source, data: [{ year, total, covered }] }
 * ---
 */
import React from "react";
import { useCurrentFrame } from "remotion";
import { axisFmt, ChartFrame, DataVizThemeOverride, dur, fmt, Legend, linePath, niceTicks, pathLength, prog, stagger, useDataViz } from "./_kit";

export const DURATION = dur(180);

export const TIMING = {
  title: [0, 15],
  grid: [8, 30],
  draw: [20, 90], // 两条线描出来
  fill: [50, 110], // 下方面积渐层填色
  gap: [95, 130], // 红色缺口出现
  labels: [120, 150], // 末端数值和缺口标注
} as const;

export const DATA = {
  title: "看病花的钱，医保只管一半",
  subtitle: "人均医疗费用与医保人均报销，单位：元",
  unit: "元",
  seriesNames: ["人均医疗费用", "医保人均报销", "自己掏的钱"],
  source: "示例数据，出片前替换为《全国医疗保障事业发展统计公报》及国家卫健委统计年鉴",
  data: [
    { year: "2015", total: 2420, covered: 1290 },
    { year: "2016", total: 2610, covered: 1380 },
    { year: "2017", total: 2830, covered: 1480 },
    { year: "2018", total: 3070, covered: 1590 },
    { year: "2019", total: 3320, covered: 1720 },
    { year: "2020", total: 3410, covered: 1790 },
    { year: "2021", total: 3730, covered: 1950 },
    { year: "2022", total: 3960, covered: 2080 },
    { year: "2023", total: 4320, covered: 2260 },
    { year: "2024", total: 4610, covered: 2410 },
  ],
};

type Props = Partial<typeof DATA> & { sample?: boolean; transparent?: boolean; theme?: DataVizThemeOverride };

export const AreaChart: React.FC<Props> = (p) => {
  const { CAT, DV, svgText } = useDataViz(p.theme);
  const d = { ...DATA, ...p };
  const frame = useCurrentFrame();
  const box = { x: 220, y: 300, w: 1280, h: 560 };
  const max = Math.max(...d.data.map((r) => r.total));
  const { ticks, hi } = niceTicks(max, 4);
  const n = d.data.length;
  const x = (i: number) => box.x + (box.w * i) / (n - 1);
  const y = (v: number) => box.y + box.h - (v / hi) * box.h;
  const top: [number, number][] = d.data.map((r, i) => [x(i), y(r.total)]);
  const bot: [number, number][] = d.data.map((r, i) => [x(i), y(r.covered)]);
  const base = box.y + box.h;

  const draw = prog(frame, TIMING.draw);
  const fill = prog(frame, TIMING.fill);
  const gap = prog(frame, TIMING.gap);
  const lab = prog(frame, TIMING.labels);
  const lenTop = pathLength(top);
  const lenBot = pathLength(bot);

  // 面积和缺口：随描线进度从左往右露出（clipPath 宽度）
  const reveal = box.x + box.w * draw;
  const areaBot = `${linePath(bot)} L${x(n - 1)},${base} L${x(0)},${base} Z`;
  const gapPath = `${linePath(top)} ${bot
    .slice()
    .reverse()
    .map((pt) => `L${pt[0]},${pt[1]}`)
    .join(" ")} Z`;

  const last = d.data[n - 1];
  const lastGap = last.total - last.covered;
  const lx = x(n - 1);

  return (
    <ChartFrame title={d.title} subtitle={d.subtitle} source={d.source} sample={p.sample} transparent={p.transparent} theme={p.theme} titleIn={TIMING.title}>
      <Legend
        theme={p.theme}
        x={220}
        y={232}
        opacity={prog(frame, TIMING.grid)}
        items={[
          { label: d.seriesNames[0], color: DV.ink },
          { label: d.seriesNames[1], color: CAT[1] },
          { label: d.seriesNames[2], color: DV.red },
        ]}
      />
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        <defs>
          <linearGradient id="area-chart-cov" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={CAT[1]} stopOpacity={0.55} />
            <stop offset="1" stopColor={CAT[1]} stopOpacity={0.08} />
          </linearGradient>
          <linearGradient id="area-chart-gap" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={DV.red} stopOpacity={0.75} />
            <stop offset="1" stopColor={DV.red} stopOpacity={0.35} />
          </linearGradient>
          <clipPath id="area-chart-reveal">
            <rect x={0} y={0} width={reveal} height={1080} />
          </clipPath>
        </defs>

        {ticks.map((t, i) => (
          <g key={t} opacity={stagger(frame, TIMING.grid, i, 2)}>
            <line x1={box.x} x2={box.x + box.w} y1={y(t)} y2={y(t)} stroke={t === 0 ? DV.axis : DV.grid} strokeWidth={t === 0 ? 3 : 2} />
            <text x={box.x - 20} y={y(t) + 9} textAnchor="end" style={svgText(26)}>
              {axisFmt(t, hi)}
            </text>
          </g>
        ))}
        {d.data.map((r, i) =>
          i % 3 === 0 || i === n - 1 ? (
            <text key={r.year} x={x(i)} y={base + 48} textAnchor="middle" style={svgText(28, DV.ink2)}>
              {r.year}
            </text>
          ) : null,
        )}

        <g clipPath="url(#area-chart-reveal)">
          <path d={areaBot} fill="url(#area-chart-cov)" opacity={fill} />
          <path d={gapPath} fill="url(#area-chart-gap)" opacity={gap} />
        </g>

        {/* 描线：strokeDashoffset */}
        <path d={linePath(bot)} fill="none" stroke={CAT[1]} strokeWidth={5} strokeLinejoin="round" strokeLinecap="round" strokeDasharray={lenBot} strokeDashoffset={lenBot * (1 - draw)} />
        <path d={linePath(top)} fill="none" stroke={DV.ink} strokeWidth={6} strokeLinejoin="round" strokeLinecap="round" strokeDasharray={lenTop} strokeDashoffset={lenTop * (1 - draw)} />

        {/* 末端点 + 数值 */}
        <g opacity={lab}>
          <circle cx={lx} cy={y(last.total)} r={10} fill={DV.ink} stroke={DV.surface} strokeWidth={3} />
          <circle cx={lx} cy={y(last.covered)} r={10} fill={CAT[1]} stroke={DV.surface} strokeWidth={3} />
          <text x={lx + 26} y={y(last.total) + 11} style={svgText(34, DV.ink, "num")}>
            {fmt(last.total, 0, false)}
          </text>
          <text x={lx + 26} y={y(last.covered) + 11} style={svgText(34, DV.ink, "num")}>
            {fmt(last.covered, 0, false)}
          </text>
          {/* 缺口标注：竖向括号 + 大数字 */}
          <line x1={lx + 140} x2={lx + 140} y1={y(last.total)} y2={y(last.covered)} stroke={DV.red} strokeWidth={4} />
          <line x1={lx + 130} x2={lx + 150} y1={y(last.total)} y2={y(last.total)} stroke={DV.red} strokeWidth={4} />
          <line x1={lx + 130} x2={lx + 150} y1={y(last.covered)} y2={y(last.covered)} stroke={DV.red} strokeWidth={4} />
          <text x={lx + 166} y={(y(last.total) + y(last.covered)) / 2 - 4} style={svgText(26, DV.ink2)}>
            {d.seriesNames[2]}
          </text>
          <text x={lx + 166} y={(y(last.total) + y(last.covered)) / 2 + 46} style={svgText(48, DV.red, "num")}>
            {fmt(lastGap * lab, 0, false)}
          </text>
        </g>
      </svg>
    </ChartFrame>
  );
};

export default AreaChart;
