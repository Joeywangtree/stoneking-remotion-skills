# Stone King Remotion Skills (`stoneking-remotion-skills`)

> **Apple Keynote–grade seamless transitions & 20 dynamically themed data visualization components for Remotion — packaged as ready-to-use AI Agent Skills.**
>
> **Stone King** 出品的 Remotion + Vibe Coding AI Agent 技能包：包含 **5 种苹果发布会无痕转场组件** 与 **20 种支持逐镜自由换色的数据图组件**，零第三方动画库依赖，开箱即用。

---

## Included Skills / 包含技能

| Skill | Path | Highlights / 核心能力 |
|---|---|---|
| **`stoneking-apple-transitions`** | [`skills/stoneking-apple-transitions`](skills/stoneking-apple-transitions/SKILL.md) | 5 seamless Keynote transitions (`MatchCut`, `SharedElementTransition`, `MorphCut`, `VelocityMatch` with auto derivative velocity matching, `OcclusionCut`) + frame-level Debug HUD + 5-in-1 Showcase. |
| **`stoneking-video-dataviz`** | [`skills/stoneking-video-dataviz`](skills/stoneking-video-dataviz/SKILL.md) | 20 Remotion SVG data visualization components (1920×1080, 30fps) with 4 built-in presets (`paper`, `techBlue`, `bauhaus`, `isoCream`) + per-shot dynamic theming via `<DataVizThemeProvider>` or `theme` prop. |

---

## Interactive Browser Demos / 浏览器交互演示

Try the live interactive demos online (after enabling GitHub Pages) or open the HTML files locally (no `npm install` needed):

- **Apple Transitions (10 Demos + Frame Scrubber around `CUT=45`)**: [Live Demo](https://joeywangtree.github.io/stoneking-remotion-skills/demos/apple-transitions-demo.html) · [`demos/apple-transitions-demo.html`](demos/apple-transitions-demo.html)
- **Video DataViz (20 Charts + 5 Switchable Themes)**: [Live Demo](https://joeywangtree.github.io/stoneking-remotion-skills/demos/video-dataviz-demo.html) · [`demos/video-dataviz-demo.html`](demos/video-dataviz-demo.html)

---

## Quick Start / 快速安装

### Option 1: Use with AI Coding Agents (Antigravity / Claude Code / Cursor)

Copy `skills/stoneking-apple-transitions` and/or `skills/stoneking-video-dataviz` into your agent's global skills directory (e.g. `~/.agents/skills/` or `~/.claude/skills/`), then prompt your agent naturally:

- *"Install `stoneking-apple-transitions` and `stoneking-video-dataviz` into this Remotion project."*
- *"Connect Scene 3 (`BarChart`) to Scene 4 (`Waterfall`) using `VelocityMatch` left swipe, switching from dark black/blue to light red/white."*

### Option 2: Install Directly into Any Remotion Project via CLI

Both skills include zero-dependency Node.js installers (`node >= 18`):

```bash
# 1. Install the 5 Apple Keynote transition components
node skills/stoneking-apple-transitions/scripts/install.mjs --target ./src/transitions --with-showcase

# 2. Install the 20 DataViz chart components + theme files
node skills/stoneking-video-dataviz/scripts/install.mjs --components ./src/components
```

---

## Combining Both Skills / 组合使用示例

`stoneking-video-dataviz` handles **in-shot data animation** (`transparent={true}` + per-shot `theme`), while `stoneking-apple-transitions` handles **between-shot seamless cuts**:

```tsx
import { Sequence } from 'remotion';
import { VelocityMatch } from './transitions';
import { BarChart } from './components/dataviz-bar-chart';
import { Waterfall } from './components/dataviz-waterfall';

export const SceneTransitionExample = () => (
  <VelocityMatch
    cutFrame={120}
    mode="translate"
    direction="left"
    beforeBg="#000000"
    afterBg="#F7F9FC"
    renderBefore={({ motionStyle }) => (
      <div style={motionStyle}>
        <BarChart
          transparent
          theme={{ palette: { primary: '#000000', secondary: '#FFFFFF', accent: '#0A7BFF' } }}
        />
      </div>
    )}
    renderAfter={({ motionStyle }) => (
      <Sequence from={120}>
        <div style={motionStyle}>
          <Waterfall
            transparent
            theme={{ palette: { primary: '#F7F9FC', secondary: '#111827', accent: '#E63946' } }}
          />
        </div>
      </Sequence>
    )}
  />
);
```

---

## Engineering Philosophy / 工程心法

1. **Define the cut first (`const CUT = 60`)** — stop searching for black-box transition presets.
2. **Design 3 states** — `Before` → `Match Frame` → `After`.
3. **Check 4 dimensions at `CUT - 1` / `CUT` / `CUT + 1`** — **Position ✓ · Scale ✓ · Direction ✓ · Velocity ✓** (enable `debug={true}` on any transition component to inspect live in Remotion Studio).

---

## License

[MIT](LICENSE) © Stone King
