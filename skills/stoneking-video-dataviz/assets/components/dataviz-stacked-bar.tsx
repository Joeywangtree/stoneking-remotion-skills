/**
 * dataviz-stacked-bar · 堆叠柱状图（总量 + 构成）
 *
 * 什么时候用：既要看总数怎么变，又要看里面哪一块在变，比如各季度健康险收入里百万医疗占了多少。
 *   构成项最多 5 个，再多就合并成「其他」。只关心占比、不关心总数时改用 dataviz-pie-donut。
 * 怎么改：
 *   - 数据：DATA.series 是构成项名称（从下往上堆），DATA.data 每一项是一根柱（label + values，values 顺序和 series 一致）。
 *     highlight 填要强调的构成项（红色，并在柱内标数），其余按分类色顺序取色。
 *   - 速度：改 TIMING，例如 grow: [20, 50] 是一段长满的时长，上一段长完下一段才开始（segGap）。
 *   - 出处：source 必填；换成真数据后把 sample 改成 false。
 *
 * AI 提示词模板：
 * ---
 * 我在做一期保险科普视频，口播这句是：「[口播原句]」。
 * 请整理 [主体，如：某上市险企 2024 年四个季度健康险保费] 的构成数据。
 * 要求：3–6 根柱（时间或类别），每根拆成 2–5 个构成项（单位 [单位]），各项之和等于总数；
 * 指出最该强调的构成项作为 highlight；给出数据来源（公司 + 报告名 + 页码），查不到就写「需核实」，不要编造。
 * 按这个格式输出：{ title, subtitle, unit, highlight, source, series: [...], data: [{ label, values: [...] }] }
 * ---
 */
import React from "react";
import { useCurrentFrame } from "remotion";
import { axisFmt, ChartFrame, DataVizThemeOverride, dur, fmt, Legend, niceTicks, prog, stagger, useDataViz } from "./_kit";

export const DURATION = dur(180);

export const TIMING = {
  title: [0, 15],
  grid: [8, 30],
  grow: [20, 45], // 一段长满的时长
  segGap: 14, // 下一段晚多少帧
  barGap: 4, // 下一根柱晚多少帧
  outline: [90, 120], // 整根柱描边
  labels: [100, 130], // 总数和重点段数值
} as const;

export const DATA = {
  title: "百万医疗，越卖越多",
  subtitle: "某险企健康险季度保费构成，单位：亿元",
  unit: "亿",
  highlight: "百万医疗",
  source: "示例数据，出片前替换为公司季度报告",
  series: ["百万医疗", "重疾险", "惠民保", "其他"],
  data: [
    { label: "一季度", values: [120, 180, 40, 60] },
    { label: "二季度", values: [135, 170, 35, 62] },
    { label: "三季度", values: [150, 165, 30, 65] },
    { label: "四季度", values: [170, 160, 28, 70] },
  ],
};

type Props = Partial<typeof DATA> & { sample?: boolean; transparent?: boolean; theme?: DataVizThemeOverride };

export const StackedBar: React.FC<Props> = (p) => {
  const { CAT, DF, DV, svgText } = useDataViz(p.theme);
  const d = { ...DATA, ...p };
  const frame = useCurrentFrame();
  const box = { x: 220, y: 300, w: 1480, h: 560 };
  const totals = d.data.map((r) => r.values.reduce((s, v) => s + v, 0));
  const { ticks, hi } = niceTicks(Math.max(...totals), 5);
  const n = d.data.length;
  const slot = box.w / n;
  const bw = Math.min(170, slot * 0.5);
  const Y = (v: number) => box.y + box.h - (v / hi) * box.h;
  const others = CAT.slice(1);
  let k = 0;
  const colors = d.series.map((s) => (s === d.highlight ? DV.red : others[k++]));
  const segDur = TIMING.grow[1] - TIMING.grow[0];

  return (
    <ChartFrame title={d.title} subtitle={d.subtitle} source={d.source} sample={p.sample} transparent={p.transparent} theme={p.theme} titleIn={TIMING.title}>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        <defs>
          {colors.map((c, i) => (
            <linearGradient key={i} id={`stacked-bar-${i}`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor={c} stopOpacity={0.8} />
              <stop offset="1" stopColor={c} />
            </linearGradient>
          ))}
        </defs>
        {ticks.map((t, i) => (
          <g key={t} opacity={stagger(frame, TIMING.grid, i, 2)}>
            <line x1={box.x} x2={box.x + box.w} y1={Y(t)} y2={Y(t)} stroke={t === 0 ? DV.axis : DV.grid} strokeWidth={t === 0 ? 3 : 2} />
            <text x={box.x - 20} y={Y(t) + 9} textAnchor="end" style={svgText(26)}>
              {axisFmt(t, hi)}
            </text>
          </g>
        ))}
        {d.data.map((r, i) => {
          const x = box.x + slot * i + (slot - bw) / 2;
          let acc = 0;
          let grown = 0;
          const segs = r.values.map((v, j) => {
            const t0 = TIMING.grow[0] + j * TIMING.segGap + i * TIMING.barGap;
            const g = prog(frame, [t0, t0 + segDur]);
            const y0 = Y(acc);
            const y1 = Y(acc + v * g);
            acc += v * g;
            grown += v * g;
            const h = Math.max(0, y0 - y1 - 2); // 2px 底色缝
            return { v, j, y: y1, h, g };
          });
          const topY = Y(grown);
          const fullH = box.y + box.h - topY;
          const per = 2 * fullH + bw;
          const o = stagger(frame, TIMING.outline, i, 4);
          const lab = stagger(frame, TIMING.labels, i, 4);
          const hiIdx = d.series.indexOf(d.highlight);
          return (
            <g key={r.label}>
              {segs.map((s) => (
                <rect key={s.j} x={x} y={s.y} width={bw} height={s.h} rx={s.j === segs.length - 1 ? 4 : 0} fill={`url(#stacked-bar-${s.j})`} />
              ))}
              <path
                d={`M${x},${box.y + box.h} L${x},${topY} L${x + bw},${topY} L${x + bw},${box.y + box.h}`}
                fill="none"
                stroke={DV.ink}
                strokeWidth={3}
                strokeDasharray={per}
                strokeDashoffset={per * (1 - o)}
                opacity={0.6}
              />
              <text x={x + bw / 2} y={topY - 22} textAnchor="middle" opacity={lab} style={svgText(38, DV.ink, "num")}>
                {fmt(totals[i], 0)}
              </text>
              {hiIdx >= 0 && segs[hiIdx].h > 44 ? (
                <text x={x + bw / 2} y={segs[hiIdx].y + segs[hiIdx].h / 2 + 12} textAnchor="middle" opacity={lab} style={svgText(34, DV.surface, "num")}>
                  {fmt(r.values[hiIdx], 0)}
                </text>
              ) : null}
              <text x={x + bw / 2} y={box.y + box.h + 50} textAnchor="middle" style={{ ...svgText(30, DV.ink), fontFamily: DF.body }}>
                {r.label}
              </text>
            </g>
          );
        })}
      </svg>
      <Legend
        theme={p.theme} items={d.series.map((s, i) => ({ label: s, color: colors[i] }))} x={box.x} y={1080 - 140} opacity={prog(frame, TIMING.grid)} />
    </ChartFrame>
  );
};

export default StackedBar;
