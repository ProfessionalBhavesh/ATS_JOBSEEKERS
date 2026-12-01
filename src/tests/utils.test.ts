import { describe, expect, it } from 'vitest';
import { formatBytes, safeExternalUrl, skillDistribution, weightedSkillMatch } from '../lib/utils';
import type { SkillComparison, SkillStatus } from '../types';

function comparisons(statuses: SkillStatus[]): SkillComparison[] {
  return statuses.map((status, index) => ({
    id: String(index),
    required: 'React',
    existing: null,
    status,
    category: 'Development',
    detail: '',
  }));
}

describe('skill distribution', () => {
  it('has an honest zero state', () => {
    const distribution = skillDistribution([]);
    expect(distribution.total).toBe(0);
    expect(distribution.entries.every((entry) => entry.percent === 0)).toBe(true);
    expect(weightedSkillMatch([])).toBeNull();
  });
  it('always allocates exactly 100 percentage points', () => {
    for (let matched = 0; matched < 12; matched++)
      for (let partial = 0; partial < 5; partial++)
        for (let missing = 0; missing < 4; missing++) {
          if (!matched && !partial && !missing) continue;
          const data = comparisons([
            ...Array(matched).fill('matched'),
            ...Array(partial).fill('partial'),
            ...Array(missing).fill('missing'),
          ]);
          const result = skillDistribution(data);
          expect(result.entries.reduce((sum, item) => sum + item.percent, 0)).toBe(100);
          expect(result.entries.reduce((sum, item) => sum + item.count, 0)).toBe(data.length);
        }
  });
  it('gives partial matches half credit, not full credit', () => {
    expect(weightedSkillMatch(comparisons(['matched', 'partial', 'missing', 'matched']))).toBe(63);
  });
});

describe('external links', () => {
  it('only permits HTTPS external links', () => {
    expect(safeExternalUrl('https://example.com/jobs/1')).toBe('https://example.com/jobs/1');
    expect(safeExternalUrl('http://example.com')).toBeNull();
    expect(safeExternalUrl('javascript:alert(1)')).toBeNull();
    expect(safeExternalUrl('//example.com')).toBeNull();
    expect(safeExternalUrl(null)).toBeNull();
  });
  it('uses a bounded host allowlist when supplied', () => {
    expect(
      safeExternalUrl('https://www.youtube.com/watch?v=real', ['youtube.com', 'youtu.be']),
    ).not.toBeNull();
    expect(safeExternalUrl('https://youtube.com.example.com/watch', ['youtube.com'])).toBeNull();
    expect(safeExternalUrl('https://example.com', ['github.com'])).toBeNull();
  });
});

describe('file sizes', () => {
  it('formats actual bytes', () => {
    expect(formatBytes(512)).toBe('512 B');
    expect(formatBytes(2048)).toBe('2 KB');
    expect(formatBytes(1572864)).toBe('1.5 MB');
  });
});
