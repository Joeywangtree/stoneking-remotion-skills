# 做一张数据图：从口播到静帧

## 1. 从口播句子定「一个数」
先写下这句话要观众记住的那一个数。它就是图里唯一用 accent 的地方，其余全部用灰阶或主文字色。一句口播讲两个重点，就拆成两个镜头。

## 2. 按数据要讲的事选组件

| 要讲的事 | 组件 |
|---|---|
| 一个大数 | `counter-card`、`progress-ring` |
| 几项比大小 | `bar-chart`（≤8 项）、`horizontal-bar`（项多或名字长） |
| 随时间变化 | `line-draw`（单线）、`area-chart`（两线及差距）、`candlestick`（涨跌） |
| 部分占整体 | `pie-donut`（≤4 块）、`stacked-bar`（还要看总量变化）、`treemap`（两层） |
| 钱一步步被扣掉 | `waterfall`、`funnel`、`sankey`（拆分再汇合） |
| 两种方案对比 | `comparison-split`、`radar`、`bullet` |
| 两个量的关系 | `scatter-plot`（≥20 点）、`bubble`（三维） |
| 流程和时间节点 | `gantt` |
| 两个维度的分布 | `heatmap` |

不要用的：双 Y 轴（两种单位拆成两张图）；超过 6 个系列（合并成「其他」）；扇形超过 4 块。

## 3. 找数据
1. 把组件文件头的「AI 提示词模板」填好口播原句和对象，用它整理数据结构。
2. 每个数都回到原始出处核对。保险类常用出处：国家医保局《医疗保障事业发展统计快报》、国家金融监管总局保费收入数据、国家统计局年鉴、各险企年报、产品条款和费率表。
3. 查不到的数标「需核实」，不要编。
4. 拆账类（waterfall / funnel / sankey / pie-donut / comparison-split）各部分必须加起来等于总数；同一期里几张图讲同一笔钱时，拆法必须一致。

## 4. 填进组件
- 在分镜里传 props，不要改组件文件里的 `DATA`（那是示例）：

```tsx
import { Waterfall, DURATION as WATERFALL_DUR } from "../components/dataviz-waterfall";

<Sequence from={360} durationInFrames={WATERFALL_DUR}>
  <Waterfall title="…" subtitle="…" data={[…]} highlight="个人自付" source="国家医保局《2024 年…》" sample={false} />
</Sequence>
```

- 只传数据（`title`、`subtitle`、`data`、`highlight`、`source`、`unit` 等），不传颜色或字体。
- `sample={false}` 只在数据核实后设置；默认 true 会在右上角显示「示例数据」。
- `transparent` 让图表不画底色，叠在已有场景上。

## 5. 对口播
- 用 SRT 找到念到那个数的时刻，换算成镜头内的帧号，调组件的 `TIMING`（例如 `grow: [20, 80]`）让数值出现落在那一帧附近。
- 帧号会乘 `motion.duration`，换风格后要重新核对。
- `DURATION` 是建议时长，实际镜头长度以口播为准。

## 6. 出静帧自检
```bash
node <预览目录>/tools/stills.mjs --public <public 目录> waterfall pie-donut
```
逐张看：
- 标签有没有互相压住、超出画面、压在数据上
- 同一根轴的刻度写法是否统一（不要「1万」和「7,500」混用）
- 是否只有一个强调项；≥2 个系列有没有图例
- 数字前后能不能对上；出处有没有写
- 深色主题下文字和底色对比是否够

有问题改布局（标签位置、边距、刻度上限），不要靠缩小字号解决；1080p 上标签不低于 26px。
