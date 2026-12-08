/**
 * dataviz-pie-donut · 甜甜圈图（构成占比）
 *
 * 什么时候用：一个总数由 2–4 块组成，要说「其中某一块占多少」，比如「30 万住院费谁出了多少钱」。
 *   超过 4 块改用 dataviz-treemap 或 dataviz-horizontal-bar；要看随时间变化用 dataviz-stacked-bar。
 * 怎么改：
 *   - 数据：改 DATA.data（label 名称，value 金额）。各项加起来就是中心的总数。
 *   - 重点：highlight 填要强调的一块（红色），中心大数字显示这一块；其余按固定顺序用分类色。
 *   - 速度：改 TIMING，例如 draw: [20, 90] 表示扇区从第 20 帧开始依次画出、第 90 帧画完。
 *
 * AI 提示词模板：
 * ---
 * 我在做一期保险科普视频，口播这句是：「[口播原句]」。
 * 请按 [城市] [年份] 医保政策和 [商业险产品] 条款，拆一笔 [金额] 元住院费由谁支付：
 * 医保统筹 / 商业险 / 其他（惠民保、单位补充等）/ 个人自付。
 * 要求：2–4 项；每项给 label（≤6 个字）和 value（元），加起来必须等于总额；
 * 写明每项按什么规则算出；查不到就写「需核实」，不要编造。
 * 按这个格式输出：{ title, subtitle, highlight, source, data: [{ label, value }] }
 * ---
 */
import React from "react";
import { useCurrentFrame } from "remotion";
import { arcPath, ChartFrame, DataVizThemeOverride, dur, fmt, prog, stagger, useDataViz } from "./_kit";

export const DURATION = dur(180);

export const TIMING = {
  title: [0, 15],
  draw: [20, 90], // 扇区依次画出（总范围，按占比分给每块）
  labels: [60, 100], // 图例逐行出现（名称、金额、占比）
  center: [80, 110], // 中心大数字
  focus: [110, 130], // 重点块向外弹出
} as const;

export const DATA = {
  title: "30 万住院费，谁出了多少？",
  subtitle: "职工医保（起付线 1,000 元，目录内报销 70%）+ 百万医疗险（免赔额 1 万元），单位：元",
  highlight: "个人自付",
  centerLabel: "个人只需自付",
  source: "示例数据，出片前替换为当地医保政策 + 产品条款测算",
  data: [
    { label: "医保统筹", value: 146300 },
    { label: "百万医疗险", value: 143700 },
    { label: "个人自付", value: 10000 },
  ],
};

type Props = Partial<typeof DATA> & { sample?: boolean; transparent?: boolean; theme?: DataVizThemeOverride };

export const PieDonut: React.FC<Props> = (p) => {
  const { CAT, DF, DV, svgText } = useDataViz(p.theme);
  const d = { ...DATA, ...p };
  const frame = useCurrentFrame();
  const total = d.data.reduce((s, r) => s + r.value, 0);
  const cx = 720;
  const cy = 600;
  const r1 = 300;
  const r0 = 190;
  const rot = Math.PI / 2 + (d.data[d.data.length - 1].value / total) * Math.PI; // 让最后一块（通常是重点）朝右，对着图例
  const gapA = 0.012; // 扇区之间留 2–3px 底色缝
  const draw = prog(frame, TIMING.draw);
  const focus = prog(frame, TIMING.focus);
  const center = prog(frame, TIMING.center);
  // 分类色：去掉红色后按固定顺序给非重点项
  const others = CAT.filter((c) => c !== DV.red);
  let k = 0;
  const colors = d.data.map((r) => (r.label === d.highlight ? DV.red : others[k++]));
  const hiRow = d.data.find((r) => r.label === d.highlight) ?? d.data[0];
  const outline = 2 * Math.PI * (r1 + 14);

  let acc = 0;
  const segs = d.data.map((r, i) => {
    const a0 = (acc / total) * Math.PI * 2;
    acc += r.value;
    const a1 = (acc / total) * Math.PI * 2;
    return { ...r, a0, a1, color: colors[i], i, pct: (r.value / total) * 100 };
  });

  return (
    <ChartFrame title={d.title} subtitle={d.subtitle} source={d.source} sample={p.sample} transparent={p.transparent} theme={p.theme} titleIn={TIMING.title}>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        <defs>
          {segs.map((s) => (
            <radialGradient key={s.label} id={`pie-donut-g${s.i}`} cx={cx} cy={cy} r={r1} gradientUnits="userSpaceOnUse">
              <stop offset={r0 / r1} stopColor={s.color} stopOpacity={0.75} />
              <stop offset="1" stopColor={s.color} />
            </radialGradient>
          ))}
        </defs>
        {/* 外圈描线 */}
        <circle cx={cx} cy={cy} r={r1 + 14} fill="none" stroke={DV.grid} strokeWidth={2} strokeDasharray={outline} strokeDashoffset={outline * (1 - draw)} transform={`rotate(${(rot * 180) / Math.PI - 90} ${cx} ${cy})`} />
        {segs.map((s) => {
          const sweep = draw * Math.PI * 2; // 当前画到的角度
          if (sweep <= s.a0) return null;
          const a1 = Math.min(s.a1, sweep);
          const isHi = s.label === d.highlight;
          const mid = rot + (s.a0 + s.a1) / 2;
          const push = isHi ? focus * 26 : 0;
          const dx = push * Math.sin(mid);
          const dy = -push * Math.cos(mid);
          const gA = Math.min(gapA, (a1 - s.a0) / 3);
          return (
            <path key={s.label} d={arcPath(cx + dx, cy + dy, r0, r1 + (isHi ? focus * 10 : 0), rot + s.a0 + gA, rot + a1 - gA)} fill={`url(#pie-donut-g${s.i})`} />
          );
        })}
        {/* 中心大数字 */}
        <g opacity={center}>
          <text x={cx} y={cy - 50} textAnchor="middle" style={svgText(30, DV.ink2)}>
            {d.centerLabel}
          </text>
          <text x={cx} y={cy + 40} textAnchor="middle" style={{ ...svgText(96, DV.red, "num"), fontFamily: DF.num }}>
            {fmt(hiRow.value * center, 1)}
          </text>
          <text x={cx} y={cy + 92} textAnchor="middle" style={svgText(28, DV.ink2)}>
            {`总费用 ${fmt(total, 0)}元`}
          </text>
        </g>
      </svg>
      {/* 图例：名称 + 金额 */}
      <div style={{ position: "absolute", left: 1140, top: 440, display: "flex", flexDirection: "column", gap: 34 }}>
        {segs.map((s) => {
          const t = stagger(frame, TIMING.labels, s.i, 6);
          const isHi = s.label === d.highlight;
          return (
            <div key={s.label} style={{ opacity: t, display: "flex", alignItems: "center", gap: 18 }}>
              <div style={{ width: 28, height: 28, borderRadius: 4, background: s.color }} />
              <div style={{ fontSize: 32, color: DV.ink, width: 200 }}>{s.label}</div>
              <div style={{ fontFamily: DF.num, fontSize: isHi ? 40 : 34, color: isHi ? DV.red : DV.ink, width: 190, textAlign: "right" }}>{fmt(s.value, 0, false)}</div>
              <div style={{ fontSize: 28, color: DV.ink2, width: 100, textAlign: "right" }}>{`${+s.pct.toFixed(1)}%`}</div>
            </div>
          );
        })}
      </div>
    </ChartFrame>
  );
};

export default PieDonut;
