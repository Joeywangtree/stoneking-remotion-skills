/**
 * dataviz-bubble · 气泡图（多维数据）
 *
 * 什么时候用：一次讲清三个维度，比如各险种「卖了多少钱（横轴）」「赔出去多少（纵轴）」「多少人买（气泡大小）」。
 *   4–8 个气泡最清楚；超过 8 个改用散布图 dataviz-scatter-plot。
 * 怎么改：
 *   - 数据：改 DATA.data（label 名称，x 横轴值，y 纵轴值，size 气泡大小），highlight 填要强调的那一项。
 *   - 轴名：xLabel / yLabel / sizeLabel；sizeRef 是右下角「气泡大小对照」的参考值。
 *   - 速度：改 TIMING，bubbles: [25, 85] 表示气泡依次描边、填色的时间段。
 *   - 出处：source 必填；换成真数据后把 sample 改成 false。
 *
 * AI 提示词模板：
 * ---
 * 我在做一期保险科普视频，口播这句是：「[口播原句]」。
 * 请给我 4–8 个 [对象，如：险种] 的三维数据：x = [横轴指标，单位]，y = [纵轴指标，单位]，size = [气泡大小指标，单位]。
 * 指出最该强调的一项作为 highlight，并用一句话说明它为什么特别。
 * 给出数据来源（机构 + 年份 + 报告名），查不到就写「需核实」，不要编造。
 * 按这个格式输出：{ title, subtitle, xLabel, yLabel, sizeLabel, sizeRef, highlight, source, data: [{ label, x, y, size }] }
 * ---
 */
import React from "react";
import { useCurrentFrame } from "remotion";
import { axisFmt, ChartFrame, DataVizThemeOverride, dur, niceTicks, prog, stagger, useDataViz } from "./_kit";

export const DURATION = dur(150);

export const TIMING = {
  title: [0, 15],
  grid: [8, 30],
  bubbles: [25, 85], // 气泡依次描边 + 填色
  labels: [55, 100],
  focus: [95, 115], // 非重点气泡退后
} as const;

export const DATA = {
  title: "惠民保：卖得便宜，赔得最多",
  subtitle: "各险种保费规模、赔付率与投保人数",
  xLabel: "保费规模（亿元）",
  yLabel: "赔付率（%）",
  sizeLabel: "投保人数",
  sizeRef: { value: 1, text: "1 亿人" },
  highlight: "惠民保",
  source: "示例数据，出片前替换为国家金融监管总局、中国保险行业协会年度数据",
  data: [
    { label: "百万医疗", x: 1100, y: 48, size: 2.0 },
    { label: "惠民保", x: 180, y: 78, size: 1.6 },
    { label: "重疾险", x: 3800, y: 32, size: 1.2 },
    { label: "意外险", x: 520, y: 42, size: 3.5 },
    { label: "定期寿险", x: 900, y: 15, size: 0.3 },
  ],
};

type Props = Partial<typeof DATA> & { sample?: boolean; transparent?: boolean; theme?: DataVizThemeOverride };

