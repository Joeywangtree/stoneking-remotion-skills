/**
 * dataviz-scatter-plot · 散点图（两个数之间的关系）
 *
 * 什么时候用：看一个量随另一个量怎么变，比如年龄越大保费越贵。点要 20 个以上才有意义；少于 10 个改用折线图。
 * 怎么改：
 *   - 数据：改 DATA.data（[x, y] 数组，一个点一组）；xLabel / yLabel 是两根轴的名字。
 *     annotate 是要点名的那个点（红色 + 文字说明），不需要就删掉。trend 控制要不要画趋势线。
 *   - 速度：改 TIMING，例如 dots: [20, 70] 表示第 20 帧开始弹点、第 70 帧弹完。
 *   - 出处：source 必填；换成真数据后把 sample 改成 false。
 *
 * AI 提示词模板：
 * ---
 * 我在做一期保险科普视频，口播这句是：「[口播原句]」。
 * 请整理 [主题，如：市面上 5 款百万医疗险在 0–70 岁各年龄的首年保费]。
 * 要求：每个数据点给 [x 含义, y 含义]，共 20–50 个点；标出一个最适合口播点名的典型点并写一句说明；
 * 给出数据来源（产品名 + 费率表 + 日期），查不到就写「需核实」，不要编造。
 * 按这个格式输出：{ title, subtitle, xLabel, yLabel, source, annotate: { x, y, text }, data: [[x, y], ...] }
 * ---
 */
import React from "react";
import { useCurrentFrame } from "remotion";
import { axisFmt, ChartFrame, DataVizThemeOverride, dur, DV as DEFAULT_DV, linePath, niceTicks, pathLength, prog, useDataViz } from "./_kit";

export const DURATION = dur(180);

export const DOT_R = 11 * 1.8; // 散点半径（原 11 的 1.8 倍）
export const ANNOT_R = 18 * 1.8; // 标注点半径
export const DOT_BASE = DEFAULT_DV.halo; // 散点下的半透明底色圆

export const TIMING = {
  title: [0, 15],
  axes: [8, 30],
  dots: [20, 70], // 所有点在这段时间里依次弹出
  trend: [70, 120], // 趋势线描出
  note: [110, 135], // 典型点标注
} as const;

export const DATA = {
  title: "年龄越大，保费涨得越快",
  subtitle: "百万医疗险首年保费，单位：元/年",
  xLabel: "投保年龄（岁）",
  yLabel: "年保费（元）",
  trend: true,
  annotate: { x: 30, y: 300, text: "30 岁：约 300 元/年" } as { x: number; y: number; text: string } | null,
  source: "示例数据，出片前替换为各产品官网费率表",
  data: [
    [0, 820], [1, 760], [3, 640], [5, 420], [8, 330], [10, 300], [10, 360], [12, 280], [15, 260], [18, 190],
    [20, 210], [20, 170], [22, 230], [25, 250], [27, 280], [30, 300], [30, 260], [30, 360], [32, 330], [35, 380],
    [37, 420], [40, 480], [40, 420], [40, 560], [42, 520], [45, 640], [47, 700], [50, 860], [50, 760], [50, 980],
    [52, 940], [55, 1150], [57, 1250], [60, 1480], [60, 1320], [60, 1700], [62, 1600], [65, 1900], [67, 2050], [70, 2400],
  ] as [number, number][],
};

type Props = Partial<typeof DATA> & { sample?: boolean; transparent?: boolean; theme?: DataVizThemeOverride };

