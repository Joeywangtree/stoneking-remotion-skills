/**
 * dataviz-sankey · 桑基图（钱 / 流量从哪来、到哪去）
 *
 * 什么时候用：讲一笔钱被拆分、再汇合的过程，比如住院费用先分「目录内 / 目录外」，再分别由医保、商业险、自己承担。
 * 怎么改：
 *   - 数据：改 DATA.nodes（id、label、col 第几列，从 0 开始）和 DATA.links（from、to、value）。
 *     同一个节点流入总和要等于流出总和（数值守恒），否则流带会对不上。
 *     highlight 填要强调的节点 id，流进它的流带是红色，其余是灰色。
 *   - 速度：改 TIMING，例如 flow: [30, 70] 是一层流带描出的时长，下一层晚 TIMING.layerGap 帧。
 *   - 出处：source 必填；换成真数据后把 sample 改成 false。
 *
 * AI 提示词模板：
 * ---
 * 我在做一期保险科普视频，口播这句是：「[口播原句]」。
 * 请按 [场景，如：一位居民医保参保人住院花了 30 万，同时有百万医疗险] 算一笔费用流向。
 * 要求：分 2–3 层（如 总费用 → 目录内/目录外 → 医保/商业险/自付）；每一层金额加起来等于上一层；
 * 写出每一步用到的规则（起付线、报销比例、免赔额等）和规则出处（地区 + 年份 + 文件），查不到就写「需核实」，不要编造。
 * 按这个格式输出：{ title, subtitle, unit, highlight, source, nodes: [{ id, label, col }], links: [{ from, to, value }] }
 * ---
 */
import React from "react";
import { useCurrentFrame } from "remotion";
import { ChartFrame, DataVizThemeOverride, dur, prog, stagger, useDataViz } from "./_kit";

export const DURATION = dur(210);

export const TIMING = {
  title: [0, 15],
  nodes: [10, 30], // 节点出现（每列晚 layerGap 帧）
  flow: [30, 75], // 一层流带描出
  layerGap: 45, // 下一层晚多少帧
  labels: [40, 65],
  focus: [150, 175], // 非重点流带变淡
} as const;

export const DATA = {
  title: "30 万住院费，最后谁来掏？",
  subtitle: "职工医保（起付线 1,000 元，目录内报销 70%）+ 百万医疗险（免赔额 1 万元），单位：万元",
  unit: "万",
  highlight: "self",
  source: "示例数据，出片前按当地医保政策和产品条款重新计算",
  nodes: [
    { id: "total", label: "住院总费用", col: 0 },
    { id: "in", label: "医保目录内", col: 1 },
    { id: "out", label: "医保目录外", col: 1 },
    { id: "yb", label: "医保统筹", col: 2 },
    { id: "bw", label: "百万医疗", col: 2 },
    { id: "self", label: "个人自付", col: 2 },
  ],
  links: [
    { from: "total", to: "in", value: 21 },
    { from: "total", to: "out", value: 9 },
    { from: "in", to: "yb", value: 14.63 },
    { from: "in", to: "bw", value: 5.37 },
    { from: "in", to: "self", value: 1 },
    { from: "out", to: "bw", value: 9 },
  ],
};

type Props = Partial<typeof DATA> & { sample?: boolean; transparent?: boolean; theme?: DataVizThemeOverride };

