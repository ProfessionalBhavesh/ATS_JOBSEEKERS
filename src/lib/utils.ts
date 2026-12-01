import type { Analysis, SkillComparison } from '../types';

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function cn(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(' ');
}

export function errorMessage(
  error: unknown,
  fallback = 'Something went wrong. Please try again.',
): string {
  return error instanceof Error ? error.message : fallback;
}

export function skillDistribution(comparison: SkillComparison[]) {
  const counts = { matched: 0, partial: 0, missing: 0 };
  comparison.forEach((skill) => counts[skill.status]++);
  const total = comparison.length;
  const entries = (['matched', 'partial', 'missing'] as const).map((key) => {
    const exact = total ? (counts[key] / total) * 100 : 0;
    return { key, count: counts[key], percent: Math.floor(exact), remainder: exact % 1 };
  });
  let remaining = total ? 100 - entries.reduce((sum, entry) => sum + entry.percent, 0) : 0;
  [...entries]
    .sort((a, b) => b.remainder - a.remainder)
    .forEach((entry) => {
      if (remaining > 0) {
        entry.percent++;
        remaining--;
      }
    });
  return { total, entries };
}

export function weightedSkillMatch(comparison: SkillComparison[]): number | null {
  if (!comparison.length) return null;
  return Math.round(
    (comparison.reduce(
      (sum, skill) => sum + (skill.status === 'matched' ? 1 : skill.status === 'partial' ? 0.5 : 0),
      0,
    ) /
      comparison.length) *
      100,
  );
}

export function safeExternalUrl(value: string | null | undefined, hosts?: string[]): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:') return null;
    if (hosts && !hosts.some((host) => url.hostname === host || url.hostname.endsWith(`.${host}`)))
      return null;
    return url.href;
  } catch {
    return null;
  }
}

export function downloadReport(analysis: Analysis): void {
  const lines = [
    'ATS BUDDY — RESUME INSIGHTS',
    analysis.mode === 'sample'
      ? 'SAMPLE REPORT — illustrative data, not an assessment of your resume.'
      : 'LOCAL REPORT — transparent, text-based heuristic checks.',
    `Generated: ${new Date(analysis.createdAt).toLocaleString()}`,
    `Resume: ${analysis.resume.name}`,
    `Target: ${analysis.target ? `${analysis.target.title || 'Untitled role'}${analysis.target.company ? ` at ${analysis.target.company}` : ''}` : 'General ATS readiness (no target job)'}`,
    '',
    'These are indicative checks, not a score from any ATS platform or a prediction of hiring outcomes.',
    '',
    ...Object.entries(analysis.scores).map(
      ([key, value]) => `${key}: ${value === null ? 'Not assessed' : `${value}/100`}`,
    ),
    '',
    'RESUME CHECKS',
    ...analysis.checks.map(
      (check) => `${check.passed ? 'PASS' : 'REVIEW'}: ${check.label} — ${check.description}`,
    ),
    '',
    'SKILL ALIGNMENT (keyword-based; not a measure of proficiency)',
    ...analysis.comparison.map((skill) => `${skill.required}: ${skill.status} — ${skill.detail}`),
    '',
    'RECOMMENDATIONS',
    ...analysis.recommendations.map(
      (item, index) => `${index + 1}. ${item.title}\n${item.description}\n${item.detail}`,
    ),
  ];
  const url = URL.createObjectURL(
    new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' }),
  );
  const link = document.createElement('a');
  link.href = url;
  link.download = `ats-buddy-${analysis.mode === 'sample' ? 'sample-' : ''}report.txt`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function scoreTierClass(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '';
  if (value >= 75) return 'score-high';
  if (value >= 50) return 'score-mid';
  return 'score-low';
}
