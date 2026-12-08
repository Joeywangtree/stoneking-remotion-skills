/**
 * dataviz-waterfall · 瀑布图（一个数一步步加减到另一个数）
 *
 * 什么时候用：讲「从 A 到 B 中间扣掉 / 加上了什么」，比如 30 万住院费，医保报一块、商业险赔一块，最后自己掏多少。
 * 怎么改：
 *   - 数据：DATA.data 按顺序排。type 有三种：
 *       "total"    起点或终点的总额，要写 value；
 *       "delta"    加减项，value 正数是增加、负数是减少（报销、赔付写负数）；
 *       "subtotal" 中途小计，不写 value，自动算到这一步为止的累计。
 *     highlight 填要强调的那一项（红色），通常是最后的「个人自付」。
 *   - 速度：改 TIMING，例如 step: [20, 45] 是一根柱长出的时长，下一根晚 TIMING.gap 帧。
 *   - 出处：source 必填；换成真数据后把 sample 改成 false。
 *
 * AI 提示词模板：
 * ---
 * 我在做一期保险科普视频，口播这句是：「[口播原句]」。
 * 请按 [场景，如：居民医保参保人在 [城市] 住院花费 30 万，有一份免赔额 1 万的百万医疗险] 算一遍谁付多少。
 * 要求：从总费用开始，每一步写一个减项（如 医保统筹报销、百万医疗赔付），最后得到个人自付；所有加减必须算得通；
 * 每一步写出计算依据（起付线、报销比例、封顶线、免赔额）和出处（地区 + 年份 + 文件 / 条款），查不到就写「需核实」，不要编造。
 * 按这个格式输出：{ title, subtitle, unit, highlight, source, data: [{ label, type, value }] }
 * ---
 */
import React from "react";
import { useCurrentFrame } from "remotion";
import { axisFmt, ChartFrame, DataVizThemeOverride, dur, niceTicks, prog, useDataViz } from "./_kit";

export const DURATION = dur(210);

export const TIMING = {
  title: [0, 15],
  grid: [8, 30],
  step: [20, 45], // 一根柱长出的时长
  gap: 22, // 下一根柱晚多少帧
  labels: [10, 30], // 相对每根柱开始的帧数
} as const;

type Step = { label: string; type: "total" | "delta" | "subtotal"; value?: number };

export const DATA = {
  title: "30 万住院费，最后自己掏 1 万",
  subtitle: "职工医保（起付线 1,000 元，目录内报销 70%）+ 百万医疗险（免赔额 1 万元），单位：万元",
  unit: "万",
  highlight: "个人自付",
  source: "示例数据，出片前按当地医保政策和产品条款重新计算",
  data: [
    { label: "住院总费用", type: "total", value: 30 },
    { label: "医保统筹报销", type: "delta", value: -14.63 },
    { label: "医保后剩余", type: "subtotal" },
    { label: "百万医疗赔付", type: "delta", value: -14.37 },
    { label: "个人自付", type: "total", value: 1 },
  ] as Step[],
};

type Props = Partial<typeof DATA> & { sample?: boolean; transparent?: boolean; theme?: DataVizThemeOverride };

