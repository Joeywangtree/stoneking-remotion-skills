/**
 * dataviz-funnel · 漏斗图（层层递减）
 *
 * 什么时候用：一个总量被一步步扣减，比如「一笔住院费经过医保、商业险后还剩多少自付」。3–6 层。
 * 怎么改：
 *   - 数据：改 DATA.data（label 层名，value 金额，note 小字说明）。从上到下必须递减；最后一层自动标红。
 *   - 占比：自动按第一层算（value / 第一层）。
 *   - 速度：改 TIMING，例如 draw: [20, 80] 表示第 20 帧开始描出各层、第 80 帧画完。
 *   - 出处：source 必填；换成真数据后把 sample 改成 false。
 *
 * AI 提示词模板：
 * ---
 * 我在做一期保险科普视频，口播这句是：「[口播原句]」。
 * 请按 [城市] [年份] 职工/居民医保政策，算一笔 [金额] 元住院费层层报销后的结果：
 * 总费用 → 医保目录内 → 扣起付线后 → 医保报销后剩余 → [商业险名] 赔付后自付。
 * 要求：每层给 label（≤8 个字）、value（元）、note（一句话算法，如「目录内 × 70%」）；数字前后要能对上；
 * 写明起付线、报销比例、免赔额用的是哪份政策/条款；查不到就写「需核实」，不要编造。
 * 按这个格式输出：{ title, subtitle, source, data: [{ label, value, note }] }
 * ---
 */
import React from "react";
import { useCurrentFrame } from "remotion";
import { ChartFrame, DataVizThemeOverride, dur, fmt, prog, stagger, useDataViz } from "./_kit";

export const DURATION = dur(180);

export const TIMING = {
  title: [0, 15],
  draw: [20, 80], // 各层描边 + 填色
  labels: [40, 100], // 金额、占比出现
  focus: [110, 130], // 最后一层（自付）放大强调
} as const;

export const DATA = {
  title: "30 万住院费，最后自己掏多少？",
  subtitle: "示例：职工医保 + 百万医疗险，单位：元",
  source: "示例数据，出片前替换为当地医保局报销政策 + 产品条款",
  data: [
    { label: "住院总费用", value: 300000, note: "含目录外自费药、耗材" },
    { label: "医保目录内", value: 210000, note: "目录外 9 万医保不管" },
    { label: "扣起付线后", value: 209000, note: "起付线 1,000 元" },
    { label: "医保报销后剩余", value: 153700, note: "医保报 209,000 × 70%" },
    { label: "百万医疗赔付后", value: 10000, note: "扣 1 万免赔额后全赔" },
  ],
};

type Props = Partial<typeof DATA> & { sample?: boolean; transparent?: boolean; theme?: DataVizThemeOverride };

export const Funnel: React.FC<Props> = (p) => {
  const { DF, DV, NEU, svgText } = useDataViz(p.theme);
  const d = { ...DATA, ...p };
  const frame = useCurrentFrame();
  const n = d.data.length;
  const top = d.data[0].value;
  const box = { cx: 860, y: 270, h: 640, wMax: 1000, wMin: 140 };
  const gap = 14;
  const rowH = (box.h - gap * (n - 1)) / n;
  const wOf = (v: number) => box.wMin + (box.wMax - box.wMin) * Math.sqrt(v / top); // 开方压缩，小层也看得见
  const focus = prog(frame, TIMING.focus);

  return (
    <ChartFrame title={d.title} subtitle={d.subtitle} source={d.source} sample={p.sample} transparent={p.transparent} theme={p.theme} titleIn={TIMING.title}>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        <defs>
          <linearGradient id="funnel-lo" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor={NEU[1]} />
            <stop offset="0.5" stopColor={NEU[5]} />
            <stop offset="1" stopColor={NEU[1]} />
          </linearGradient>
          <linearGradient id="funnel-hi" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor={DV.accentDeep} />
            <stop offset="0.5" stopColor={DV.red} />
            <stop offset="1" stopColor={DV.accentDeep} />
          </linearGradient>
        </defs>
        {d.data.map((r, i) => {
          const last = i === n - 1;
          const g = stagger(frame, TIMING.draw, i, 8);
          const lab = stagger(frame, TIMING.labels, i, 8);
          const y0 = box.y + i * (rowH + gap);
          const wT = wOf(r.value);
          const wB = last ? wT : wOf(d.data[i + 1].value);
          const pts = [
            [box.cx - wT / 2, y0],
            [box.cx + wT / 2, y0],
            [box.cx + wB / 2, y0 + rowH],
            [box.cx - wB / 2, y0 + rowH],
          ];
          const path = `M${pts.map((q) => q.join(",")).join(" L")} Z`;
          const per = wT + wB + 2 * Math.hypot((wT - wB) / 2, rowH);
          const s = last ? 1 + focus * 0.06 : 1;
          const pct = (r.value / top) * 100;
          return (
            <g key={r.label} style={{ transformOrigin: `${box.cx}px ${y0 + rowH / 2}px`, transform: `scale(${s})` }}>
              <path d={path} fill={last ? "url(#funnel-hi)" : "url(#funnel-lo)"} fillOpacity={g} />
              <path d={path} fill="none" stroke={last ? DV.red : DV.ink} strokeWidth={3} strokeDasharray={per} strokeDashoffset={per * (1 - g)} />
              {/* 层名：写在漏斗里 */}
              <text x={box.cx} y={y0 + rowH / 2 + 12} textAnchor="middle" opacity={lab} style={{ ...svgText(34, DV.surface), fontFamily: DF.head }}>
                {r.label}
              </text>
              {/* 右侧：金额 + 占比 + 说明 */}
              <g opacity={lab}>
                <line x1={box.cx + wT / 2 + 16} x2={1380} y1={y0 + rowH / 2} y2={y0 + rowH / 2} stroke={DV.grid} strokeWidth={2} strokeDasharray="6 8" />
                <text x={1400} y={y0 + rowH / 2 + 4} style={svgText(last ? 48 : 40, last ? DV.red : DV.ink, "num")}>
                  {fmt(r.value * lab, 0, false)}
                </text>
                <text x={1400} y={y0 + rowH / 2 + 40} style={svgText(26, DV.ink2)}>
                  {`占 ${+pct.toFixed(1)}% · ${r.note}`}
                </text>
              </g>
            </g>
          );
        })}
      </svg>
    </ChartFrame>
  );
};

export default Funnel;
