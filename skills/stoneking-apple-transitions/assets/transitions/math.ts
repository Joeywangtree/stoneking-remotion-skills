import { Easing, interpolate, spring } from 'remotion';
import type React from 'react';
import type { CutPhase, MotionDirection, RectBox } from './types';

/** 带双向 clamp 的安全插值 */
export const clampInterpolate = (
  value: number,
  inputRange: readonly number[],
  outputRange: readonly number[],
  easing?: (t: number) => number,
): number => {
  return interpolate(value, inputRange, outputRange, {
    easing,
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
};

/** 苹果发布会默认平滑无回弹弹簧参数 */
export const APPLE_SPRING_SMOOTH = {
  damping: 200,
  stiffness: 180,
  mass: 1,
} as const;

/** 苹果发布会清脆快弹弹簧参数（适合图标/卡片落位） */
export const APPLE_SPRING_SNAPPY = {
  damping: 24,
  stiffness: 260,
  mass: 0.9,
} as const;

/** 计算当前帧处于切点前 / 匹配帧 / 切点后哪个阶段 */
export const getCutPhase = (frame: number, cutFrame: number, matchTolerance = 1): CutPhase => {
  if (Math.abs(frame - cutFrame) <= matchTolerance) {
    return 'match';
  }
  return frame < cutFrame ? 'before' : 'after';
};

/**
 * 线性/缓动插值两个 RectBox，确保位置、尺度、圆角、旋转、透明度连续衔接
 */
export const interpolateRect = (from: RectBox, to: RectBox, progress: number): Required<RectBox> => {
  const p = Math.max(0, Math.min(1, progress));
  const lerp = (a: number, b: number) => a + (b - a) * p;
  return {
    x: lerp(from.x, to.x),
    y: lerp(from.y, to.y),
    width: lerp(from.width, to.width),
    height: lerp(from.height, to.height),
    borderRadius: lerp(from.borderRadius ?? 0, to.borderRadius ?? 0),
    rotation: lerp(from.rotation ?? 0, to.rotation ?? 0),
    scale: lerp(from.scale ?? 1, to.scale ?? 1),
    opacity: lerp(from.opacity ?? 1, to.opacity ?? 1),
  };
};

/**
 * 将 RectBox 转换为以中心点定位的 CSS 样式，避免宽高变化时发生左上角漂移
 */
export const rectToCenteredStyle = (rect: Required<RectBox>): React.CSSProperties => ({
  position: 'absolute',
  left: rect.x,
  top: rect.y,
  width: rect.width,
  height: rect.height,
  borderRadius: rect.borderRadius,
  opacity: rect.opacity,
  transform: `translate(-50%, -50%) rotate(${rect.rotation}deg) scale(${rect.scale})`,
  transformOrigin: 'center center',
});

/**
 * 速度匹配（Velocity Match）导数配平工具：
 *
 * 设切点前使用 Ease-In 幂函数 f(t) = t^k，在 t=1（切点）处瞬时速度为 v_out = k * D_before / T_before；
 * 设切点后使用 Ease-Out 幂函数 g(t) = 1 - (1 - t)^k，在 t=0（切点）处瞬时速度为 v_in = k * D_after / T_after。
 *
 * 令 v_out === v_in，即可保证切点处速度严格连续：
 *   D_after = D_before * (T_after / T_before)
 */
export const computeMatchedAfterDistance = (
  beforeDistance: number,
  beforeDuration: number,
  afterDuration: number,
): number => {
  if (beforeDuration <= 0) return beforeDistance;
  return (beforeDistance * afterDuration) / beforeDuration;
};

/** 生成幂次加速 / 减速缓动函数（默认三次方 cubic，最贴近 Apple Keynote 动感） */
export const powerEaseIn = (power = 3) => Easing.in((t) => Math.pow(t, power));
export const powerEaseOut = (power = 3) => Easing.out((t) => Math.pow(t, power));

/** 方向转单位向量 */
export const directionToVector = (dir: MotionDirection): { vx: number; vy: number } => {
  switch (dir) {
    case 'left':
      return { vx: -1, vy: 0 };
    case 'right':
      return { vx: 1, vy: 0 };
    case 'up':
      return { vx: 0, vy: -1 };
    case 'down':
      return { vx: 0, vy: 1 };
  }
};

/** 便捷的无回弹弹簧进度 [0, 1] */
export const smoothSpring = (
  frame: number,
  fps: number,
  startFrame: number,
  durationInFrames?: number,
): number => {
  return spring({
    frame: Math.max(0, frame - startFrame),
    fps,
    config: APPLE_SPRING_SMOOTH,
    durationInFrames,
  });
};
