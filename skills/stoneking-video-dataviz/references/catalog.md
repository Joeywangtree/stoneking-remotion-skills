# 组件目录（由 scripts/catalog.mjs 生成，不要手改）

20 个组件都是 1920×1080、30fps，props = `Partial<typeof DATA> & { sample?: boolean; transparent?: boolean }`。
每个文件头部注释有「什么时候用 / 怎么改 / AI 提示词模板」，改数据前先读那一段。

| 文件 | 组件 | 什么时候用 |
|---|---|---|
| `dataviz-area-chart` | `AreaChart` | 两条随时间变化的数，想让观众看见「两条线中间的差距」在变大或变小。 |
| `dataviz-bar-chart` | `BarChart` | 3–8 个类别比大小，比如各季度保费、各年龄段赔付。超过 8 项改用 dataviz-horizontal-bar。 |
| `dataviz-bubble` | `Bubble` | 一次讲清三个维度，比如各险种「卖了多少钱（横轴）」「赔出去多少（纵轴）」「多少人买（气泡大小）」。 |
| `dataviz-bullet` | `Bullet` | 几项指标各有一个「目标线」，要看实际做到了多少、差多少。 |
| `dataviz-candlestick` | `Candlestick` | 讲某家保险公司、某个指数一段时间的涨跌，需要开盘 / 最高 / 最低 / 收盘四个价。 |
| `dataviz-comparison-split` | `ComparisonSplit` | 同一件事的两种情况放一起比，比如「同一次 30 万住院：只有医保 vs 医保 + 百万医疗险」。 |
| `dataviz-counter-card` | `CounterCard` | 口播只要观众记住一个（最多三个）数字，比如「13.3 亿人参加了基本医保」。 |
| `dataviz-funnel` | `Funnel` | 一个总量被一步步扣减，比如「一笔住院费经过医保、商业险后还剩多少自付」。3–6 层。 |
| `dataviz-gantt` | `Gantt` | 讲一件事的几个步骤各花多久、哪里重叠，比如「一次医疗险理赔要多少天」。4–8 步。 |
| `dataviz-heatmap` | `Heatmap` | 一张表格里找「哪里最多」，比如「哪个年龄段、哪个月理赔最多」。行 ≤8，列 ≤12。 |
| `dataviz-horizontal-bar` | `HorizontalBar` | 5–10 项排名，类别名比较长，比如「常见重疾的平均治疗费用」。会自动从大到小排序。 |
| `dataviz-line-draw` | `LineDraw` | 一个指标随时间怎么变，12–36 个点，比如「惠民保参保人数这两年怎么涨的」。只有一条线。 |
| `dataviz-pie-donut` | `PieDonut` | 一个总数由 2–4 块组成，要说「其中某一块占多少」，比如「30 万住院费谁出了多少钱」。 |
| `dataviz-progress-ring` | `ProgressRing` | 讲 1–3 个「占比 / 达成率」，比如报销比例、赔付率。每个环只讲一个百分比。 |
| `dataviz-radar` | `Radar` | 2 款（最多 3 款）产品在 5–8 个维度上打分对比，比如两款百万医疗险的保障项。 |
| `dataviz-sankey` | `Sankey` | 讲一笔钱被拆分、再汇合的过程，比如住院费用先分「目录内 / 目录外」，再分别由医保、商业险、自己承担。 |
| `dataviz-scatter-plot` | `ScatterPlot` | 看一个量随另一个量怎么变，比如年龄越大保费越贵。点要 20 个以上才有意义；少于 10 个改用折线图。 |
| `dataviz-stacked-bar` | `StackedBar` | 既要看总数怎么变，又要看里面哪一块在变，比如各季度健康险收入里百万医疗占了多少。 |
| `dataviz-treemap` | `Treemap` | 构成项多、还分两层的时候，比如人身险保费分寿险 / 健康险 / 意外险，健康险里再分医疗、疾病、护理。 |
| `dataviz-waterfall` | `Waterfall` | 讲「从 A 到 B 中间扣掉 / 加上了什么」，比如 30 万住院费，医保报一块、商业险赔一块，最后自己掏多少。 |

## 每个组件的字段

### dataviz-area-chart · 面积折线图（趋势对比）
- 导出：`AreaChart`（也是 default），`DURATION` = dur(180)
- DATA 字段：`title`、`subtitle`、`unit`、`seriesNames`、`source`、`data`
- TIMING：`title`、`grid`、`draw`、`fill`、`gap`、`labels`

### dataviz-bar-chart · 柱状图（数据对比）
- 导出：`BarChart`（也是 default），`DURATION` = dur(150)
- DATA 字段：`title`、`subtitle`、`unit`、`highlight`、`source`、`data`
- TIMING：`title`、`grid`、`grow`、`labels`、`focus`

### dataviz-bubble · 气泡图（多维数据）
- 导出：`Bubble`（也是 default），`DURATION` = dur(150)
- DATA 字段：`title`、`subtitle`、`xLabel`、`yLabel`、`sizeLabel`、`sizeRef`、`highlight`、`source`、`data`
- TIMING：`title`、`grid`、`bubbles`、`labels`、`focus`

### dataviz-bullet · 子弹图（达成率 / 实际 vs 目标）
- 导出：`Bullet`（也是 default），`DURATION` = dur(150)
- DATA 字段：`title`、`subtitle`、`unit`、`max`、`bands`、`highlight`、`source`、`data`
- TIMING：`title`、`bands`、`bars`、`targets`、`labels`、`focus`

