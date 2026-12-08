import React from 'react';
import { AbsoluteFill, Easing, useCurrentFrame } from 'remotion';
import { CutDebugOverlay } from './CutDebugOverlay';
import { clampInterpolate, interpolateRect, rectToCenteredStyle } from './math';
import type { BaseCutProps, RectBox } from './types';

export interface MorphCutProps extends BaseCutProps {
  /** 形变起始形态（如字母 O 圆点、文字底部蓝色下划线） */
  fromShape: RectBox;
  /** 形变目标形态（如圆角方形 App 图标、柱状图水平 X 轴） */
  toShape: RectBox;
  /** 形变在切点前启动的帧数（默认 12 帧） */
  beforeMorphFrames?: number;
  /** 形变在切点后收尾的帧数（默认 12 帧） */
  afterMorphFrames?: number;
  /** 渲染跨切点连续形变的主体元素 */
  renderMorphObject: (ctx: {
    rect: Required<RectBox>;
    style: React.CSSProperties;
    /** 全程形变进度 [0, 1]（0.5 附近恰好跨过 cutFrame） */
    morphProgress: number;
    /** 切点后新细节（如图标内白环、坐标轴刻度）的浮现进度 [0, 1] */
    detailProgress: number;
    isAfterCut: boolean;
  }) => React.ReactNode;
}

/**
 * 03 形态变换（Morph Cut）
 *
 * 核心原则：两个对象不必相同，但形态变化必须合理、连贯。
 * 典型三拍：切点前淡出干扰字 → 锚点几何体跨越切点连续形变（圆→圆角方 / 短线→长轴）→ 切点后生长新细节。
 */
export const MorphCut: React.FC<MorphCutProps> = ({
  cutFrame,
  fromShape,
  toShape,
  beforeMorphFrames = 12,
  afterMorphFrames = 12,
  beforeBg = '#000000',
  afterBg = '#FFFFFF',
  renderBefore,
  renderAfter,
  renderMorphObject,
  debug = false,
  style,
}) => {
  const frame = useCurrentFrame();
  const isBefore = frame < cutFrame;

  const morphStart = cutFrame - beforeMorphFrames;
  const morphEnd = cutFrame + afterMorphFrames;

  const morphProgress = clampInterpolate(
    frame,
    [morphStart, morphEnd],
    [0, 1],
    Easing.inOut(Easing.cubic),
  );

  const beforeProgress = clampInterpolate(
    frame,
    [morphStart - 4, cutFrame],
    [0, 1],
    Easing.out(Easing.quad),
  );

  const afterProgress = clampInterpolate(
    frame,
    [cutFrame, morphEnd + 10],
    [0, 1],
    Easing.out(Easing.cubic),
  );

  const detailProgress = clampInterpolate(
    frame,
    [cutFrame + Math.round(afterMorphFrames * 0.4), morphEnd + 8],
    [0, 1],
    Easing.out(Easing.cubic),
  );

  const currentRect = interpolateRect(fromShape, toShape, morphProgress);
  const morphStyle = rectToCenteredStyle(currentRect);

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

      {renderMorphObject({
        rect: currentRect,
        style: morphStyle,
        morphProgress,
        detailProgress,
        isAfterCut: !isBefore,
      })}

      {debug ? (
        <CutDebugOverlay
          label="03 MORPH CUT"
          frame={frame}
          cutFrame={cutFrame}
          guideBox={toShape}
          extra={`morph=${(morphProgress * 100).toFixed(0)}%`}
        />
      ) : null}
    </AbsoluteFill>
  );
};
