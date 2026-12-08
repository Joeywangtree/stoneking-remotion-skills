/**
 * dataviz-treemap · 矩形树图（大块里套小块的构成）
 *
 * 什么时候用：构成项多、还分两层的时候，比如人身险保费分寿险 / 健康险 / 意外险，健康险里再分医疗、疾病、护理。
 *   只有一层、项数 ≤5 时改用 dataviz-pie-donut，更直观。
 * 怎么改：
 *   - 数据：DATA.data 是第一层（name），children 是第二层（name + value）。没有第二层就只放一个 child。
 *     highlight 填要强调的第一层（红色系），其余是灰色系。
 *   - 速度：改 TIMING，例如 grow: [20, 50] 是一块展开的时长，下一块晚 TIMING.gap 帧。
 *   - 出处：source 必填；换成真数据后把 sample 改成 false。块太小放不下字时会自动隐藏标签。
 *
 * AI 提示词模板：
 * ---
 * 我在做一期保险科普视频，口播这句是：「[口播原句]」。
 * 请整理 [年份] 年 [范围，如：全国人身险原保费收入] 的构成，分两层：第一层 [大类]，第二层 [细分]。
 * 要求：每项给 name（≤6 个字）和 value（单位 [单位]），子项之和等于父项；
 * 指出最该强调的第一层作为 highlight；给出数据来源（机构 + 年份 + 报告名），查不到就写「需核实」，不要编造。
 * 按这个格式输出：{ title, subtitle, unit, highlight, source, data: [{ name, children: [{ name, value }] }] }
 * ---
 */
import React from "react";
import { useCurrentFrame } from "remotion";
import { ChartFrame, DataVizThemeOverride, dur, fmt, Legend, prog, useDataViz } from "./_kit";

export const DURATION = dur(180);

export const TIMING = {
  title: [0, 15],
  grow: [20, 50], // 一块展开的时长
  gap: 6, // 下一块晚多少帧
  outline: [80, 120], // 第一层描边
  labels: [60, 90],
} as const;

export const DATA = {
  title: "人身险的钱，主要花在哪？",
  subtitle: "人身险原保费收入构成，单位：亿元",
  unit: "亿",
  highlight: "健康险",
  source: "示例数据，出片前替换为国家金融监管总局年度保险业经营数据",
  data: [
    {
      name: "寿险",
      children: [
        { name: "普通寿险", value: 23000 },
        { name: "分红寿险", value: 9000 },
        { name: "其他寿险", value: 2000 },
      ],
    },
    {
      name: "健康险",
      children: [
        { name: "医疗险", value: 5800 },
        { name: "疾病险", value: 3600 },
        { name: "护理险", value: 300 },
        { name: "其他", value: 74 },
      ],
    },
    { name: "意外险", children: [{ name: "意外险", value: 520 }] },
  ],
};

type Props = Partial<typeof DATA> & { sample?: boolean; transparent?: boolean; theme?: DataVizThemeOverride };

type Rect = { x: number; y: number; w: number; h: number };

// squarify：把一组数值切成尽量接近正方形的矩形（返回顺序和输入一致）
const squarify = (vals: number[], box: Rect): Rect[] => {
  const total = vals.reduce((s, v) => s + v, 0) || 1;
  const idx = vals.map((v, i) => ({ a: (v / total) * box.w * box.h, i })).sort((p, q) => q.a - p.a);
  const out: Rect[] = new Array(vals.length);
  const r = { ...box };
  const worst = (row: number[], side: number) => {
    const s = row.reduce((a, b) => a + b, 0);
    return Math.max((side * side * Math.max(...row)) / (s * s), (s * s) / (side * side * Math.min(...row)));
  };
  const layout = (row: { a: number; i: number }[]) => {
    const s = row.reduce((a, b) => a + b.a, 0);
    if (r.w >= r.h) {
      const cw = s / r.h;
      let y = r.y;
      row.forEach((it) => {
        const h = it.a / cw;
        out[it.i] = { x: r.x, y, w: cw, h };
        y += h;
      });
      r.x += cw;
      r.w -= cw;
    } else {
      const rh = s / r.w;
      let x = r.x;
      row.forEach((it) => {
        const w = it.a / rh;
        out[it.i] = { x, y: r.y, w, h: rh };
        x += w;
      });
      r.y += rh;
      r.h -= rh;
    }
  };
  let row: { a: number; i: number }[] = [];
  const rest = [...idx];
  while (rest.length) {
    const side = Math.min(r.w, r.h);
    const c = rest[0];
    if (!row.length || worst([...row, c].map((q) => q.a), side) <= worst(row.map((q) => q.a), side)) {
      row.push(c);
      rest.shift();
    } else {
      layout(row);
      row = [];
    }
  }
  if (row.length) layout(row);
  return out;
};

