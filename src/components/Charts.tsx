import type { ReactNode } from 'react';
import type { SkillComparison } from '../types';
import { scoreTierClass, skillDistribution } from '../lib/utils';

export function ScoreRing({
  value,
  size = 124,
  label,
  children,
  className = '',
}: {
  value: number;
  size?: number;
  label: string;
  children?: ReactNode;
  className?: string;
}) {
  const safeValue = Math.max(0, Math.min(100, value));
  const tier = scoreTierClass(safeValue);
  return (
    <div className={`score-ring ${tier} ${className}`.trim()} style={{ width: size, height: size }}>
      <svg viewBox="0 0 112 112" role="img" aria-label={`${label}: ${value} out of 100`}>
        <circle className="ring-track" cx="56" cy="56" r="48" strokeWidth="6.5" fill="none" />
        <circle
          className="ring-value"
          cx="56"
          cy="56"
          r="48"
          strokeWidth="6.5"
          fill="none"
          pathLength="100"
          strokeDasharray={`${safeValue} 100`}
          strokeLinecap="round"
          transform="rotate(-90 56 56)"
        />
      </svg>
      <div className="ring-center" aria-hidden="true">
        {children || (
          <>
            <strong>{value}</strong>
            <span>/ 100</span>
          </>
        )}
      </div>
    </div>
  );
}

export function SkillDonut({ comparison }: { comparison: SkillComparison[] }) {
  const distribution = skillDistribution(comparison);
  let offset = 0;
  return (
    <div className="skill-donut">
      <svg
        viewBox="0 0 140 140"
        role="img"
        aria-label={distribution.entries
          .map((entry) => `${entry.key}: ${entry.percent}%`)
          .join(', ')}
      >
        <circle cx="70" cy="70" r="55" fill="none" stroke="var(--surface-muted)" strokeWidth="14" />
        {distribution.entries.map((entry) => {
          const start = offset;
          offset += entry.percent;
          return entry.percent > 0 ? (
            <circle
              key={entry.key}
              className={`donut-${entry.key}`}
              cx="70"
              cy="70"
              r="55"
              fill="none"
              strokeWidth="14"
              pathLength="100"
              strokeDasharray={`${Math.max(0, entry.percent - 1.3)} ${100 - Math.max(0, entry.percent - 1.3)}`}
              strokeDashoffset={-start}
              transform="rotate(-90 70 70)"
            />
          ) : null;
        })}
      </svg>
      <div className="donut-center">
        <strong>{distribution.total}</strong>
        <span>requirements</span>
      </div>
    </div>
  );
}
