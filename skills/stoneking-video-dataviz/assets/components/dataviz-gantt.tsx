/**
 * dataviz-gantt · 甘特图（流程时间线）
 *
 * 什么时候用：讲一件事的几个步骤各花多久、哪里重叠，比如「一次医疗险理赔要多少天」。4–8 步。
 * 怎么改：
 *   - 数据：改 DATA.data（label 步骤名，start 第几天开始，end 第几天结束；start = end 表示一个节点，画成菱形）。
 *   - 重点：highlight 填要标红的步骤（默认「赔付到账」）。
 *   - days：横轴总天数；进度线会从第 0 天扫到最后一步。
 *   - 速度：改 TIMING，例如 sweep: [20, 120] 表示进度线第 20 帧出发、第 120 帧走完。
 *
 * AI 提示词模板：
 * ---
 * 我在做一期保险科普视频，口播这句是：「[口播原句]」。
 * 请按 [保险公司/产品] 的理赔流程，给我一次 [住院/门诊] 理赔从入院到赔款到账的时间线。
 * 要求：4–8 步；每步给 label（≤6 个字）、start、end（第几天，整数）；
 * 审核时效引用条款或《保险法》第 23 条等依据；查不到就写「需核实」，不要编造。
 * 按这个格式输出：{ title, subtitle, days, highlight, source, data: [{ label, start, end }] }
 * ---
 */
import React from "react";
import { useCurrentFrame } from "remotion";
import { ChartFrame, DataVizThemeOverride, dur, lerp, prog, stagger, useDataViz } from "./_kit";

export const DURATION = dur(180);

export const TIMING = {
  title: [0, 15],
  grid: [8, 30],
  rows: [15, 45], // 步骤名逐行出现
  sweep: [30, 140], // 进度线从左扫到右，条形跟着长
  focus: [140, 160], // 到账节点放大
} as const;

export const DATA = {
  title: "一次住院理赔，钱多久到账？",
  subtitle: "示例：百万医疗险住院理赔，单位：天",
  days: 24,
  highlight: "赔付到账",
  source: "示例数据，出片前替换为产品条款理赔时效 + 实际案例",
  data: [
    { label: "住院治疗", start: 0, end: 7 },
    { label: "出院结算", start: 7, end: 7 },
    { label: "整理材料", start: 7, end: 10 },
    { label: "线上报案提交", start: 10, end: 11 },
    { label: "保险公司审核", start: 11, end: 19 },
    { label: "补充材料", start: 14, end: 16 },
    { label: "赔付到账", start: 20, end: 20 },
  ],
};

type Props = Partial<typeof DATA> & { sample?: boolean; transparent?: boolean; theme?: DataVizThemeOverride };