const inset = (r: Rect, d: number): Rect => ({ x: r.x + d, y: r.y + d, w: Math.max(0, r.w - 2 * d), h: Math.max(0, r.h - 2 * d) });

export const Treemap: React.FC<Props> = (p) => {
  const { DF, DV, NEU, SEQ, svgText } = useDataViz(p.theme);
  // 红色系 / 灰色系：深 → 浅，深色块上用白字
  const HI_SHADES = [DV.accent, SEQ[2], SEQ[1], SEQ[0]];
  const LO_SHADES = [NEU[3], NEU[5], NEU[7], NEU[8]];
  const d = { ...DATA, ...p };
  const frame = useCurrentFrame();
  const box: Rect = { x: 120, y: 270, w: 1680, h: 600 };
  const sums = d.data.map((g) => g.children.reduce((s, c) => s + c.value, 0));
  const total = sums.reduce((s, v) => s + v, 0);
  const groups = squarify(sums, box);

  let k = 0; // 块的出场序号
  return (
    <ChartFrame title={d.title} subtitle={d.subtitle} source={d.source} sample={p.sample} transparent={p.transparent} theme={p.theme} titleIn={TIMING.title}>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        <defs>
          <linearGradient id="treemap-sheen" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.18} />
            <stop offset="1" stopColor="#000000" stopOpacity={0.12} />
          </linearGradient>
        </defs>
        {d.data.map((g, gi) => {
          const gr = inset(groups[gi], 4);
          const isHi = g.name === d.highlight;
          const shades = isHi ? HI_SHADES : LO_SHADES;
          const kids = squarify(
            g.children.map((c) => c.value),
            gr,
          );
          const per = 2 * (gr.w + gr.h);
          const o = prog(frame, [TIMING.outline[0] + gi * 8, TIMING.outline[1] + gi * 8]);
          const single = g.children.length === 1;
          return (
            <g key={g.name}>
              {g.children.map((c, ci) => {
                const r = inset(kids[ci], 2); // 块之间 2px 底色缝
                const t0 = TIMING.grow[0] + k++ * TIMING.gap;
                const s = prog(frame, [t0, t0 + (TIMING.grow[1] - TIMING.grow[0])]);
                const fill = shades[Math.min(ci, shades.length - 1)];
                const dark = ci <= (isHi ? 0 : 1);
                const lab = prog(frame, [TIMING.labels[0] + (t0 - TIMING.grow[0]), TIMING.labels[1] + (t0 - TIMING.grow[0])]);
                const name = single ? g.name : c.name;
                const pct = `${((c.value / total) * 100).toFixed(1)}%`;
                const big = r.w > 300 && r.h > 160;
                const fs = big ? 40 : 28;
                const fitName = r.w >= name.length * fs + 32 && r.h >= fs * 2 + 34;
                return (
                  <g key={c.name}>
                    <rect x={r.x} y={r.y} width={r.w * s} height={r.h * s} rx={4} fill={fill} />
                    <rect x={r.x} y={r.y} width={r.w * s} height={r.h * s} rx={4} fill="url(#treemap-sheen)" />
                    {fitName ? (
                      <g opacity={lab}>
                        <text x={r.x + 18} y={r.y + 18 + fs} style={{ ...svgText(fs, dark ? DV.surface : DV.ink), fontFamily: DF.head }}>
                          {name}
                        </text>
                        <text x={r.x + 18} y={r.y + 30 + fs * 2} style={svgText(fs * 0.8, dark ? DV.surface : DV.ink2, "num")}>
                          {fmt(c.value, 0, false)} · {pct}
                        </text>
                      </g>
                    ) : null}
                  </g>
                );
              })}
              {/* 第一层描边：strokeDashoffset */}
              <rect x={gr.x} y={gr.y} width={gr.w} height={gr.h} rx={4} fill="none" stroke={isHi ? DV.red : DV.ink} strokeWidth={5} strokeDasharray={per} strokeDashoffset={per * (1 - o)} />

            </g>
          );
        })}
      </svg>
      {/* 第一层的名字和占比放在图下方（小块放不下字时也能看到） */}
      <Legend
        theme={p.theme}
        items={d.data.map((g, gi) => ({ label: `${g.name} ${((sums[gi] / total) * 100).toFixed(sums[gi] / total < 0.05 ? 1 : 0)}%`, color: g.name === d.highlight ? DV.red : LO_SHADES[0] }))}
        x={box.x}
        y={box.y + box.h + 30}
        opacity={prog(frame, TIMING.outline)}
      />
    </ChartFrame>
  );
};

export default Treemap;
