import React from 'react';
import { AbsoluteFill, Series, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { MatchCut } from '../MatchCut';
import { SharedElementTransition } from '../SharedElementTransition';
import { MorphCut } from '../MorphCut';
import { VelocityMatch } from '../VelocityMatch';
import { OcclusionCut } from '../OcclusionCut';

const FONT_STACK =
  '-apple-system, BlinkMacSystemFont, "SF Pro Display", "PingFang SC", "Microsoft YaHei", sans-serif';
const BLUE = '#0A7BFF';

/**
 * Demo 01：匹配剪辑（蓝框收敛至左侧目标位 → 同位切换为 MATCHED CARD）
 */
const DemoMatchCut: React.FC<{ debug?: boolean }> = ({ debug }) => (
  <MatchCut
    cutFrame={45}
    beforeBg="#000000"
    afterBg="#F7F9FC"
    fromBox={{ x: 860, y: 360, width: 220, height: 280, borderRadius: 28 }}
    matchBox={{ x: 380, y: 360, width: 200, height: 260, borderRadius: 26 }}
    debug={debug}
    renderBefore={({ progress }) => (
      <div
        style={{
          position: 'absolute',
          left: 180,
          top: 310,
          color: '#FFFFFF',
          fontFamily: FONT_STACK,
          opacity: 1 - progress,
        }}
      >
        <div style={{ fontSize: 64, fontWeight: 800 }}>01</div>
        <div style={{ fontSize: 16, letterSpacing: 3, color: '#8A94A6' }}>MATCH THE BOX</div>
      </div>
    )}
    renderBeforeAnchor={({ style }) => (
      <div style={{ ...style, backgroundColor: BLUE }} />
    )}
    renderAfter={({ progress }) => (
      <div
        style={{
          position: 'absolute',
          left: 560,
          top: 300,
          fontFamily: FONT_STACK,
          color: '#111827',
          opacity: progress,
          transform: `translateY(${(1 - progress) * 20}px)`,
        }}
      >
        <div style={{ fontSize: 44, fontWeight: 800, lineHeight: 1.2 }}>Same box.</div>
        <div style={{ fontSize: 44, fontWeight: 800, lineHeight: 1.2 }}>New hierarchy.</div>
      </div>
    )}
    renderAfterAnchor={({ style, progress }) => (
      <div
        style={{
          ...style,
          backgroundColor: BLUE,
          boxShadow: '0 20px 50px rgba(10, 123, 255, 0.25)',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'flex-end',
          padding: 22,
          boxSizing: 'border-box',
          color: '#FFFFFF',
          fontFamily: FONT_STACK,
        }}
      >
        <span style={{ fontSize: 12, opacity: 0.75 * progress, letterSpacing: 2 }}>MATCHED</span>
        <span style={{ fontSize: 28, fontWeight: 800, opacity: progress }}>CARD</span>
      </div>
    )}
  />
);

/**
 * Demo 02：共享元素转场（4 枚彩色圆点常驻不消失 → 平滑展开为 2×2 UI 卡片网格）
 */
const DemoSharedElement: React.FC<{ debug?: boolean }> = ({ debug }) => {
  const dots = [
    { id: 'A', color: '#34D399', fx: 600, fy: 320, tx: 340, ty: 260 },
    { id: 'B', color: '#0A7BFF', fx: 680, fy: 320, tx: 540, ty: 260 },
    { id: 'C', color: '#FBBF24', fx: 600, fy: 400, tx: 340, ty: 450 },
    { id: 'D', color: '#8B5CF6', fx: 680, fy: 400, tx: 540, ty: 450 },
  ];

  return (
    <SharedElementTransition
      cutFrame={45}
      beforeBg="#000000"
      afterBg="#F7F9FC"
      debug={debug}
      renderBefore={({ progress }) => (
        <div
          style={{
            position: 'absolute',
            bottom: 180,
            width: '100%',
            textAlign: 'center',
            color: '#7B8494',
            fontFamily: FONT_STACK,
            fontSize: 16,
            letterSpacing: 4,
            opacity: 1 - progress,
          }}
        >
          FOUR DOTS · ONE SYSTEM
        </div>
      )}
      renderAfter={({ progress }) => (
        <div
          style={{
            position: 'absolute',
            left: 720,
            top: 315,
            fontFamily: FONT_STACK,
            color: '#111827',
            fontSize: 36,
            fontWeight: 700,
            lineHeight: 1.3,
            opacity: progress,
            transform: `translateX(${(1 - progress) * 24}px)`,
          }}
        >
          Dots become
          <br />a UI grid.
        </div>
      )}
      items={dots.map((d, i) => ({
        id: d.id,
        delayFrames: i * 2,
        from: { x: d.fx, y: d.fy, width: 46, height: 46, borderRadius: 999 },
        to: { x: d.tx, y: d.ty, width: 164, height: 152, borderRadius: 22 },
        render: ({ style, progress, isAfterCut }) => (
          <div
            style={{
              ...style,
              backgroundColor: d.color,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#FFFFFF',
              fontFamily: FONT_STACK,
              fontSize: 30,
              fontWeight: 800,
            }}
          >
            {isAfterCut ? <span style={{ opacity: progress }}>{d.id}</span> : null}
          </div>
        ),
      }))}
    />
  );
};

/**
 * Demo 03：形态变换（标题底部蓝色下划线 → 拉长下沉为柱状图 X 轴并长出数据柱）
 */
const DemoMorphCut: React.FC<{ debug?: boolean }> = ({ debug }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const bars = [90, 165, 130, 220, 145];

  return (
    <MorphCut
      cutFrame={45}
      beforeBg="#000000"
      afterBg="#FFFFFF"
      fromShape={{ x: 640, y: 430, width: 180, height: 6, borderRadius: 3 }}
      toShape={{ x: 640, y: 540, width: 920, height: 6, borderRadius: 3 }}
      debug={debug}
      renderBefore={({ progress }) => (
        <div
          style={{
            position: 'absolute',
            top: 220,
            width: '100%',
            textAlign: 'center',
            color: '#FFFFFF',
            fontFamily: FONT_STACK,
            opacity: 1 - progress,
          }}
        >
          <div style={{ fontSize: 64, fontWeight: 900, letterSpacing: 2 }}>THINK IN</div>
          <div style={{ fontSize: 64, fontWeight: 900, letterSpacing: 2 }}>LINES</div>
        </div>
      )}
      renderAfter={({ progress }) => (
        <>
          <div
            style={{
              position: 'absolute',
              left: 180,
              top: 120,
              color: '#111827',
              fontFamily: FONT_STACK,
              fontSize: 24,
              fontWeight: 700,
              opacity: progress,
            }}
          >
            The underline becomes the chart.
          </div>
          <div
            style={{
              position: 'absolute',
              left: 260,
              top: 290,
              width: 760,
              height: 246,
              display: 'flex',
              alignItems: 'flex-end',
              justifyContent: 'space-around',
            }}
          >
            {bars.map((h, i) => {
              const p = spring({
                frame: Math.max(0, frame - (48 + i * 3)),
                fps,
                config: { damping: 200 },
              });
              return (
                <div
                  key={i}
                  style={{
                    width: 66,
                    height: h * p,
                    borderRadius: '14px 14px 4px 4px',
                    backgroundColor: i === 3 ? BLUE : '#CBDFFA',
                  }}
                />
              );
            })}
          </div>
        </>
      )}
      renderMorphObject={({ style }) => (
        <div style={{ ...style, backgroundColor: BLUE }} />
      )}
    />
  );
};

/**
 * Demo 04：速度匹配（← MOVE 加速左出 → 01/02/03 卡片同向等速滑入刹停）
 */
const DemoVelocityMatch: React.FC<{ debug?: boolean }> = ({ debug }) => (
  <VelocityMatch
    cutFrame={45}
    mode="translate"
    direction="left"
    beforeDuration={12}
    afterDuration={18}
    beforeDistance={480}
    motionBlurPx={2.5}
    beforeBg="#000000"
    afterBg="#F7F9FC"
    debug={debug}
    renderBefore={({ motionStyle }) => (
      <AbsoluteFill
        style={{
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <div
          style={{
            ...motionStyle,
            color: '#FFFFFF',
            fontFamily: FONT_STACK,
            fontSize: 78,
            fontWeight: 900,
            letterSpacing: -2,
          }}
        >
          ← MOVE
        </div>
      </AbsoluteFill>
    )}
    renderAfter={({ motionStyle, progress }) => (
      <AbsoluteFill
        style={{
          alignItems: 'center',
          justifyContent: 'center',
          gap: 28,
        }}
      >
        <div style={{ ...motionStyle, display: 'flex', gap: 18 }}>
          {['01', '02', '03'].map((num, idx) => (
            <div
              key={num}
              style={{
                width: 170,
                height: 170,
                borderRadius: 24,
                backgroundColor: idx === 1 ? BLUE : '#E8F0FE',
                color: idx === 1 ? '#FFFFFF' : '#1E3A8A',
                display: 'flex',
                alignItems: 'flex-end',
                padding: 20,
                boxSizing: 'border-box',
                fontFamily: FONT_STACK,
                fontSize: 28,
                fontWeight: 800,
              }}
            >
              {num}
            </div>
          ))}
        </div>
        <div
          style={{
            color: '#6B7280',
            fontFamily: FONT_STACK,
            fontSize: 15,
            letterSpacing: 4,
            opacity: interpolate(progress, [0.5, 1], [0, 1], { extrapolateLeft: 'clamp' }),
          }}
        >
          SAME DIRECTION · MATCHED VELOCITY
        </div>
      </AbsoluteFill>
    )}
  />
);

/**
 * Demo 05：遮挡剪辑（中心蓝圆虹膜扩张铺满全屏 → 直接成为新场景纯蓝底）
 */
const DemoOcclusionCut: React.FC<{ debug?: boolean }> = ({ debug }) => (
  <OcclusionCut
    cutFrame={45}
    variant="iris"
    maskColor={BLUE}
    holdMaskAsAfterBg
    beforeBg="#000000"
    coverFrames={16}
    debug={debug}
    renderBefore={() => (
      <AbsoluteFill
        style={{
          alignItems: 'center',
          justifyContent: 'center',
          color: '#FFFFFF',
          fontFamily: FONT_STACK,
        }}
      >
        <div style={{ fontSize: 62, fontWeight: 900, letterSpacing: -1 }}>OPEN THE IRIS</div>
        <div style={{ fontSize: 15, letterSpacing: 4, color: '#6B7280', marginTop: 12 }}>
          THE MASK OWNS THE CUT
        </div>
      </AbsoluteFill>
    )}
    renderAfter={({ progress }) => (
      <AbsoluteFill
        style={{
          alignItems: 'center',
          justifyContent: 'center',
          color: '#FFFFFF',
          fontFamily: FONT_STACK,
          fontSize: 72,
          fontWeight: 900,
          opacity: progress,
          transform: `scale(${0.92 + progress * 0.08})`,
        }}
      >
        NEW SCENE.
      </AbsoluteFill>
    )}
  />
);

/**
 * 5 合 1 完整演示 Composition（共 450 帧 = 15 秒 @ 30fps，1280×720）
 * 可直接在你的 Remotion Root.tsx 中注册预览：
 * <Composition id="AppleTransitionsShowcase" component={AppleTransitionsShowcase} durationInFrames={450} fps={30} width={1280} height={720} />
 */
export const AppleTransitionsShowcase: React.FC<{ debug?: boolean }> = ({ debug = false }) => {
  return (
    <Series>
      <Series.Sequence durationInFrames={90}>
        <DemoMatchCut debug={debug} />
      </Series.Sequence>
      <Series.Sequence durationInFrames={90}>
        <DemoSharedElement debug={debug} />
      </Series.Sequence>
      <Series.Sequence durationInFrames={90}>
        <DemoMorphCut debug={debug} />
      </Series.Sequence>
      <Series.Sequence durationInFrames={90}>
        <DemoVelocityMatch debug={debug} />
      </Series.Sequence>
      <Series.Sequence durationInFrames={90}>
        <DemoOcclusionCut debug={debug} />
      </Series.Sequence>
    </Series>
  );
};
