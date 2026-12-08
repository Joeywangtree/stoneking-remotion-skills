import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { CutDebugOverlay } from './CutDebugOverlay';
import {
  clampInterpolate,
  interpolateRect,
  rectToCenteredStyle,
  smoothSpring,
} from './math';
import type { BaseCutProps, RectBox } from './types';

export interface SharedElementItem {
  /** 唯一标识 */
  id: string;
  /** 切点前布局盒 */
  from: RectBox;
  /** 切点后布局盒 */
  to: RectBox;
  /** 可选错峰延迟帧数（多元素如 4 圆点变网格时可用） */
  delayFrames?: number;
  /** 渲染常驻共享元素（全程不卸载、不做淡出淡入） */
  render: (ctx: {
    rect: Required<RectBox>;
    style: React.CSSProperties;
    progress: number;
    isAfterCut: boolean;
  }) => React.ReactNode;
}

export interface SharedElementTransitionProps extends BaseCutProps {
  /** 跨切点持续存在的一个或多个共享元素（如单字 "FAST" 或 4 枚彩色圆点） */
  items: SharedElementItem[];
  /** 共享元素开始移动的提前帧数（默认在 cutFrame 前 8 帧启动位移，到 cutFrame 切背景） */
  leadFrames?: number;
  /** 共享元素完成落位的弹簧时长（帧，默认 24 帧） */
  transitionFrames?: number;
}

/**
 * 02 共享元素转场（Shared Element Transition）
 *
 * 核心原则：重点不是淡入淡出，而是让主体看起来从未消失。
 * 共享元素提升到父级常驻渲染，不随切点销毁重建，仅改变背景与周围布局。
 */
export const SharedElementTransition: React.FC<SharedElementTransitionProps> = ({
  cutFrame,
  items,
  leadFrames = 8,
  transitionFrames = 24,
  beforeBg = '#000000',
  afterBg = '#0A3D8F',
  renderBefore,
  renderAfter,
  debug = false,
  style,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const isBefore = frame < cutFrame;

  const moveStart = cutFrame - leadFrames;
  const beforeOutProgress = clampInterpolate(frame, [moveStart, cutFrame], [0, 1]);
  const afterInProgress = smoothSpring(frame, fps, cutFrame, transitionFrames);

  return (
    <AbsoluteFill
      style={{
        backgroundColor: isBefore ? beforeBg : afterBg,
        overflow: 'hidden',
        ...style,
      }}
    >
      {/* 周边环境层：仅在切点替换，不影响共享主体 */}
      {isBefore
        ? renderBefore({ progress: beforeOutProgress, frame, cutFrame })
        : renderAfter({ progress: afterInProgress, frame, cutFrame })}

      {/* 父级常驻共享层：跨 cutFrame 持续存在，永不闪烁 */}
      {items.map((item) => {
        const p = smoothSpring(
          frame,
          fps,
          moveStart + (item.delayFrames ?? 0),
          transitionFrames,
        );
        const rect = interpolateRect(item.from, item.to, p);
        const itemStyle = rectToCenteredStyle(rect);
        return (
          <React.Fragment key={item.id}>
            {item.render({
              rect,
              style: itemStyle,
              progress: p,
              isAfterCut: !isBefore,
            })}
          </React.Fragment>
        );
      })}

      {debug ? (
        <CutDebugOverlay
          label="02 SHARED ELEMENT"
          frame={frame}
          cutFrame={cutFrame}
          extra={`items=${items.length}`}
        />
      ) : null}
    </AbsoluteFill>
  );
};
