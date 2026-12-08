// DataViz 风格预设：每期开工时在 theme.ts 的 DATAVIZ 里选一套，或者照着改一套新的。
// 组件（dataviz-*.tsx）不写死颜色和字体，全部从主题模块的 DATAVIZ 读。
//
// 多系列配色 palette.series 换了以后，一定要跑一次校验（色盲区分、对比度），命令见 video-dataviz skill 的 references/theme.md。
// 下面四套的 series 都已校验：纸艺、包豪斯全部通过；深蓝科技的亮青强调色超出深色亮度带，
// 等距信息图的橙色强调色对比度 2.7:1，所以这两套的强调项必须带数值标签（组件默认都带）。

export type DataVizEasing = "spring" | "easeOut" | "easeOutLong" | "linear";

export type DataVizTheme = {
  name: string;
  palette: {
    primary: string; // 画面底色
    secondary: string; // 主文字色，也是非重点数据的基色
    accent: string; // 唯一强调色：观众要盯住的那个数
    text2?: string; // 次要文字（副标题、刻度）。不填就由 secondary 和底色混出来
    muted?: string; // 弱化数据色。不填就由 secondary 和底色各半混出来
    good?: string; // 状态色：达标 / 赔付 / 下跌
    series?: string[]; // 多系列分类色，按顺序取，最多 6 个。第 1 位是强调色的位置，组件会自动换成 accent
    // 以下都可以不填，按上面几个颜色自动推算
    seq?: string[]; // 量级色阶，浅 → 深，6 级
    neutral?: string[]; // 非重点数据的灰阶，和底色反差从强到弱，9 级
    bands?: string[]; // 子弹图区间带 / 卡片暗部，4 级
    accentDeep?: string;
    accentLight?: string;
    goodLight?: string;
    goodDeep?: string;
    halo?: string; // 散点下的半透明底色圆
    card?: string; // 卡片底色
  };
  font: {
    heading: string; // 标题
    body: string; // 正文、刻度、图例
    mono: string; // 编号、出处小字
    number?: string; // 数字，不填用 heading
    files?: ([string, string] | [string, string, string])[]; // 字体文件：[font-family 名, public/ 下的路径, 可选字重]。
    // 可变字体写字重（如 "700"）就固定用这个粗细渲染。预览入口按这里加载，各期工程也可以照这个列表加载
  };
  motion: {
    easing: DataVizEasing; // spring 弹性紧凑 / easeOut 标准 / easeOutLong 舒缓留白 / linear 匀速
    duration: number; // 时长倍率：1 = 组件里 TIMING 写的帧数；1.4 = 全部放慢 40%
    stagger: number; // 错落间隔倍率：越小越像快速滚动
  };
  background: {
    texture: "solid" | "gradient" | "texture"; // 纯色 / 渐变 / 纹理图
    color2?: string; // 渐变的第二个颜色
    angle?: number; // 渐变角度（度）
    src?: string; // 纹理图，public/ 下的路径，例如 img/paper.jpg
    size?: number; // 纹理平铺尺寸（px）
  };
};

