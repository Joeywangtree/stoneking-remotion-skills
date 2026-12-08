/**
 * dataviz-radar · 能力雷达图
 *
 * 什么时候用：2 款（最多 3 款）产品在 5–8 个维度上打分对比，比如两款百万医疗险的保障项。
 * 怎么改：
 *   - 数据：改 DATA.axes（维度名，按顺时针排）和 DATA.series（name 产品名，values 每个维度的分数，和 axes 一一对应）。
 *     highlight 填要强调的产品（红色），另一款用青蓝。
 *   - 速度：改 TIMING，例如 draw: [30, 90] 表示第 30 帧开始描多边形、第 90 帧描完。
 *   - 出处：source 必填；换成真数据后把 sample 改成 false。
 *
 * AI 提示词模板：
 * ---
 * 我在做一期保险科普视频，口播这句是：「[口播原句]」。
 * 请帮我对比 [产品 A] 和 [产品 B] 两款 [险种] 在这些维度上的表现：[维度列表，5–8 个]。
 * 要求：每个维度按 0–[满分] 打分，并写一句打分依据（来自条款原文）；
 * 指出最该强调的一款作为 highlight；给出依据来源（产品条款 / 官网页面 + 日期），查不到就写「需核实」，不要编造。
 * 按这个格式输出：{ title, subtitle, max, highlight, source, axes: [...], series: [{ name, values: [...] }] }
 * ---
 */
import React from "react";
import { useCurrentFrame } from "remotion";
import { ChartFrame, DataVizThemeOverride, dur, Legend, linePath, pathLength, prog, stagger, useDataViz } from "./_kit";

export const DURATION = dur(180);

export const TIMING = {
  title: [0, 15],
  web: [8, 40], // 蛛网和轴
  draw: [30, 90], // 多边形描线（第二款晚 20 帧）
  fill: [70, 110], // 渐层填色
  labels: [100, 130], // 顶点分数
} as const;

export const DATA = {
  title: "两款百万医疗险，差在哪？",
  subtitle: "按条款打分，满分 5 分",
  max: 5,
  highlight: "产品 A",
  source: "示例数据，出片前替换为两款产品的条款原文与官网说明",
  axes: ["保证续保", "免赔额", "外购药", "质子重离子", "增值服务", "价格友好"],
  series: [
    { name: "产品 A", values: [5, 4, 4, 5, 3, 3] },
    { name: "产品 B", values: [2, 3, 3, 4, 4, 5] },
  ],
};

type Props = Partial<typeof DATA> & { sample?: boolean; transparent?: boolean; theme?: DataVizThemeOverride };

export const Radar: React.FC<Props> = (p) => {
  const { CAT, DV, svgText } = useDataViz(p.theme);
  const d = { ...DATA, ...p };
  const frame = useCurrentFrame();
  const cx = 960;
  const cy = 600;
  const R = 300;
  const n = d.axes.length;
  const ang = (i: number) => (i / n) * Math.PI * 2;
  const pt = (i: number, v: number): [number, number] => [cx + R * (v / d.max) * Math.sin(ang(i)), cy - R * (v / d.max) * Math.cos(ang(i))];
  // 高亮的产品用红，其余按分类色顺序（跳过红）
  const others = CAT.slice(1);
  let k = 0;
  const colors = d.series.map((s) => (s.name === d.highlight ? DV.red : others[k++]));
  const web = prog(frame, TIMING.web);

  return (
    <ChartFrame title={d.title} subtitle={d.subtitle} source={d.source} sample={p.sample} transparent={p.transparent} theme={p.theme} titleIn={TIMING.title}>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        <defs>
          {d.series.map((s, si) => (
            <radialGradient key={s.name} id={`radar-fill-${si}`} cx={cx} cy={cy} r={R} gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor={colors[si]} stopOpacity={0.05} />
              <stop offset="1" stopColor={colors[si]} stopOpacity={0.35} />
            </radialGradient>
          ))}
        </defs>
        {/* 蛛网 */}
        {Array.from({ length: d.max }, (_, l) => {
          const pts = d.axes.map((_, i) => pt(i, l + 1));
          return <path key={l} d={linePath([...pts, pts[0]])} fill="none" stroke={DV.grid} strokeWidth={2} opacity={web} />;
        })}
        {d.axes.map((a, i) => {
          const [x, y] = pt(i, d.max * web);
          const [lx, ly0] = pt(i, d.max * 1.14);
          const c = Math.cos(ang(i));
          const ly = ly0 + (c > 0.9 ? -8 : c < -0.9 ? 24 : 0); // 顶部轴名上移、底部下移
          const s = Math.sin(ang(i));
          return (
            <g key={a}>
              <line x1={cx} y1={cy} x2={x} y2={y} stroke={DV.grid} strokeWidth={2} />
              <text x={lx} y={ly + 10} textAnchor={Math.abs(s) < 0.2 ? "middle" : s > 0 ? "start" : "end"} opacity={web} style={svgText(30, DV.ink)}>
                {a}
              </text>
            </g>
          );
        })}
        {d.series.map((s, si) => {
          const pts = s.values.map((v, i) => pt(i, v));
          const closed = [...pts, pts[0]];
          const len = pathLength(closed);
          const g = stagger(frame, TIMING.draw, si, 20);
          const f = stagger(frame, TIMING.fill, si, 20);
          const lab = stagger(frame, TIMING.labels, si, 10);
          const isHi = s.name === d.highlight;
          return (
            <g key={s.name}>
              <path d={linePath(closed)} fill={`url(#radar-fill-${si})`} opacity={f} />
              <path d={linePath(closed)} fill="none" stroke={colors[si]} strokeWidth={6} strokeLinejoin="round" strokeDasharray={len} strokeDashoffset={len * (1 - g)} />
              {pts.map(([x, y], i) => (
                <circle key={i} cx={x} cy={y} r={9} fill={colors[si]} stroke={DV.surface} strokeWidth={3} opacity={f} />
              ))}
              {/* 只给强调的那款标分数，避免数字铺满 */}
              {isHi
                ? pts.map(([x, y], i) => {
                    const dx = -Math.sin(ang(i)) * 38; // 往圆心方向放，避开轴名
                    const dy = Math.cos(ang(i)) * 38;
                    return (
                      <text key={i} x={x + dx} y={y + dy + 10} textAnchor="middle" opacity={lab} style={{ ...svgText(32, DV.ink, "num"), paintOrder: "stroke", stroke: DV.surface, strokeWidth: 6 }}>
                        {s.values[i]}
                      </text>
                    );
                  })
                : null}
            </g>
          );
        })}
      </svg>
      <Legend
        theme={p.theme} items={d.series.map((s, i) => ({ label: s.name, color: colors[i] }))} x={1440} y={300} opacity={web} shape="line" />
    </ChartFrame>
  );
};

export default Radar;
