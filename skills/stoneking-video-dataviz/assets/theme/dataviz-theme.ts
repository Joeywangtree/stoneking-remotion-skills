// 本项目的数据图风格（由 video-dataviz 的 install.mjs 生成）。
// 每期开工前确认风格：换一套预设，或者只覆盖其中几项。字段说明见 ./dataviz-presets.ts
import { DATAVIZ_PRESETS, type DataVizTheme } from "./dataviz-presets";
export { DATAVIZ_PRESETS };
export type { DataVizTheme };

export const DATAVIZ: DataVizTheme = {
  ...DATAVIZ_PRESETS.paper,
  // 例：整套换成深蓝科技风
  //   ...DATAVIZ_PRESETS.techBlue,
  // 例：只改强调色和动效
  //   palette: { ...DATAVIZ_PRESETS.paper.palette, accent: "#C0392B" },
  //   motion: { easing: "spring", duration: 0.85, stagger: 0.8 },
};
