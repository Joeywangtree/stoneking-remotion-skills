import React from 'react';
import { AbsoluteFill, Easing, useCurrentFrame } from 'remotion';
import { CutDebugOverlay } from './CutDebugOverlay';
import { clampInterpolate, interpolateRect, rectToCenteredStyle } from './math';
import type { BaseCutProps, RectBox } from './types';

export interface MatchCutProps extends BaseCutProps {
  /** 切点前的锚点初始几何盒 */
  fromBox: RectBox;
  /** 匹配帧（frame === cutFrame）的精确共享几何盒 —— 前后场景在此完全重合 */
  matchBox: RectBox;
  /** 切点后锚点最终几何盒（可选，不传则保持在 matchBox） */
  toBox?: RectBox;
  /** 切点前收敛到 matchBox 所需的帧数（默认 16 帧） */
  convergeFrames?: number;
  /** 切点后从 matchBox 展开到 toBox 所需的帧数（默认 18 帧） */
  expandFrames?: number;
  /** 渲染切点前的锚点主体（例如蓝色字母 O、蓝色卡片底框） */
  renderBeforeAnchor: (ctx: {
    rect: Required<RectBox>;
    style: React.CSSProperties;
    progress: number;
  }) => React.ReactNode;
  /** 渲染切点后的锚点主体（例如扩张的蓝圆、同位 Matched Card） */
  renderAfterAnchor: (ctx: {
    rect: Required<RectBox>;
    style: React.CSSProperties;
    progress: number;
  }) => React.ReactNode;
}

/**
 * 01 匹配剪辑（Match Cut）
 *
 * 核心原则：让切点前后的主体在位置、轮廓和大小上于 `cutFrame` 完全一致。
 * 切点前次要元素先退场、锚点收敛至 `matchBox`；`cutFrame` 瞬间硬切背景与新主体，大脑将其识别为同一物体。
 */
export const MatchCut: React.FC<MatchCutProps> = ({
  cutFrame,
  fromBox,
  matchBox,
  toBox,
  convergeFrames = 16,
  expandFrames = 18,
  beforeBg = '#000000',
  afterBg = '#FFFFFF',
  renderBefore,
  renderAfter,
  renderBeforeAnchor,
  renderAfterAnchor,
  debug = false,
  style,
}) => {
  const frame = useCurrentFrame();
  const isBefore = frame < cutFrame;

  const beforeProgress = clampInterpolate(
    frame,
    [cutFrame - convergeFrames, cutFrame],
    [0, 1],
    Easing.inOut(Easing.cubic),
  );

  const afterProgress = clampInterpolate(
    frame,
    [cutFrame, cutFrame + expandFrames],
    [0, 1],
    Easing.out(Easing.cubic),
  );

  const currentRect = isBefore
    ? interpolateRect(fromBox, matchBox, beforeProgress)
    : interpolateRect(matchBox, toBox ?? matchBox, afterProgress);

  const anchorStyle = rectToCenteredStyle(currentRect);

  return (
    <AbsoluteFill
      style={{
        backgroundColor: isBefore ? beforeBg : afterBg,
        overflow: 'hidden',
        ...style,
      }}
    >
      {isBefore
        ? renderBefore({ progress: beforeProgress, frame, cutFrame })
        : renderAfter({ progress: afterProgress, frame, cutFrame })}

      {isBefore
        ? renderBeforeAnchor({ rect: currentRect, style: anchorStyle, progress: beforeProgress })
        : renderAfterAnchor({ rect: currentRect, style: anchorStyle, progress: afterProgress })}

      {debug ? (
        <CutDebugOverlay
          label="01 MATCH CUT"
          frame={frame}
          cutFrame={cutFrame}
          guideBox={matchBox}
        />
      ) : null}
    </AbsoluteFill>
  );
};
