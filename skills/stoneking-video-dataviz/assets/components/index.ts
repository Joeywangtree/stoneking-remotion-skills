// DataViz 组件总表：分镜里也可以直接 import 单个文件，例如
//   import { BarChart } from "../components/dataviz-bar-chart";
import type React from "react";
import * as area_chart from "./dataviz-area-chart";
import * as bar_chart from "./dataviz-bar-chart";
import * as bubble from "./dataviz-bubble";
import * as bullet from "./dataviz-bullet";
import * as candlestick from "./dataviz-candlestick";
import * as comparison_split from "./dataviz-comparison-split";
import * as counter_card from "./dataviz-counter-card";
import * as funnel from "./dataviz-funnel";
import * as gantt from "./dataviz-gantt";
import * as heatmap from "./dataviz-heatmap";
import * as horizontal_bar from "./dataviz-horizontal-bar";
import * as line_draw from "./dataviz-line-draw";
import * as pie_donut from "./dataviz-pie-donut";
import * as progress_ring from "./dataviz-progress-ring";
import * as radar from "./dataviz-radar";
import * as sankey from "./dataviz-sankey";
import * as scatter_plot from "./dataviz-scatter-plot";
import * as stacked_bar from "./dataviz-stacked-bar";
import * as treemap from "./dataviz-treemap";
import * as waterfall from "./dataviz-waterfall";

type Entry = { id: string; C: React.FC; duration: number };
const e = (id: string, m: { default: React.FC<any>; DURATION: number }): Entry => ({ id, C: m.default, duration: m.DURATION });

export const REGISTRY: Entry[] = [
  e("dataviz-area-chart", area_chart),
  e("dataviz-bar-chart", bar_chart),
  e("dataviz-bubble", bubble),
  e("dataviz-bullet", bullet),
  e("dataviz-candlestick", candlestick),
  e("dataviz-comparison-split", comparison_split),
  e("dataviz-counter-card", counter_card),
  e("dataviz-funnel", funnel),
  e("dataviz-gantt", gantt),
  e("dataviz-heatmap", heatmap),
  e("dataviz-horizontal-bar", horizontal_bar),
  e("dataviz-line-draw", line_draw),
  e("dataviz-pie-donut", pie_donut),
  e("dataviz-progress-ring", progress_ring),
  e("dataviz-radar", radar),
  e("dataviz-sankey", sankey),
  e("dataviz-scatter-plot", scatter_plot),
  e("dataviz-stacked-bar", stacked_bar),
  e("dataviz-treemap", treemap),
  e("dataviz-waterfall", waterfall),
];

export { DataVizThemeProvider, resolveDataViz, useDataViz } from "./_kit";
export type { DataVizThemeOverride } from "./_kit";