export const DATAVIZ_PRESETS = {
  // 纸艺米白（默认预设）
  paper: {
    name: "纸艺米白",
    palette: {
      primary: "#F2EBDD",
      secondary: "#1A1A1A",
      accent: "#D62E1F",
      text2: "#4A4640",
      muted: "#8C8C8C",
      good: "#2E8A5A",
      series: ["#D62E1F", "#1A86A6", "#A87818", "#2E62B0", "#2E8A5A", "#8E4FA0"],
      seq: ["#F6DCD3", "#EDB3A3", "#E2856F", "#D62E1F", "#A8221A", "#701612"],
      neutral: ["#2E2B27", "#3A3732", "#3E3A35", "#4A4640", "#5A5650", "#6A655E", "#7A756D", "#8C8780", "#ADA79E"],
      bands: ["#CFC6B4", "#DDD5C5", "#E9E2D4", "#D8CCB0"],
      accentDeep: "#A8221A",
      accentLight: "#E85A45",
      goodLight: "#3FA06C",
      goodDeep: "#1E6B44",
      halo: "#C8C0B4",
      card: "#E6DCC4",
    },
    font: {
      heading: "'SourceHanHeavy', 'Noto Serif SC', serif",
      body: "'NotoSansMed', 'Noto Sans SC', sans-serif",
      mono: "'NotoSansMed', 'Noto Sans SC', sans-serif",
      files: [
        ["SourceHanHeavy", "fonts/SourceHanSerifSC-Heavy.ttf"],
        ["NotoSansMed", "fonts/NotoSansSC-Medium.otf"],
      ],
    },
    motion: { easing: "easeOut", duration: 1, stagger: 1 },
    background: { texture: "solid" },
  },

  // 深蓝科技风（保险科普）：深色底，强调色是亮青
  techBlue: {
    name: "深蓝科技",
    palette: {
      primary: "#0A192F",
      secondary: "#E6F1FF",
      accent: "#00D4FF",
      text2: "#8892B0",
      good: "#2E9E66",
      series: ["#00D4FF", "#D9506F", "#C08420", "#7B6FE0", "#2E9E66"],
    },
    // HarmonyOS Sans SC（华为，HarmonyOS Sans Fonts License，可免费商用）
    font: {
      heading: "'HarmonySC-Bold', 'Noto Sans SC', sans-serif",
      body: "'HarmonySC-Medium', 'Noto Sans SC', sans-serif",
      mono: "'HarmonySC-Medium', monospace",
      files: [
        ["HarmonySC-Bold", "fonts/HarmonyOS_Sans_SC_Bold.ttf"],
        ["HarmonySC-Medium", "fonts/HarmonyOS_Sans_SC_Medium.ttf"],
      ],
    },
    motion: { easing: "spring", duration: 0.85, stagger: 0.8 },
    background: { texture: "gradient", color2: "#112240", angle: 160 },
  },

  // 包豪斯风（设计科普）：深底，红黄蓝原色
  bauhaus: {
    name: "包豪斯",
    palette: {
      primary: "#1A1A2E",
      secondary: "#F1EDE4",
      accent: "#E63946",
      text2: "#A9A6B8",
      good: "#2A9D6F",
      series: ["#E63946", "#3A7BD5", "#B08C00", "#2A9D6F", "#8E6CC8", "#D0702A"],
    },
    // 数字和西文用 Jost Bold（照 Futura 设计的几何无衬线体，SIL OFL 开源，可免费商用）；
    // Jost 没有中文，中文标题由阿里巴巴普惠体 3.0 ExtraBold 接上，正文用普惠体 Medium。
    // 不用 Heavy / Black：这两档只收了约 9700 个字形，生僻字会缺字
    font: {
      heading: "'Jost', 'PuHuiTi3-ExtraBold', sans-serif",
      body: "'PuHuiTi3-Medium', 'Noto Sans SC', sans-serif",
      mono: "'PuHuiTi3-Medium', monospace",
      files: [
        ["Jost", "fonts/Jost-VariableFont_wght.ttf", "700"],
        ["PuHuiTi3-ExtraBold", "fonts/AlibabaPuHuiTi-3-95-ExtraBold.ttf"],
        ["PuHuiTi3-Medium", "fonts/AlibabaPuHuiTi-3-65-Medium.ttf"],
      ],
    },
    motion: { easing: "easeOut", duration: 1, stagger: 1 },
    background: { texture: "solid" },
  },

  // 等距信息图风（金融科普）：奶油纸底，橙色强调
  isoCream: {
    name: "等距信息图",
    palette: {
      primary: "#FFF8E7",
      secondary: "#1F2430",
      accent: "#FF6B35",
      text2: "#5A5F6B",
      good: "#3C8C4C",
      series: ["#FF6B35", "#00928C", "#3462B8", "#A87C12", "#9A4F8E", "#3C8C4C"],
    },
    // 阿里巴巴普惠体 3.0（阿里巴巴，可免费商用）：标题 ExtraBold，正文 Regular
    font: {
      heading: "'PuHuiTi3-ExtraBold', 'Noto Sans SC', sans-serif",
      body: "'PuHuiTi3-Regular', 'Noto Sans SC', sans-serif",
      mono: "'PuHuiTi3-Regular', monospace",
      files: [
        ["PuHuiTi3-ExtraBold", "fonts/AlibabaPuHuiTi-3-95-ExtraBold.ttf"],
        ["PuHuiTi3-Regular", "fonts/AlibabaPuHuiTi-3-55-Regular.ttf"],
      ],
    },
    motion: { easing: "linear", duration: 0.8, stagger: 0.6 },
    background: { texture: "texture", src: "img/paper.jpg", size: 900 },
  },
} satisfies Record<string, DataVizTheme>;

// 动效风格速查（按片子类型选）：
//   保险科普   → easing: "spring",      duration: 0.85, stagger: 0.8   节奏紧凑，画面整体轻弹入场
//   文艺 / 历史 → easing: "easeOutLong", duration: 1.4,  stagger: 1.3   舒缓，留白多
//   数据密集   → easing: "linear",      duration: 0.8,  stagger: 0.6   匀速，快速滚动
