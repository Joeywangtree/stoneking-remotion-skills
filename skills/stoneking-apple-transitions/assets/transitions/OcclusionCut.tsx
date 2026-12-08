import React from 'react';
import { AbsoluteFill, Easing, useCurrentFrame, useVideoConfig } from 'remotion';
import { CutDebugOverlay } from './CutDebugOverlay';
import { clampInterpolate } from './math';
import type { BaseCutProps, MotionDirection } from './types';

export type OcclusionVariant = 'wipe' | 'iris' | 'shutter';

export interface OcclusionCutProps extends BaseCutProps {
  /**
   * 遮挡形态：
   * - `wipe`：大椭圆/色块从一侧横扫全屏，遮挡期间切换底层场景（对应原片 05A）
   * - `iris`：中心圆形遮罩高速扩张吞噬全屏，直接过渡到新场景（对应原片 05B）
   * - `shutter`：圆角卡片/色块全屏滑过覆盖
   */
  variant?: OcclusionVariant;
  /** 遮罩主色（默认苹果电光蓝 #0A7BFF） */
  maskColor?: string;
  /** wipe / shutter 的扫过方向（默认 'right'，即从左向右扫） */
  direction?: MotionDirection;
  /** 遮罩从开始进场到切点全遮挡的帧数（默认 14） */
  coverFrames?: number;
  /** 遮罩在切点后撤出揭示新场景的帧数（默认 14；iris 模式若 holdMaskAsAfterBg=true 则无需撤出） */
  revealFrames?: number;
  /** iris 模式专属：遮罩扩张满屏后是否直接作为新场景底色保留（对应原片 05B） */
  holdMaskAsAfterBg?: boolean;
  /** iris 模式起始圆心坐标（默认画布中心） */
  irisOrigin?: { x: number; y: number };
  /** iris 模式起始圆直径（px，默认 44） */
  irisStartSize?: number;
}

/**
 * 05 遮挡剪辑（Mask / Occlusion Cut）
 *
 * 核心原则：用色块、卡片或圆形遮罩覆盖整个画面，在全遮挡瞬间（`cutFrame`）切换场景。
 * 观众看到的是一次自然的物理揭示（Reveal），而非生硬的剪辑切点。
 */
export const OcclusionCut: React.FC<OcclusionCutProps> = ({
  cutFrame,
  variant = 'wipe',
  maskColor = '#0A7BFF',
  direction = 'right',
  coverFrames = 14,
  revealFrames = 14,
  holdMaskAsAfterBg = false,
  irisOrigin,
  irisStartSize = 44,
  beforeBg = '#000000',
  afterBg = '#FFFFFF',
  renderBefore,
  renderAfter,
  debug = false,
  style,
}) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const isBefore = frame < cutFrame;

  const start = cutFrame - coverFrames;
  const end = cutFrame + revealFrames;

  const beforeProgress = clampInterpolate(frame, [start, cutFrame], [0, 1], Easing.in(Easing.cubic));
  const afterProgress = clampInterpolate(frame, [cutFrame, end], [0, 1], Easing.out(Easing.cubic));

  const effectiveAfterBg = variant === 'iris' && holdMaskAsAfterBg ? maskColor : afterBg;

  const renderMask = () => {
    if (frame < start) return null;

    if (variant === 'iris') {
      const cx = irisOrigin?.x ?? width / 2;
      const cy = irisOrigin?.y ?? height / 2;
      const maxDiameter = Math.hypot(width, height) * 1.15;

      if (holdMaskAsAfterBg) {
        // 扩张到 cutFrame 恰好铺满全屏，切点后直接由 effectiveAfterBg 接管
        if (!isBefore) return null;
        const size = clampInterpolate(
          frame,
          [start, cutFrame],
          [irisStartSize, maxDiameter],
          Easing.in(Easing.cubic),
        );
        return (
          <div
            style={{
              position: 'absolute',
              left: cx,
              top: cy,
              width: size,
              height: size,
              borderRadius: '50%',
              backgroundColor: maskColor,
              transform: 'translate(-50%, -50%)',
              pointerEvents: 'none',
              zIndex: 50,
            }}
          />
        );
      }

      // 扩张覆盖后收缩消失，揭示新场景
      if (frame > end) return null;
      const size = isBefore
        ? clampInterpolate(frame, [start, cutFrame], [irisStartSize, maxDiameter], Easing.in(Easing.cubic))
        : clampInterpolate(frame, [cutFrame, end], [maxDiameter, 0], Easing.out(Easing.cubic));
      return (
        <div
          style={{
            position: 'absolute',
            left: cx,
            top: cy,
            width: size,
            height: size,
            borderRadius: '50%',
            backgroundColor: maskColor,
            transform: 'translate(-50%, -50%)',
            pointerEvents: 'none',
            zIndex: 50,
          }}
        />
      );
    }

    // wipe（大椭圆横扫）或 shutter（圆角色块快门）
    if (frame > end) return null;
    const totalProgress = clampInterpolate(frame, [start, end], [0, 1], Easing.inOut(Easing.cubic));
    const isHorizontal = direction === 'left' || direction === 'right';
    const sign = direction === 'right' || direction === 'down' ? 1 : -1;

    const spanW = isHorizontal ? width * 1.45 : width * 1.2;
    const spanH = isHorizontal ? height * 1.35 : height * 1.45;
    const travel = (isHorizontal ? width : height) * 1.35;
    const offset = sign * (totalProgress * 2 - 1) * travel;

    const tx = isHorizontal ? offset : 0;
    const ty = isHorizontal ? 0 : offset;

    return (
      <div
        style={{
          position: 'absolute',
          left: '50%',
          top: '50%',
          width: spanW,
          height: spanH,
          borderRadius: variant === 'wipe' ? '50%' : 48,
          backgroundColor: maskColor,
          transform: `translate(-50%, -50%) translate3d(${tx}px, ${ty}px, 0)`,
          pointerEvents: 'none',
          zIndex: 50,
        }}
      />
    );
  };

  return (
    <AbsoluteFill
      style={{
        backgroundColor: isBefore ? beforeBg : effectiveAfterBg,
        overflow: 'hidden',
        ...style,
      }}
    >
      {isBefore
        ? renderBefore({ progress: beforeProgress, frame, cutFrame })
        : renderAfter({ progress: afterProgress, frame, cutFrame })}

      {renderMask()}

      {debug ? (
        <CutDebugOverlay
          label={`05 OCCLUSION (${variant.toUpperCase()})`}
          frame={frame}
          cutFrame={cutFrame}
        />
      ) : null}
    </AbsoluteFill>
  );
};
