import type React from 'react';

/**
 * 统一的 2D 几何盒定义（用于匹配剪辑、共享元素、形态变换的像素级对齐）
 * 所有坐标均以画布左上角为原点（单位 px），或配合 center=true 以中心点定位。
 */
export interface RectBox {
  /** 元素中心点 X 或左上角 X（px） */
  x: number;
  /** 元素中心点 Y 或左上角 Y（px） */
  y: number;
  /** 宽度（px） */
  width: number;
  /** 高度（px） */
  height: number;
  /** 圆角半径（px），圆形可传 Math.min(width, height) / 2 */
  borderRadius?: number;
  /** 旋转角度（deg） */
  rotation?: number;
  /** 缩放倍率（默认 1） */
  scale?: number;
  /** 透明度（默认 1） */
  opacity?: number;
}

/** 转场三状态模型：切点前 / 匹配帧 / 切点后 */
export type CutPhase = 'before' | 'match' | 'after';

/** 公共切点配置 */
export interface BaseCutProps {
  /** 唯一切点帧号（对应原片核心思路：const CUT = 60） */
  cutFrame: number;
  /** 切点前场景渲染函数，接收归一化的离场进度 [0, 1] 与当前局部帧 */
  renderBefore: (ctx: { progress: number; frame: number; cutFrame: number }) => React.ReactNode;
  /** 切点后场景渲染函数，接收归一化的进场进度 [0, 1] 与当前局部帧 */
  renderAfter: (ctx: { progress: number; frame: number; cutFrame: number }) => React.ReactNode;
  /** 切点前背景色（默认纯黑 #000000） */
  beforeBg?: string;
  /** 切点后背景色（默认纯白 #FFFFFF） */
  afterBg?: string;
  /** 是否显示调试 HUD（展示当前阶段与切点帧号，方便 Remotion Studio 逐帧对齐） */
  debug?: boolean;
  /** 容器额外样式 */
  style?: React.CSSProperties;
}

/** 运动方向（用于速度匹配与遮挡横扫） */
export type MotionDirection = 'left' | 'right' | 'up' | 'down';
