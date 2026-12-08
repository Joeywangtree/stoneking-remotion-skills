/**
 * dataviz-counter-card · 统计数字卡片（大数字展示）
 *
 * 什么时候用：口播只要观众记住一个（最多三个）数字，比如「13.3 亿人参加了基本医保」。
 *   这类数字不需要图表，一张大数字卡比柱状图更直接。
 * 怎么改：
 *   - 数据：改 DATA.data（label 上方说明，value 数值，decimals 小数位，unit 单位小字，note 下方补充），1–3 张。
 *     highlight 填要用红色的那张的 label，其余用墨黑。
 *   - 速度：改 TIMING，count: [20, 75] 是数字从 0 翻牌到目标值的时间；每张卡晚 gap 帧。
 *   - 出处：source 必填；换成真数据后把 sample 改成 false。
 *
 * AI 提示词模板：
 * ---
 * 我在做一期保险科普视频，口播这句是：「[口播原句]」。
 * 请给我 1–3 个最能支撑这句话的关键数字。每个给：label（≤10 个字）、value（数字）、decimals（小数位）、
 * unit（单位，如「亿人」「%」「万亿元」）、note（≤16 个字的补充，如统计年份口径）。
 * 指出最该强调的一个作为 highlight。
 * 给出数据来源（机构 + 年份 + 报告名），查不到就写「需核实」，不要编造。
 * 按这个格式输出：{ title, subtitle, highlight, source, data: [{ label, value, decimals, unit, note }] }
 * ---
 */
import React from "react";
import { useCurrentFrame } from "remotion";
import { ChartFrame, DataVizThemeOverride, dur, prog, stagger, useDataViz } from "./_kit";

export const DURATION = dur(120);

export const TIMING = {
  title: [0, 15],
  cards: [10, 35], // 卡片描边 + 填色
  count: [20, 75], // 数字翻牌
  note: [60, 85],
} as const;

export const DATA = {
  title: "几乎人人都有医保",
  subtitle: "全国基本医疗保险，年度统计",
  highlight: "参保人数",
  source: "示例数据，出片前替换为国家医保局《全国医疗保障事业发展统计公报》",
  data: [
    { label: "参保人数", value: 13.3, decimals: 1, unit: "亿人", note: "覆盖全国约 95% 的人" },
    { label: "参保率", value: 95, decimals: 0, unit: "%", note: "连续多年稳定在 95% 以上" },
    { label: "基金年支出", value: 2.8, decimals: 1, unit: "万亿元", note: "统筹基金 + 个人账户" },
  ],
};

type Props = Partial<typeof DATA> & { sample?: boolean; transparent?: boolean; theme?: DataVizThemeOverride };

// 翻牌：按 12 格 / 秒取整，像翻页计数器一样一格一格跳
const STEP = 30 / 12;
const stepped = (f: number) => Math.floor(f / STEP) * STEP;

export const CounterCard: React.FC<Props> = (p) => {
  const { BAND, DF, DV } = useDataViz(p.theme);
  const d = { ...DATA, ...p };
  const frame = useCurrentFrame();
  const n = d.data.length;
  const gapX = 60;
  const cw = n === 1 ? 900 : n === 2 ? 700 : 520;
  const ch = 460;
  const total = n * cw + (n - 1) * gapX;
  const x0 = (1920 - total) / 2;
  const y0 = 360;

  return (
    <ChartFrame title={d.title} subtitle={d.subtitle} source={d.source} sample={p.sample} transparent={p.transparent} theme={p.theme} titleIn={TIMING.title}>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        <defs>
          <linearGradient id="counter-card-bg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={DV.paper} />
            <stop offset="1" stopColor={BAND[3]} />
          </linearGradient>
        </defs>
        {d.data.map((r, i) => {
          const g = stagger(frame, TIMING.cards, i, 6);
          const x = x0 + i * (cw + gapX);
          const per = 2 * (cw + ch);
          const isHi = r.label === d.highlight;
          return (
            <g key={r.label}>
              <rect x={x} y={y0} width={cw} height={ch} rx={6} fill="url(#counter-card-bg)" opacity={g} />
              <rect
                x={x}
                y={y0}
                width={cw}
                height={ch}
                rx={6}
                fill="none"
                stroke={isHi ? DV.red : DV.ink}
                strokeWidth={isHi ? 6 : 4}
                strokeDasharray={per}
                strokeDashoffset={per * (1 - g)}
              />
              <rect x={x} y={y0} width={cw * g} height={10} fill={isHi ? DV.red : DV.ink} />
            </g>
          );
        })}
      </svg>
      {d.data.map((r, i) => {
        const x = x0 + i * (cw + gapX);
        const isHi = r.label === d.highlight;
        const c = stagger(stepped(frame), TIMING.count, i, 6);
        const v = (r.value * c).toFixed(r.decimals);
        const big = n === 1 ? 260 : n === 2 ? 200 : 160;
        return (
          <div key={r.label} style={{ position: "absolute", left: x, top: y0, width: cw, height: ch, textAlign: "center" }}>
            <div style={{ marginTop: 60, fontSize: 36, color: DV.ink2, letterSpacing: 3, opacity: stagger(frame, TIMING.cards, i, 6) }}>{r.label}</div>
            <div
              style={{
                marginTop: 16,
                fontFamily: DF.num,
                fontSize: big,
                lineHeight: 1,
                color: isHi ? DV.red : DV.ink,
                letterSpacing: -3,
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {v}
              <span style={{ fontFamily: DF.body, fontSize: big * 0.24, marginLeft: 10, letterSpacing: 0, color: DV.ink2 }}>{r.unit}</span>
            </div>
            <div style={{ marginTop: 34, fontSize: 28, color: DV.ink2, opacity: stagger(frame, TIMING.note, i, 6) }}>{r.note}</div>
          </div>
        );
      })}
    </ChartFrame>
  );
};

export default CounterCard;
