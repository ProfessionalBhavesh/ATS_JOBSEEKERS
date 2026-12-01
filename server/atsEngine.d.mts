import type { Analysis } from '../src/types';

export function computeTfIdfCosineSimilarity(resumeText: string, jobText: string): number;
export function extractExperienceYears(text: string): number | null;
export function analyzeResumeNLP(
  text: string,
  file?: { name?: string; size?: number; pages?: number; words?: number },
  target?: { title: string; company: string; text: string } | null,
): Analysis;