export const Gantt: React.FC<Props> = (p) => {
  const { DV, NEU, svgText } = useDataViz(p.theme);
  const d = { ...DATA, ...p };
  const frame = useCurrentFrame();
  const box = { x: 480, y: 280, w: 1320, h: 600 };
  const n = d.data.length;
  const rowH = box.h / n;
  const barH = Math.min(48, rowH * 0.5);
  const x = (day: number) => box.x + (day / d.days) * box.w;
  const lastDay = Math.max(...d.data.map((r) => r.end));
  const now = lerp(0, lastDay, prog(frame, TIMING.sweep)); // 进度线所在的天
  const focus = prog(frame, TIMING.focus);
  const step = d.days > 30 ? 10 : d.days > 14 ? 4 : 2;
  const ticks = Array.from({ length: Math.floor(d.days / step) + 1 }, (_, i) => i * step);
  const lineLen = box.h + 40;
  const lineIn = prog(frame, [TIMING.sweep[0] - 10, TIMING.sweep[0] + 10]);

  return (
    <ChartFrame title={d.title} subtitle={d.subtitle} source={d.source} sample={p.sample} transparent={p.transparent} theme={p.theme} titleIn={TIMING.title}>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        <defs>
          <linearGradient id="gantt-bar" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor={NEU[0]} />
            <stop offset="1" stopColor={NEU[5]} />
          </linearGradient>
        </defs>
        {/* 横轴：天 */}
        {ticks.map((t, i) => (
          <g key={t} opacity={stagger(frame, TIMING.grid, i, 1)}>
            <line x1={x(t)} x2={x(t)} y1={box.y} y2={box.y + box.h} stroke={DV.grid} strokeWidth={2} />
            <text x={x(t)} y={box.y + box.h + 44} textAnchor="middle" style={svgText(26)}>
              {`第${t}天`}
            </text>
          </g>
        ))}
        {d.data.map((r, i) => {
          const cy = box.y + rowH * i + rowH / 2;
          const isHi = r.label === d.highlight;
          const rowIn = stagger(frame, TIMING.rows, i, 3);
          const milestone = r.start === r.end;
          const reached = now >= r.start;
          const cur = Math.min(Math.max(now, r.start), r.end);
          const w = x(cur) - x(r.start);
          const per = 2 * (x(r.end) - x(r.start)) + 2 * barH;
          const g = r.end > r.start ? (cur - r.start) / (r.end - r.start) : reached ? 1 : 0;
          const s = isHi ? 1 + focus * 0.35 : 1;
          return (
            <g key={r.label}>
              <line x1={box.x} x2={box.x + box.w} y1={cy} y2={cy} stroke={DV.grid} strokeWidth={1} opacity={rowIn} />
              <text x={box.x - 30} y={cy + 11} textAnchor="end" opacity={rowIn} style={svgText(isHi ? 34 : 30, isHi ? DV.red : DV.ink)}>
                {r.label}
              </text>
              {milestone ? (
                <g opacity={reached ? 1 : 0} style={{ transformOrigin: `${x(r.start)}px ${cy}px`, transform: `scale(${s})` }}>
                  <rect x={x(r.start) - 18} y={cy - 18} width={36} height={36} transform={`rotate(45 ${x(r.start)} ${cy})`} fill={isHi ? DV.red : DV.ink} stroke={DV.surface} strokeWidth={3} />
                  <text x={x(r.start) + 34} y={cy + 10} style={svgText(isHi ? 32 : 26, isHi ? DV.red : DV.ink2, "num")}>
                    {`第${r.start}天`}
                  </text>
                </g>
              ) : (
                <g>
                  <rect x={x(r.start)} y={cy - barH / 2} width={Math.max(0, w)} height={barH} rx={6} fill={isHi ? DV.red : "url(#gantt-bar)"} opacity={0.2 + 0.8 * g} />
                  <rect
                    x={x(r.start)}
                    y={cy - barH / 2}
                    width={x(r.end) - x(r.start)}
                    height={barH}
                    rx={6}
                    fill="none"
                    stroke={isHi ? DV.red : DV.ink}
                    strokeWidth={3}
                    strokeDasharray={per}
                    strokeDashoffset={per * (1 - g)}
                  />
                  {/* 时长：条够宽写在条里，否则写在右边 */}
                  {x(r.end) - x(r.start) > 120 ? (
                    <text x={x(r.end) - 16} y={cy + 9} textAnchor="end" opacity={g >= 1 ? 1 : 0} style={svgText(26, DV.surface)}>
                      {`${r.end - r.start}天`}
                    </text>
                  ) : (
                    <text x={x(r.end) + 16} y={cy + 9} opacity={g >= 1 ? 1 : 0} style={svgText(26, DV.ink2)}>
                      {`${r.end - r.start}天`}
                    </text>
                  )}
                </g>
              )}
            </g>
          );
        })}
        {/* 进度线：描出后向右扫 */}
        <g>
          <line
            x1={x(now)}
            x2={x(now)}
            y1={box.y - 30}
            y2={box.y + box.h + 10}
            stroke={DV.red}
            strokeWidth={4}
            strokeDasharray={lineLen}
            strokeDashoffset={lineLen * (1 - lineIn)}
          />
          <rect x={x(now) - 52} y={box.y - 74} width={104} height={40} rx={4} fill={DV.red} opacity={lineIn * (1 - focus)} />
          <text x={x(now)} y={box.y - 44} textAnchor="middle" opacity={lineIn * (1 - focus)} style={svgText(26, DV.surface, "num")}>
            {`第${Math.round(now)}天`}
          </text>
        </g>
      </svg>
    </ChartFrame>
  );
};

export default Gantt;
