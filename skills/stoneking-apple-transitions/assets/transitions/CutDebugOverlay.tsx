import React from 'react';
import { getCutPhase } from './math';
import type { RectBox } from './types';

interface CutDebugOverlayProps {
  label: string;
  frame: number;
  cutFrame: number;
  guideBox?: RectBox;
  extra?: string;
}

/**
 * 可选调试浮层：在 Remotion Studio 中辅助核对「切点前 / 匹配帧 / 切点后」与锚点框位置
 */
export const CutDebugOverlay: React.FC<CutDebugOverlayProps> = ({
  label,
  frame,
  cutFrame,
  guideBox,
  extra,
}) => {
  const phase = getCutPhase(frame, cutFrame, 1);
  const badgeColor =
    phase === 'match' ? '#FF3B30' : phase === 'before' ? '#0A7BFF' : '#34C759';

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        zIndex: 9999,
      }}
    >
      {guideBox ? (
        <div
          style={{
            position: 'absolute',
            left: guideBox.x,
            top: guideBox.y,
            width: guideBox.width,
            height: guideBox.height,
            borderRadius: guideBox.borderRadius ?? 0,
            transform: 'translate(-50%, -50%)',
            border: '2px dashed #FFCC00',
            boxSizing: 'border-box',
          }}
        />
      ) : null}
      <div
        style={{
          position: 'absolute',
          top: 16,
          right: 16,
          padding: '6px 12px',
          borderRadius: 8,
          backgroundColor: 'rgba(10, 12, 16, 0.86)',
          border: `1px solid ${badgeColor}`,
          color: '#FFFFFF',
          fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
          fontSize: 13,
          display: 'flex',
          alignItems: 'center',
          gap: 10,
        }}
      >
        <span
          style={{
            width: 8,
            height: 8,
            borderRadius: 999,
            backgroundColor: badgeColor,
            display: 'inline-block',
          }}
        />
        <span>{label}</span>
        <span>
          f={frame} / CUT={cutFrame}
        </span>
        <span style={{ color: badgeColor, fontWeight: 700 }}>{phase.toUpperCase()}</span>
        {extra ? <span style={{ color: '#9CA3AF' }}>{extra}</span> : null}
      </div>
    </div>
  );
};
