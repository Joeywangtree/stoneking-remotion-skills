// 5 种苹果发布会无痕转场 Remotion 通用组件库
export { MatchCut } from './MatchCut';
export type { MatchCutProps } from './MatchCut';

export { SharedElementTransition } from './SharedElementTransition';
export type {
  SharedElementItem,
  SharedElementTransitionProps,
} from './SharedElementTransition';

export { MorphCut } from './MorphCut';
export type { MorphCutProps } from './MorphCut';

export { VelocityMatch } from './VelocityMatch';
export type { VelocityMatchProps } from './VelocityMatch';

export { OcclusionCut } from './OcclusionCut';
export type { OcclusionCutProps, OcclusionVariant } from './OcclusionCut';

export { CutDebugOverlay } from './CutDebugOverlay';

export {
  APPLE_SPRING_SMOOTH,
  APPLE_SPRING_SNAPPY,
  clampInterpolate,
  computeMatchedAfterDistance,
  directionToVector,
  getCutPhase,
  interpolateRect,
  powerEaseIn,
  powerEaseOut,
  rectToCenteredStyle,
  smoothSpring,
} from './math';

export type { BaseCutProps, CutPhase, MotionDirection, RectBox } from './types';
