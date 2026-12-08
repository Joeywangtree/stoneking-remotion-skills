import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { CutDebugOverlay } from './CutDebugOverlay';
import {
  clampInterpolate,
  computeMatchedAfterDistance,
  directionToVector,
  powerEaseIn,
  powerEaseOut,
} from './math';
import type { BaseCutProps, MotionDirection } from './types';

export interface VelocityMatchProps extends Omit<BaseCutProps, 'renderBefore' | 'renderAfter'> {
  /** 速度匹配模式：translate（直线位移穿切）或 rotate（旋转角速度穿切） */
  mode?: 'translate' | 'rotate';
  /** translate 模式下的运动方向（默认 'left'，与原片 ← MOVE 一致） */
  direction?: MotionDirection;
  /** 切点前加速段时长（帧，默认 12） */
  beforeDuration?: number;
  /** 切点后减速段时长（帧，默认 18） */
  afterDuration?: number;
  /**
   * 切点前加速离开的距离（translate 单位 px，默认 480；rotate 单位 deg，默认 45）。
   * 切点后距离默认按导数配平公式自动计算，也可手动覆盖。
   */
  beforeDistance?: number;
  /** 手动覆盖切点后减速进入的距离（不传则自动配平，保证切点瞬时速度严格相等） */
  afterDistance?: number;
  /** 旋转方向（仅 rotate 模式有效：1 顺时针，-1 逆时针，默认 1） */
  rotateDirection?: 1 | -1;
  /** 缓动幂次（默认 3 = cubic，数值越大切点爆发速度越强） */
  easingPower?: number;
  /** 切点附近轻微动态模糊峰值（px，默认 0 不启用，建议 2~4 增强高速感） */
  motionBlurPx?: number;
  /** 渲染切点前场景（可直接把 motionStyle 赋给运动主体） */
  renderBefore: (ctx: {
    motionStyle: React.CSSProperties;
    progress: number;
    frame: number;
  }) => React.ReactNode;
  /** 渲染切点后场景（可直接把 motionStyle 赋给运动主体） */
  renderAfter: (ctx: {
    motionStyle: React.CSSProperties;
    progress: number;
    frame: number;
  }) => React.ReactNode;
}

/**
 * 04 速度匹配（Velocity Match）
 *
 * 核心原则：把运动最快的位置放在切点（`cutFrame`）。
 * 切点前使用 Ease-In 加速离场，切点后使用 Ease-Out 减速进场，
 * 并通过一阶导数配平公式使切点瞬时速度严格相等，两个镜头融为一次连续运动。
 */
export const VelocityMatch: React.FC<VelocityMatchProps> = ({
  cutFrame,
  mode = 'translate',
  direction = 'left',
  beforeDuration = 12,
  afterDuration = 18,
  beforeDistance,
  afterDistance,
  rotateDirection = 1,
  easingPower = 3,
  motionBlurPx = 0,
  beforeBg = '#000000',
  afterBg = '#FFFFFF',
  renderBefore,
  renderAfter,
  debug = false,
  style,
}) => {
  const frame = useCurrentFrame();
  const isBefore = frame < cutFrame;

  const dBefore = beforeDistance ?? (mode === 'translate' ? 480 : 45);
  const dAfter =
    afterDistance ??
    computeMatchedAfterDistance(dBefore, beforeDuration, afterDuration);

  const easeIn = powerEaseIn(easingPower);
  const easeOut = powerEaseOut(easingPower);

  const beforeProgress = clampInterpolate(
    frame,
    [cutFrame - beforeDuration, cutFrame],
    [0, 1],
    easeIn,
  );
  const afterProgress = clampInterpolate(
    frame,
    [cutFrame, cutFrame + afterDuration],
    [0, 1],
    easeOut,
  );

  // 速度峰值在 cutFrame 处，用于可选动态模糊
  const peakFactor = isBefore ? beforeProgress : 1 - afterProgress;
  const blur = motionBlurPx > 0 ? peakFactor * motionBlurPx : 0;

  let motionStyle: React.CSSProperties;
  if (mode === 'translate') {
    const { vx, vy } = directionToVector(direction);
    if (isBefore) {
      const tx = vx * dBefore * beforeProgress;
      const ty = vy * dBefore * beforeProgress;
      motionStyle = {
        transform: `translate3d(${tx}px, ${ty}px, 0)`,
        filter: blur > 0.1 ? `blur(${blur.toFixed(2)}px)` : undefined,
      };
    } else {
      // 后段从反方向 dAfter 处沿同方向滑回 0
      const remaining = 1 - afterProgress;
      const tx = -vx * dAfter * remaining;
      const ty = -vy * dAfter * remaining;
      motionStyle = {
        transform: `translate3d(${tx}px, ${ty}px, 0)`,
        filter: blur > 0.1 ? `blur(${blur.toFixed(2)}px)` : undefined,
      };
    }
  } else {
    // 旋转穿切：前段 0 -> dBefore，后段 dBefore -> dBefore + dAfter（可设为 45 + 45 = 90deg）
    const deg = isBefore
      ? rotateDirection * dBefore * beforeProgress
      : rotateDirection * (dBefore + dAfter * afterProgress);
    motionStyle = {
      transform: `rotate(${deg}deg)`,
      transformOrigin: 'center center',
      filter: blur > 0.1 ? `blur(${blur.toFixed(2)}px)` : undefined,
    };
  }

  return (
    <AbsoluteFill
      style={{
        backgroundColor: isBefore ? beforeBg : afterBg,
        overflow: 'hidden',
        ...style,
      }}
    >
      {isBefore
        ? renderBefore({ motionStyle, progress: beforeProgress, frame })
        : renderAfter({ motionStyle, progress: afterProgress, frame })}

      {debug ? (
        <CutDebugOverlay
          label={`04 VELOCITY (${mode.toUpperCase()})`}
          frame={frame}
          cutFrame={cutFrame}
          extra={`dBefore=${dBefore.toFixed(0)} dAfter=${dAfter.toFixed(0)}`}
        />
      ) : null}
    </AbsoluteFill>
  );
};
