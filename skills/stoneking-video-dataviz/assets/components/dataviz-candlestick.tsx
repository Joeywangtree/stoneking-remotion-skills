/**
 * dataviz-candlestick · K 线图（股价走势）
 *
 * 什么时候用：讲某家保险公司、某个指数一段时间的涨跌，需要开盘 / 最高 / 最低 / 收盘四个价。
 *   只讲涨跌趋势、不需要四个价时，改用 dataviz-line-draw 更好懂。
 * 配色：按 A 股习惯「涨红跌绿」，图例里写明，不单靠颜色。
 * 怎么改：
 *   - 数据：改 DATA.data（w 周期名，o 开盘，h 最高，l 最低，c 收盘），20–40 根最清楚。
 *   - 标注：note 写在最后一根 K 线旁边的一句话；ma 是均线周期（0 = 不画均线）。
 *   - 速度：改 TIMING，candles: [20, 100] 是 K 线从左到右逐根出现的时间。
 *   - 出处：source 必填；换成真数据后把 sample 改成 false。
 *
 * AI 提示词模板：
 * ---
 * 我在做一期保险科普视频，口播这句是：「[口播原句]」。
 * 请给我 [公司或指数名称] 从 [起始日期] 到 [结束日期] 的 [周 / 月] K 线数据，20–40 根。
 * 每根给 w（周期名，如 2024-W01）、o 开盘、h 最高、l 最低、c 收盘，单位 [元]。
 * 给出数据来源（交易所 / 行情软件 + 导出日期），查不到就写「需核实」，不要编造。
 * 按这个格式输出：{ title, subtitle, unit, note, ma, source, data: [{ w, o, h, l, c }] }
 * ---
 */
import React from "react";
import { useCurrentFrame } from "remotion";
import { axisFmt, ChartFrame, DataVizThemeOverride, dur, Legend, linePath, niceTicks, pathLength, prog, stagger, useDataViz } from "./_kit";

export const DURATION = dur(180);

export const TIMING = {
  title: [0, 15],
  grid: [8, 30],
  candles: [20, 100], // K 线逐根出现（每根晚 gap 帧，整体在这个范围里排开）
  ma: [60, 130], // 均线描出来
  note: [130, 155], // 末端标注
} as const;

export const DATA = {
  title: "某险企股价：半年先跌后涨",
  subtitle: "周 K 线，单位：元",
  unit: "元",
  note: "半年回到起点",
  ma: 5,
  source: "示例数据，出片前替换为交易所或行情软件导出的真实周 K 数据",
  data: [
    { w: "W1", o: 41.99, h: 42.13, l: 41.53, c: 41.82 },
    { w: "W2", o: 41.77, h: 41.86, l: 40.39, c: 41.44 },
    { w: "W3", o: 41.51, h: 41.85, l: 39.95, c: 40.89 },
    { w: "W4", o: 41.02, h: 41.62, l: 39.12, c: 39.4 },
    { w: "W5", o: 39.54, h: 40.21, l: 37.58, c: 38.16 },
    { w: "W6", o: 37.9, h: 39.03, l: 35.04, c: 36.2 },
    { w: "W7", o: 35.9, h: 37.05, l: 35.15, c: 35.38 },
    { w: "W8", o: 35.32, h: 36.13, l: 34.78, c: 35.12 },
    { w: "W9", o: 34.86, h: 36.5, l: 34.58, c: 35.97 },
    { w: "W10", o: 36.01, h: 36.19, l: 34.22, c: 35.15 },
    { w: "W11", o: 35.03, h: 35.23, l: 33.92, c: 35.13 },
    { w: "W12", o: 34.92, h: 37.18, l: 34.64, c: 36.62 },
    { w: "W13", o: 36.7, h: 37.87, l: 35.92, c: 36.96 },
    { w: "W14", o: 36.67, h: 37.21, l: 36.28, c: 36.39 },
    { w: "W15", o: 36.03, h: 37.14, l: 35.25, c: 36.32 },
    { w: "W16", o: 36.68, h: 37.23, l: 36.09, c: 36.7 },
    { w: "W17", o: 36.65, h: 38.76, l: 36.12, c: 38.22 },
    { w: "W18", o: 38.03, h: 38.92, l: 37.63, c: 37.79 },
    { w: "W19", o: 37.61, h: 39.99, l: 36.45, c: 38.96 },
    { w: "W20", o: 39.3, h: 41.83, l: 38.53, c: 40.93 },
    { w: "W21", o: 40.97, h: 41.36, l: 39.66, c: 40.09 },
    { w: "W22", o: 39.86, h: 40.91, l: 38.98, c: 40.09 },
    { w: "W23", o: 39.9, h: 41.83, l: 39.47, c: 41.82 },
    { w: "W24", o: 41.89, h: 42.37, l: 40.7, c: 42.26 },
  ],
};

type Props = Partial<typeof DATA> & { sample?: boolean; transparent?: boolean; theme?: DataVizThemeOverride };