export const Sankey: React.FC<Props> = (p) => {
  const { DF, DV, svgText } = useDataViz(p.theme);
  const d = { ...DATA, ...p };
  const frame = useCurrentFrame();
  const top = 300;
  const areaH = 600;
  const nodeW = 30;
  const gapY = 70;
  const cols = Math.max(...d.nodes.map((n) => n.col)) + 1;
  const colX = (c: number) => 300 + (c * (1320 - nodeW)) / Math.max(1, cols - 1);

  // 节点值 = max(流入, 流出)
  const val = (id: string) =>
    Math.max(
      d.links.filter((l) => l.to === id).reduce((s, l) => s + l.value, 0),
      d.links.filter((l) => l.from === id).reduce((s, l) => s + l.value, 0),
    );
  const colNodes = Array.from({ length: cols }, (_, c) => d.nodes.filter((n) => n.col === c));
  const scale = Math.min(...colNodes.map((ns) => (areaH - gapY * (ns.length - 1)) / ns.reduce((s, n) => s + val(n.id), 0)));
  const pos: Record<string, { x: number; y: number; h: number; inOff: number; outOff: number }> = {};
  colNodes.forEach((ns, c) => {
    const used = ns.reduce((s, n) => s + val(n.id) * scale, 0) + gapY * (ns.length - 1);
    let y = top + (areaH - used) / 2;
    ns.forEach((n) => {
      const h = val(n.id) * scale;
      pos[n.id] = { x: colX(c), y, h, inOff: 0, outOff: 0 };
      y += h + gapY;
    });
  });
  const ribbons = d.links.map((l) => {
    const a = pos[l.from];
    const b = pos[l.to];
    const w = l.value * scale;
    const y0 = a.y + a.outOff + w / 2;
    const y1 = b.y + b.inOff + w / 2;
    a.outOff += w;
    b.inOff += w;
    const x0 = a.x + nodeW;
    const x1 = b.x;
    const mx = (x0 + x1) / 2;
    const col = d.nodes.find((n) => n.id === l.from)!.col;
    const len = Math.hypot(x1 - x0, y1 - y0) * 1.4; // 估算长度，宁大勿小
    return { l, w, x0, x1, y0, y1, path: `M${x0},${y0} C${mx},${y0} ${mx},${y1} ${x1},${y1}`, col, len };
  });
  const focus = prog(frame, TIMING.focus);
  const fmtV = (v: number) => `${+v.toFixed(2)}${d.unit}`;

  return (
    <ChartFrame title={d.title} subtitle={d.subtitle} source={d.source} sample={p.sample} transparent={p.transparent} theme={p.theme} titleIn={TIMING.title}>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        <defs>
          <linearGradient id="sankey-hi" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor={DV.red} stopOpacity={0.35} />
            <stop offset="1" stopColor={DV.red} stopOpacity={0.85} />
          </linearGradient>
          <linearGradient id="sankey-lo" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor={DV.muted} stopOpacity={0.3} />
            <stop offset="1" stopColor={DV.muted} stopOpacity={0.6} />
          </linearGradient>
        </defs>
        {ribbons.map((r, i) => {
          const start = TIMING.flow[0] + r.col * TIMING.layerGap;
          const g = prog(frame, [start, start + (TIMING.flow[1] - TIMING.flow[0])]);
          const isHi = r.l.to === d.highlight;
          return (
            <path
              key={i}
              d={r.path}
              fill="none"
              stroke={isHi ? "url(#sankey-hi)" : "url(#sankey-lo)"}
              strokeWidth={Math.max(2, r.w - 2)} // 留 2px 底色缝
              strokeDasharray={r.len}
              strokeDashoffset={r.len * (1 - g)}
              opacity={isHi ? 1 : 1 - focus * 0.4}
            />
          );
        })}
        {d.nodes.map((n) => {
          const q = pos[n.id];
          const t0 = TIMING.nodes[0] + n.col * TIMING.layerGap;
          const o = prog(frame, [t0, t0 + (TIMING.nodes[1] - TIMING.nodes[0])]);
          const l0 = TIMING.labels[0] + n.col * TIMING.layerGap;
          const lab = prog(frame, [l0, l0 + (TIMING.labels[1] - TIMING.labels[0])]);
          const isHi = n.id === d.highlight;
          const last = n.col === cols - 1;
          const first = n.col === 0;
          const tx = first ? q.x - 20 : last ? q.x + nodeW + 20 : q.x + nodeW / 2;
          const anchor = first ? "end" : last ? "start" : "middle";
          const cy = q.y + q.h / 2;
          // 中间列：标签放在节点上方的缝里
          const isTopOfCol = colNodes[n.col][0].id === n.id;
          const ly = first || last ? cy - 6 : isTopOfCol ? q.y - 46 : q.y + q.h + 40;
          return (
            <g key={n.id}>
              <rect x={q.x} y={q.y + (q.h * (1 - o)) / 2} width={nodeW} height={q.h * o} rx={4} fill={isHi ? DV.red : DV.ink} />
              <text x={tx} y={ly} textAnchor={anchor} opacity={lab} style={{ ...svgText(30, DV.ink), fontFamily: DF.head }}>
                {n.label}
              </text>
              <text x={tx} y={ly + (first || last ? 40 : 34)} textAnchor={anchor} opacity={lab} style={svgText(first || last ? 34 : 28, isHi ? DV.red : DV.ink2, "num")}>
                {fmtV(val(n.id))}
              </text>
            </g>
          );
        })}
      </svg>
    </ChartFrame>
  );
};

export default Sankey;
