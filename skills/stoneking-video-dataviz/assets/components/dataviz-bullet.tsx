/**
 * dataviz-bullet · 子弹图（达成率 / 实际 vs 目标）
 *
 * 什么时候用：几项指标各有一个「目标线」，要看实际做到了多少、差多少。
 *   比如不同人群、不同医院等级的住院实际报销比例 vs 政策写的比例。3–6 行最合适。
 * 怎么改：
 *   - 数据：改 DATA.data（label 行名，actual 实际值，target 目标值），highlight 填差距最该强调的那一行。
 *   - 背景区间：bands 是三档分界（例如 [50, 70, 100] = 50 以下差、50–70 一般、70 以上好），颜色由深到浅。
 *   - 速度：改 TIMING，bars: [25, 80] 是实际值条形长出来的时间。
 *   - 出处：source 必填；换成真数据后把 sample 改成 false。
 *
 * AI 提示词模板：
 * ---
 * 我在做一期保险科普视频，口播这句是：「[口播原句]」。
 * 请给我 3–6 行「实际 vs 目标」数据，主题是 [如：不同人群住院实际报销比例 vs 政策范围内报销比例]，单位 %。
 * 每行给 label（≤10 个字）、actual、target；指出差距最大的一行作为 highlight。
 * 再给三档背景区间的分界值 bands（如 [50, 70, 100]）。
 * 给出数据来源（机构 + 年份 + 报告名），查不到就写「需核实」，不要编造。
 * 按这个格式输出：{ title, subtitle, unit, max, bands, highlight, source, data: [{ label, actual, target }] }
 * ---
 */
import React from "react";
import { useCurrentFrame } from "remotion";
import { ChartFrame, DataVizThemeOverride, dur, Legend, prog, stagger, useDataViz } from "./_kit";

export const DURATION = dur(150);

export const TIMING = {
  title: [0, 15],
  bands: [8, 35], // 背景区间铺开
  bars: [25, 80], // 实际值长出来
  targets: [60, 90], // 目标线落下
  labels: [75, 105],
  focus: [100, 120],
} as const;

export const DATA = {
  title: "政策写的比例，实际报不到",
  subtitle: "住院费用实际报销比例 vs 政策范围内报销比例",
  unit: "%",
  max: 100,
  bands: [50, 70, 100],
  highlight: "居民 · 三级医院",
  source: "示例数据，出片前替换为各地医保局公布的住院费用报销统计",
  data: [
    { label: "职工 · 一级医院", actual: 82, target: 90 },
    { label: "职工 · 三级医院", actual: 68, target: 80 },
    { label: "居民 · 一级医院", actual: 72, target: 80 },
    { label: "居民 · 三级医院", actual: 52, target: 70 },
  ],
};

type Props = Partial<typeof DATA> & { sample?: boolean; transparent?: boolean; theme?: DataVizThemeOverride };

export const Bullet: React.FC<Props> = (p) => {
  const { BAND, DV, NEU, svgText } = useDataViz(p.theme);
  // 背景区间：深 → 浅（差 → 好），都用中性灰，不和强调色抢
  const BAND_FILLS = [BAND[0], BAND[1], BAND[2]];
  const d = { ...DATA, ...p };
  const frame = useCurrentFrame();
  const box = { x: 520, y: 300, w: 1140, h: 520 };
  const n = d.data.length;
  const rowH = box.h / n;
  const bandH = Math.min(96, rowH * 0.62);
  const barH = bandH * 0.36;
  const X = (v: number) => box.x + (v / d.max) * box.w;
  const focus = prog(frame, TIMING.focus);
  const bandsIn = prog(frame, TIMING.bands);

  return (
    <ChartFrame title={d.title} subtitle={d.subtitle} source={d.source} sample={p.sample} transparent={p.transparent} theme={p.theme} titleIn={TIMING.title}>
      <Legend
        theme={p.theme}
        x={box.x}
        y={232}
        opacity={bandsIn}
        items={[
          { label: "实际报销比例", color: DV.ink },
          { label: "政策目标", color: DV.ink2 },
        ]}
      />
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        <defs>
          <linearGradient id="bullet-hi" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor={DV.accentDeep} />
            <stop offset="1" stopColor={DV.red} />
          </linearGradient>
          <linearGradient id="bullet-lo" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor={NEU[0]} />
            <stop offset="1" stopColor={NEU[4]} />
          </linearGradient>
        </defs>

        {/* 底部刻度 */}
        {[0, 20, 40, 60, 80, 100].filter((t) => t <= d.max).map((t) => (
          <text key={t} x={X(t)} y={box.y + box.h + 40} textAnchor="middle" opacity={bandsIn} style={svgText(26)}>
            {t}
            {d.unit}
          </text>
        ))}

        {d.data.map((r, i) => {
          const cy = box.y + rowH * i + rowH / 2;
          const isHi = r.label === d.highlight;
          const g = stagger(frame, TIMING.bars, i, 6);
          const tg = stagger(frame, TIMING.targets, i, 6);
          const lab = stagger(frame, TIMING.labels, i, 5);
          const dim = isHi ? 1 : 1 - focus * 0.4;
          const bw = X(r.actual) - box.x;
          const per = 2 * bw * g + barH;
          let prev = 0;
          return (
            <g key={r.label} opacity={dim}>
              <text x={box.x - 30} y={cy + 11} textAnchor="end" style={svgText(32, DV.ink)}>
                {r.label}
              </text>
              {/* 背景三档区间：从左往右铺开 */}
              {d.bands.map((b, k) => {
                const x0 = X(prev);
                const w = (X(b) - x0) * bandsIn;
                prev = b;
                return <rect key={k} x={x0} y={cy - bandH / 2} width={Math.max(0, w)} height={bandH} fill={BAND_FILLS[k] ?? BAND_FILLS[2]} />;
              })}
              {/* 实际值：渐层填色 + 描边 */}
              <rect x={box.x} y={cy - barH / 2} width={bw * g} height={barH} rx={4} fill={isHi ? "url(#bullet-hi)" : "url(#bullet-lo)"} />
              <rect
                x={box.x}
                y={cy - barH / 2}
                width={bw * g}
                height={barH}
                rx={4}
                fill="none"
                stroke={isHi ? DV.red : DV.ink}
                strokeWidth={3}
                strokeDasharray={per}
                strokeDashoffset={per * (1 - g)}
              />
              {/* 目标线：竖线从上往下落 */}
              <line
                x1={X(r.target)}
                x2={X(r.target)}
                y1={cy - bandH / 2 - 8}
                y2={cy - bandH / 2 - 8 + (bandH + 16) * tg}
                stroke={DV.ink2}
                strokeWidth={6}
                strokeLinecap="round"
              />
              <g opacity={lab}>
                <text x={X(r.actual) - 14} y={cy - barH / 2 - 12} textAnchor="end" style={svgText(isHi ? 40 : 32, isHi ? DV.red : DV.ink, "num")}>
                  {r.actual}
                  {d.unit}
                </text>
                <text x={X(r.target) + 16} y={cy + 10} textAnchor="start" style={svgText(26, DV.ink2)}>
                  目标 {r.target}
                  {d.unit}
                  {isHi ? `  差 ${r.target - r.actual} 个点` : ""}
                </text>
              </g>
            </g>
          );
        })}
      </svg>
    </ChartFrame>
  );
};

export default Bullet;