### dataviz-candlestick · K 线图（股价走势）
- 导出：`Candlestick`（也是 default），`DURATION` = dur(180)
- DATA 字段：`title`、`subtitle`、`unit`、`note`、`ma`、`source`、`data`
- TIMING：`title`、`grid`、`candles`、`ma`、`note`

### dataviz-comparison-split · 左右分屏对比
- 导出：`ComparisonSplit`（也是 default），`DURATION` = dur(150)
- DATA 字段：`title`、`subtitle`、`total`、`keyPart`、`source`、`left`、`right`
- TIMING：`title`、`divider`、`left`、`right`、`legend`

### dataviz-counter-card · 统计数字卡片（大数字展示）
- 导出：`CounterCard`（也是 default），`DURATION` = dur(120)
- DATA 字段：`title`、`subtitle`、`highlight`、`source`、`data`
- TIMING：`title`、`cards`、`count`、`note`

### dataviz-funnel · 漏斗图（层层递减）
- 导出：`Funnel`（也是 default），`DURATION` = dur(180)
- DATA 字段：`title`、`subtitle`、`source`、`data`
- TIMING：`title`、`draw`、`labels`、`focus`

### dataviz-gantt · 甘特图（流程时间线）
- 导出：`Gantt`（也是 default），`DURATION` = dur(180)
- DATA 字段：`title`、`subtitle`、`days`、`highlight`、`source`、`data`
- TIMING：`title`、`grid`、`rows`、`sweep`、`focus`

### dataviz-heatmap · 热力图（两个维度看分布）
- 导出：`Heatmap`（也是 default），`DURATION` = dur(180)
- DATA 字段：`title`、`subtitle`、`unit`、`source`、`rows`、`cols`、`values`、`colors`
- TIMING：`title`、`labels`、`cells`、`scale`、`focus`
- 其他可调常量：`ROW_LABELS`、`COL_LABELS`、`VALUES`、`COLORS`

### dataviz-horizontal-bar · 水平长条排行（竞赛式生长）
- 导出：`HorizontalBar`（也是 default），`DURATION` = dur(180)
- DATA 字段：`title`、`subtitle`、`unit`、`source`、`data`
- TIMING：`title`、`grid`、`rows`、`grow`、`gap`、`focus`

### dataviz-line-draw · 月度趋势折线（描线）
- 导出：`LineDraw`（也是 default），`DURATION` = dur(180)
- DATA 字段：`title`、`subtitle`、`unit`、`labelEvery`、`source`、`data`、`notes`
- TIMING：`title`、`grid`、`draw`、`fill`、`notes`、`end`
- 其他可调常量：`lineStrokeWidth`

### dataviz-pie-donut · 甜甜圈图（构成占比）
- 导出：`PieDonut`（也是 default），`DURATION` = dur(180)
- DATA 字段：`title`、`subtitle`、`highlight`、`centerLabel`、`source`、`data`
- TIMING：`title`、`draw`、`labels`、`center`、`focus`

### dataviz-progress-ring · 环形进度图
- 导出：`ProgressRing`（也是 default），`DURATION` = dur(150)
- DATA 字段：`title`、`subtitle`、`highlight`、`source`、`data`
- TIMING：`title`、`track`、`draw`、`labels`

### dataviz-radar · 能力雷达图
- 导出：`Radar`（也是 default），`DURATION` = dur(180)
- DATA 字段：`title`、`subtitle`、`max`、`highlight`、`source`、`axes`、`series`
- TIMING：`title`、`web`、`draw`、`fill`、`labels`

### dataviz-sankey · 桑基图（钱 / 流量从哪来、到哪去）
- 导出：`Sankey`（也是 default），`DURATION` = dur(210)
- DATA 字段：`title`、`subtitle`、`unit`、`highlight`、`source`、`nodes`、`links`
- TIMING：`title`、`nodes`、`flow`、`layerGap`、`labels`、`focus`

### dataviz-scatter-plot · 散点图（两个数之间的关系）
- 导出：`ScatterPlot`（也是 default），`DURATION` = dur(180)
- DATA 字段：`title`、`subtitle`、`xLabel`、`yLabel`、`trend`、`annotate`、`source`、`data`
- TIMING：`title`、`axes`、`dots`、`trend`、`note`
- 其他可调常量：`DOT_R`、`ANNOT_R`、`DOT_BASE`

### dataviz-stacked-bar · 堆叠柱状图（总量 + 构成）
- 导出：`StackedBar`（也是 default），`DURATION` = dur(180)
- DATA 字段：`title`、`subtitle`、`unit`、`highlight`、`source`、`series`、`data`
- TIMING：`title`、`grid`、`grow`、`segGap`、`barGap`、`outline`、`labels`

### dataviz-treemap · 矩形树图（大块里套小块的构成）
- 导出：`Treemap`（也是 default），`DURATION` = dur(180)
- DATA 字段：`title`、`subtitle`、`unit`、`highlight`、`source`、`data`
- TIMING：`title`、`grow`、`gap`、`outline`、`labels`

### dataviz-waterfall · 瀑布图（一个数一步步加减到另一个数）
- 导出：`Waterfall`（也是 default），`DURATION` = dur(210)
- DATA 字段：`title`、`subtitle`、`unit`、`highlight`、`source`、`data`
- TIMING：`title`、`grid`、`step`、`gap`、`labels`