export const Waterfall: React.FC<Props> = (p) => {
  const { DF, DV, NEU, svgText } = useDataViz(p.theme);
  const d = { ...DATA, ...p };
  const frame = useCurrentFrame();
  const box = { x: 220, y: 300, w: 1480, h: 560 };

  // 算每根柱的起止
  let run = 0;
  const bars = d.data.map((s) => {
    if (s.type === "delta") {
      const from = run;
      run += s.value ?? 0;
      return { s, from, to: run };
    }
    if (s.type === "subtotal") return { s, from: 0, to: run };
    run = s.value ?? run;
    return { s, from: 0, to: run };
  });
  const max = Math.max(...bars.map((b) => Math.max(b.from, b.to)));
  const { ticks, hi } = niceTicks(max, 4);
  const Y = (v: number) => box.y + box.h - (v / hi) * box.h;
  const n = bars.length;
  const slot = box.w / n;
  const bw = Math.min(170, slot * 0.56);
  const dur = TIMING.step[1] - TIMING.step[0];
  const fmtV = (v: number) => `${+v.toFixed(2)}${d.unit}`;

  return (
    <ChartFrame title={d.title} subtitle={d.subtitle} source={d.source} sample={p.sample} transparent={p.transparent} theme={p.theme} titleIn={TIMING.title}>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        <defs>
          <linearGradient id="waterfall-total" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={NEU[4]} />
            <stop offset="1" stopColor={NEU[0]} />
          </linearGradient>
          <linearGradient id="waterfall-down" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={DV.goodLight} />
            <stop offset="1" stopColor={DV.good} />
          </linearGradient>
          <linearGradient id="waterfall-hi" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={DV.red} />
            <stop offset="1" stopColor={DV.accentDeep} />
          </linearGradient>
        </defs>
        {ticks.map((t, i) => (
          <g key={t} opacity={prog(frame, [TIMING.grid[0] + i * 2, TIMING.grid[1] + i * 2])}>
            <line x1={box.x} x2={box.x + box.w} y1={Y(t)} y2={Y(t)} stroke={t === 0 ? DV.axis : DV.grid} strokeWidth={t === 0 ? 3 : 2} />
            <text x={box.x - 20} y={Y(t) + 9} textAnchor="end" style={svgText(26)}>
              {axisFmt(t, hi)}
            </text>
          </g>
        ))}
        {bars.map((b, i) => {
          const t0 = TIMING.step[0] + i * TIMING.gap;
          const g = prog(frame, [t0, t0 + dur]);
          const isHi = b.s.label === d.highlight;
          const isDelta = b.s.type === "delta";
          const x = box.x + slot * i + (slot - bw) / 2;
          // 减项从上一级往下长，总额从底往上长
          const cur = b.from + (b.to - b.from) * g;
          const yTop = Y(Math.max(b.from, cur));
          const yBot = Y(Math.min(b.from, cur));
          const h = Math.max(0, yBot - yTop);
          const fill = isHi ? "url(#waterfall-hi)" : isDelta ? ((b.s.value ?? 0) < 0 ? "url(#waterfall-down)" : "url(#waterfall-total)") : "url(#waterfall-total)";
          const per = 2 * h + 2 * bw;
          const lab = prog(frame, [t0 + TIMING.labels[0], t0 + TIMING.labels[1]]);
          const valText = isDelta ? `${(b.s.value ?? 0) > 0 ? "+" : "−"}${fmtV(Math.abs(b.s.value ?? 0))}` : fmtV(b.to);
          // 连接虚线：从这根柱的终点高度横到下一根
          const next = i < n - 1 ? box.x + slot * (i + 1) + (slot - bw) / 2 : null;
          const c = prog(frame, [t0 + dur * 0.8, t0 + dur * 0.8 + 12]);
          return (
            <g key={b.s.label}>
              <rect x={x} y={yTop} width={bw} height={h} rx={4} fill={fill} />
              <rect x={x} y={yTop} width={bw} height={h} rx={4} fill="none" stroke={isHi ? DV.red : DV.ink} strokeWidth={3} strokeDasharray={per} strokeDashoffset={per * (1 - g)} opacity={0.7} />
              {next !== null ? (
                <line x1={x + bw} y1={Y(b.to)} x2={x + bw + (next - x - bw) * c} y2={Y(b.to)} stroke={DV.ink} strokeWidth={3} strokeDasharray="10 8" />
              ) : null}
              <text x={x + bw / 2} y={yTop - 22} textAnchor="middle" opacity={lab} style={svgText(isHi ? 50 : 38, isHi ? DV.red : DV.ink, "num")}>
                {valText}
              </text>
              <text x={x + bw / 2} y={box.y + box.h + 50} textAnchor="middle" style={{ ...svgText(30, isHi ? DV.ink : DV.ink2), fontFamily: isHi ? DF.head : DF.body }}>
                {b.s.label}
              </text>
            </g>
          );
        })}
      </svg>
    </ChartFrame>
  );
};

export default Waterfall;