export const Bubble: React.FC<Props> = (p) => {
  const { DV, NEU, svgText } = useDataViz(p.theme);
  const d = { ...DATA, ...p };
  const frame = useCurrentFrame();
  const box = { x: 240, y: 310, w: 1360, h: 520 };
  const xt = niceTicks(Math.max(...d.data.map((r) => r.x)) * 1.05, 4);
  const yt = niceTicks(Math.max(...d.data.map((r) => r.y)) * 1.15, 4);
  const maxSize = Math.max(...d.data.map((r) => r.size));
  const R_MAX = 110;
  const rad = (s: number) => Math.sqrt(s / maxSize) * R_MAX; // 面积和数值成正比
  const X = (v: number) => box.x + (v / xt.hi) * box.w;
  const Y = (v: number) => box.y + box.h - (v / yt.hi) * box.h;
  const focus = prog(frame, TIMING.focus);
  const gridIn = prog(frame, TIMING.grid);
  // 大的先画在下面，小的压在上面
  const order = d.data.map((r, i) => ({ ...r, i })).sort((a, b) => b.size - a.size);
  // 标签位置：右 → 左 → 下，选第一个不压其他气泡、不出画面的位置
  const circles = d.data.map((r) => ({ cx: X(r.x), cy: Y(r.y), r: rad(r.size) }));
  const LW = 230; // 标签估算宽度
  const hits = (x0: number, y0: number, x1: number, y1: number, self: number) =>
    x0 < box.x - 40 ||
    x1 > 1840 ||
    y1 > box.y + box.h ||
    circles.some((c, k) => k !== self && c.cx + c.r > x0 && c.cx - c.r < x1 && c.cy + c.r > y0 && c.cy - c.r < y1);
  const place = (i: number): { x: number; y: number; anchor: "start" | "end" | "middle"; inside?: boolean } => {
    const c = circles[i];
    const opts = [
      { x: c.cx + c.r + 16, y: c.cy - 4, anchor: "start" as const, box: [c.cx + c.r + 16, c.cy - 40, c.cx + c.r + 16 + LW, c.cy + 40] },
      { x: c.cx - c.r - 16, y: c.cy - 4, anchor: "end" as const, box: [c.cx - c.r - 16 - LW, c.cy - 40, c.cx - c.r - 16, c.cy + 40] },
      { x: c.cx, y: c.cy + c.r + 40, anchor: "middle" as const, box: [c.cx - LW / 2, c.cy + c.r + 4, c.cx + LW / 2, c.cy + c.r + 84] },
    ];
    const ok = opts.find((o) => !hits(o.box[0], o.box[1], o.box[2], o.box[3], i));
    if (ok) return ok;
    // 都放不下：大气泡把标签写在气泡里
    if (c.r >= 70) return { x: c.cx, y: c.cy - 4, anchor: "middle", inside: true };
    return opts[0];
  };

  return (
    <ChartFrame title={d.title} subtitle={d.subtitle} source={d.source} sample={p.sample} transparent={p.transparent} theme={p.theme} titleIn={TIMING.title}>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        <defs>
          <radialGradient id="bubble-hi" cx="0.35" cy="0.3" r="0.8">
            <stop offset="0" stopColor={DV.accentLight} />
            <stop offset="1" stopColor={DV.accentDeep} />
          </radialGradient>
          <radialGradient id="bubble-lo" cx="0.35" cy="0.3" r="0.8">
            <stop offset="0" stopColor={NEU[6]} />
            <stop offset="1" stopColor={NEU[2]} />
          </radialGradient>
        </defs>
        {yt.ticks.map((t, i) => (
          <g key={`y${t}`} opacity={stagger(frame, TIMING.grid, i, 2)}>
            <line x1={box.x} x2={box.x + box.w} y1={Y(t)} y2={Y(t)} stroke={t === 0 ? DV.axis : DV.grid} strokeWidth={t === 0 ? 3 : 2} />
            <text x={box.x - 20} y={Y(t) + 9} textAnchor="end" style={svgText(26)}>
              {axisFmt(t, yt.hi)}
            </text>
          </g>
        ))}
        {xt.ticks.map((t, i) => (
          <text key={`x${t}`} x={X(t)} y={box.y + box.h + 44} textAnchor="middle" opacity={stagger(frame, TIMING.grid, i, 2)} style={svgText(26)}>
            {axisFmt(t, xt.hi)}
          </text>
        ))}
        <text x={box.x + box.w} y={box.y + box.h + 92} textAnchor="end" opacity={gridIn} style={svgText(26, DV.ink2)}>
          {d.xLabel} →
        </text>
        <text x={box.x - 20} y={box.y - 36} textAnchor="start" opacity={gridIn} style={svgText(26, DV.ink2)}>
          ↑ {d.yLabel}
        </text>

        {order.map((r, k) => {
          const g = stagger(frame, TIMING.bubbles, k, 7);
          const isHi = r.label === d.highlight;
          const cx = X(r.x);
          const cy = Y(r.y);
          const rr = rad(r.size);
          const circ = 2 * Math.PI * rr;
          const lab = stagger(frame, TIMING.labels, k, 5);
          const dim = isHi ? 1 : 1 - focus * 0.4;
          const pl = place(r.i);
          return (
            <g key={r.label} opacity={dim}>
              <circle cx={cx} cy={cy} r={rr} fill={isHi ? "url(#bubble-hi)" : "url(#bubble-lo)"} fillOpacity={0.85 * g} />
              <circle
                cx={cx}
                cy={cy}
                r={rr}
                fill="none"
                stroke={DV.surface}
                strokeWidth={4}
                strokeDasharray={circ}
                strokeDashoffset={circ * (1 - g)}
                transform={`rotate(-90 ${cx} ${cy})`}
              />
              <g opacity={lab}>
                <text x={pl.x} y={pl.y} textAnchor={pl.anchor} style={svgText(isHi ? 36 : 30, pl.inside ? DV.surface : DV.ink, "num")}>
                  {r.label}
                </text>
                <text x={pl.x} y={pl.y + 36} textAnchor={pl.anchor} style={svgText(26, pl.inside ? DV.surface : isHi ? DV.red : DV.ink2)}>
                  赔付率 {r.y}%
                </text>
              </g>
            </g>
          );
        })}

        {/* 气泡大小对照 */}
        <g opacity={prog(frame, TIMING.labels)}>
          <circle cx={box.x + box.w - rad(d.sizeRef.value)} cy={box.y + rad(d.sizeRef.value) + 10} r={rad(d.sizeRef.value)} fill="none" stroke={DV.ink2} strokeWidth={3} strokeDasharray="8 6" />
          <text x={box.x + box.w - rad(d.sizeRef.value) * 2 - 20} y={box.y + rad(d.sizeRef.value) + 20} textAnchor="end" style={svgText(26, DV.ink2)}>
            {d.sizeLabel} {d.sizeRef.text}
          </text>
        </g>
      </svg>
    </ChartFrame>
  );
};

export default Bubble;