export const Candlestick: React.FC<Props> = (p) => {
  const { DV, svgText } = useDataViz(p.theme);
  const UP = DV.red; // 涨
  const DOWN = DV.good; // 跌
  const d = { ...DATA, ...p };
  const frame = useCurrentFrame();
  const box = { x: 220, y: 300, w: 1400, h: 560 };
  const lo = Math.min(...d.data.map((r) => r.l));
  const hiV = Math.max(...d.data.map((r) => r.h));
  const pad = (hiV - lo) * 0.08;
  const yt = niceTicks(hiV + pad, 4, lo - pad);
  const Y = (v: number) => box.y + box.h - ((v - yt.lo) / (yt.hi - yt.lo)) * box.h;
  const n = d.data.length;
  const slot = box.w / n;
  const bw = Math.max(10, slot * 0.6);
  const cx = (i: number) => box.x + slot * i + slot / 2;
  const gap = (TIMING.candles[1] - TIMING.candles[0]) / n;
  const each: [number, number] = [TIMING.candles[0], TIMING.candles[0] + 14];

  // 均线
  const maPts: [number, number][] = [];
  if (d.ma > 0) {
    d.data.forEach((_, i) => {
      if (i < d.ma - 1) return;
      const avg = d.data.slice(i - d.ma + 1, i + 1).reduce((s, r) => s + r.c, 0) / d.ma;
      maPts.push([cx(i), Y(avg)]);
    });
  }
  const maLen = pathLength(maPts);
  const maP = prog(frame, TIMING.ma);
  const note = prog(frame, TIMING.note);
  const last = d.data[n - 1];

  return (
    <ChartFrame title={d.title} subtitle={d.subtitle} source={d.source} sample={p.sample} transparent={p.transparent} theme={p.theme} titleIn={TIMING.title}>
      <Legend
        theme={p.theme}
        x={220}
        y={232}
        opacity={prog(frame, TIMING.grid)}
        items={[
          { label: "上涨（收盘 > 开盘）", color: UP },
          { label: "下跌（收盘 < 开盘）", color: DOWN },
          ...(d.ma > 0 ? [{ label: `${d.ma} 周均线`, color: DV.ink }] : []),
        ]}
      />
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        <defs>
          <linearGradient id="candlestick-up" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={DV.accentLight} />
            <stop offset="1" stopColor={DV.accentDeep} />
          </linearGradient>
          <linearGradient id="candlestick-down" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={DV.goodLight} />
            <stop offset="1" stopColor={DV.goodDeep} />
          </linearGradient>
        </defs>
        {yt.ticks.map((t, i) => (
          <g key={t} opacity={stagger(frame, TIMING.grid, i, 2)}>
            <line x1={box.x} x2={box.x + box.w} y1={Y(t)} y2={Y(t)} stroke={DV.grid} strokeWidth={2} />
            <text x={box.x - 20} y={Y(t) + 9} textAnchor="end" style={svgText(26)}>
              {axisFmt(t, yt.hi, 1)}
            </text>
          </g>
        ))}
        <line x1={box.x} x2={box.x + box.w} y1={box.y + box.h} y2={box.y + box.h} stroke={DV.axis} strokeWidth={3} />
        {d.data.map((r, i) =>
          i % 4 === 0 || i === n - 1 ? (
            <text key={r.w} x={cx(i)} y={box.y + box.h + 44} textAnchor="middle" style={svgText(26)}>
              {r.w}
            </text>
          ) : null,
        )}

        {d.data.map((r, i) => {
          const g = stagger(frame, each, i, gap);
          const up = r.c >= r.o;
          const col = up ? UP : DOWN;
          const yTop = Y(Math.max(r.o, r.c));
          const yBot = Y(Math.min(r.o, r.c));
          const bodyH = Math.max(3, yBot - yTop);
          const wickLen = Y(r.l) - Y(r.h);
          // 实体从开盘价往收盘价方向长出来
          const growH = bodyH * g;
          const growY = up ? yBot - growH : yTop;
          return (
            <g key={r.w} opacity={g > 0 ? 1 : 0}>
              <line
                x1={cx(i)}
                x2={cx(i)}
                y1={Y(r.h)}
                y2={Y(r.l)}
                stroke={col}
                strokeWidth={3}
                strokeDasharray={wickLen}
                strokeDashoffset={wickLen * (1 - g)}
              />
              <rect x={cx(i) - bw / 2} y={growY} width={bw} height={growH} rx={2} fill={up ? "url(#candlestick-up)" : "url(#candlestick-down)"} />
            </g>
          );
        })}

        {maPts.length > 1 ? (
          <path d={linePath(maPts)} fill="none" stroke={DV.ink} strokeWidth={5} strokeLinejoin="round" strokeLinecap="round" strokeDasharray={maLen} strokeDashoffset={maLen * (1 - maP)} />
        ) : null}

        <g opacity={note}>
          <line x1={cx(n - 1)} x2={cx(n - 1) + 60} y1={Y(last.c)} y2={Y(last.c)} stroke={DV.ink} strokeWidth={3} />
          <text x={cx(n - 1) + 72} y={Y(last.c) + 12} style={svgText(40, DV.ink, "num")}>
            {last.c.toFixed(2)}
          </text>
          <text x={cx(n - 1) + 72} y={Y(last.c) + 52} style={svgText(26, DV.ink2)}>
            {d.note}
          </text>
        </g>
      </svg>
    </ChartFrame>
  );
};

export default Candlestick;