export const ScatterPlot: React.FC<Props> = (p) => {
  const { DV, NEU, svgText } = useDataViz(p.theme);
  const DOT_BASE = DV.halo;
  const d = { ...DATA, ...p };
  const frame = useCurrentFrame();
  const box = { x: 240, y: 290, w: 1440, h: 560 };
  const xs = d.data.map((q) => q[0]);
  const ys = d.data.map((q) => q[1]);
  const xt = niceTicks(Math.max(...xs), 7, Math.min(0, ...xs));
  const yt = niceTicks(Math.max(...ys), 4);
  const X = (v: number) => box.x + ((v - xt.lo) / (xt.hi - xt.lo)) * box.w;
  const Y = (v: number) => box.y + box.h - (v / yt.hi) * box.h;
  const ax = prog(frame, TIMING.axes);

  // 按 x 排序后依次弹出
  const order = d.data.map((q, i) => ({ q, i })).sort((a, b) => a.q[0] - b.q[0]);
  const n = order.length;
  const span = TIMING.dots[1] - TIMING.dots[0];

  // 趋势线：按 x 分箱取平均（每 5 个单位一箱）
  const bins: [number, number][] = [];
  for (let b = xt.lo; b <= xt.hi; b += 5) {
    const inBin = d.data.filter((q) => Math.abs(q[0] - b) <= 3);
    if (inBin.length) bins.push([X(b), Y(inBin.reduce((s, q) => s + q[1], 0) / inBin.length)]);
  }
  const tLen = pathLength(bins);
  const tg = prog(frame, TIMING.trend);
  const note = prog(frame, TIMING.note);
  const a = d.annotate;

  return (
    <ChartFrame title={d.title} subtitle={d.subtitle} source={d.source} sample={p.sample} transparent={p.transparent} theme={p.theme} titleIn={TIMING.title}>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        <defs>
          <radialGradient id="scatter-plot-dot" cx="0.35" cy="0.35" r="0.7">
            <stop offset="0" stopColor={NEU[6]} />
            <stop offset="1" stopColor={DV.ink} />
          </radialGradient>
        </defs>
        {yt.ticks.map((t) => (
          <g key={`y${t}`} opacity={ax}>
            <line x1={box.x} x2={box.x + box.w} y1={Y(t)} y2={Y(t)} stroke={t === 0 ? DV.axis : DV.grid} strokeWidth={t === 0 ? 3 : 2} />
            <text x={box.x - 20} y={Y(t) + 9} textAnchor="end" style={svgText(26)}>
              {axisFmt(t, yt.hi)}
            </text>
          </g>
        ))}
        {xt.ticks.map((t) => (
          <text key={`x${t}`} x={X(t)} y={box.y + box.h + 44} textAnchor="middle" opacity={ax} style={svgText(26)}>
            {t}
          </text>
        ))}
        <text x={box.x + box.w} y={box.y + box.h + 90} textAnchor="end" opacity={ax} style={svgText(26, DV.ink2)}>
          {d.xLabel}
        </text>
        <text x={box.x} y={box.y - 30} textAnchor="start" opacity={ax} style={svgText(26, DV.ink2)}>
          {d.yLabel}
        </text>
        {order.map(({ q }, k) => {
          const t0 = TIMING.dots[0] + (k / n) * span * 0.7;
          const s = prog(frame, [t0, t0 + span * 0.3]);
          return (
            <g key={k}>
              <circle cx={X(q[0])} cy={Y(q[1])} r={DOT_R * 1.45 * s} fill={DOT_BASE} fillOpacity={0.45} />
              <circle cx={X(q[0])} cy={Y(q[1])} r={DOT_R * s} fill="url(#scatter-plot-dot)" fillOpacity={0.75} stroke={DV.surface} strokeWidth={2} />
            </g>
          );
        })}
        {d.trend && bins.length > 1 ? (
          <path d={linePath(bins)} fill="none" stroke={DV.ink2} strokeWidth={5} strokeDasharray={tLen} strokeDashoffset={tLen * (1 - tg)} strokeLinecap="round" opacity={0.7} />
        ) : null}
        {a ? (
          <g opacity={note}>
            <circle cx={X(a.x)} cy={Y(a.y)} r={ANNOT_R * 1.45} fill={DOT_BASE} fillOpacity={0.45} />
            <circle cx={X(a.x)} cy={Y(a.y)} r={ANNOT_R} fill={DV.red} stroke={DV.surface} strokeWidth={3} />
            <line x1={X(a.x)} y1={Y(a.y) - ANNOT_R * 1.45 - 4} x2={X(a.x)} y2={Y(a.y) - 150 * note} stroke={DV.red} strokeWidth={4} />
            <text x={X(a.x) + 16} y={Y(a.y) - 130} style={svgText(40, DV.ink, "num")}>
              {a.text}
            </text>
          </g>
        ) : null}
      </svg>
    </ChartFrame>
  );
};

export default ScatterPlot;
