import { describe, expect, it } from 'vitest';
import {
  analyseResume,
  compareSkills,
  extractExperienceYears,
  validateResume,
  MAX_FILE_SIZE,
} from '../lib/resume';
import { findTerm } from '../lib/skills';
import { SAMPLE_RESUME_TEXT, SAMPLE_TARGET, createSampleAnalysis } from '../data/demo';

const file = { name: 'resume.pdf', size: 1024, pages: 1 };

describe('resume validation', () => {
  it('accepts PDF content with a valid signature', async () => {
    await expect(
      validateResume(new File(['%PDF-1.4\nexample'], 'resume.PDF', { type: 'application/pdf' })),
    ).resolves.toBeUndefined();
  });
  it('accepts DOCX ZIP content', async () => {
    await expect(
      validateResume(new File([new Uint8Array([0x50, 0x4b, 3, 4])], 'resume.docx')),
    ).resolves.toBeUndefined();
  });
  it('rejects other formats', async () => {
    await expect(validateResume(new File(['hello'], 'resume.txt'))).rejects.toThrow('PDF or DOCX');
  });
  it('rejects empty files', async () => {
    await expect(validateResume(new File([], 'resume.pdf'))).rejects.toThrow('empty');
  });
  it('rejects oversized files', async () => {
    await expect(
      validateResume(new File([new Uint8Array(MAX_FILE_SIZE + 1)], 'resume.pdf')),
    ).rejects.toThrow('10 MB');
  });
  it('rejects a renamed non-PDF', async () => {
    await expect(validateResume(new File(['not a PDF'], 'resume.pdf'))).rejects.toThrow(
      'valid PDF',
    );
  });
  it('rejects a renamed non-DOCX', async () => {
    await expect(validateResume(new File(['not a Word document'], 'resume.docx'))).rejects.toThrow(
      'valid DOCX',
    );
  });
});

describe('bounded skill comparison', () => {
  it('does not confuse Java with JavaScript', () => {
    expect(findTerm('JavaScript developer', ['java'])).toBeNull();
    expect(findTerm('React developer', ['react'])).toBe('react');
    expect(findTerm('reactive programming', ['react'])).toBeNull();
  });
  it('supports skill names with punctuation', () => {
    expect(findTerm('C++ and C# developer with .NET', ['c++'])).toBe('c++');
    expect(findTerm('C++ and C# developer with .NET', ['c#'])).toBe('c#');
    expect(findTerm('Working with CI/CD pipelines', ['ci/cd'])).toBe('ci/cd');
  });
  it('derives matched, partial and missing from the actual documents', () => {
    const comparison = compareSkills(
      'React, TypeScript, basic Jest, semantic HTML.',
      'React, TypeScript, automated testing, WCAG, Docker',
    );
    expect(comparison.find((skill) => skill.id === 'react')?.status).toBe('matched');
    expect(comparison.find((skill) => skill.id === 'testing')?.status).toBe('partial');
    expect(comparison.find((skill) => skill.id === 'accessibility')?.status).toBe('partial');
    expect(comparison.find((skill) => skill.id === 'docker')?.status).toBe('missing');
  });
  it('does not invent requirements for unrecognized text', () => {
    expect(
      compareSkills('A customer support professional', 'A fully custom role with unusual terms.'),
    ).toEqual([]);
  });
});

describe('transparent local analysis', () => {
  it('keeps general readiness separate from job matching', () => {
    const analysis = analyseResume(SAMPLE_RESUME_TEXT, file, null);
    expect(analysis.mode).toBe('local');
    expect(analysis.target).toBeNull();
    expect(analysis.comparison).toHaveLength(0);
    expect(analysis.scores.skillMatch).toBeNull();
    expect(analysis.scores.experienceMatch).toBeNull();
    expect(analysis.scores.jobFit).toBeNull();
  });
  it('uses weighted passing checks for readiness', () => {
    const analysis = analyseResume(SAMPLE_RESUME_TEXT, file, SAMPLE_TARGET);
    expect(analysis.checks.reduce((total, check) => total + check.weight, 0)).toBe(100);
    expect(analysis.scores.readiness).toBe(
      analysis.checks.reduce((total, check) => total + (check.passed ? check.weight : 0), 0),
    );
  });
  it('does not infer experience when neither document states years', () => {
    expect(extractExperienceYears('A developer working with React.')).toBeNull();
    expect(
      analyseResume('React skills and projects', file, {
        title: 'Developer',
        company: '',
        text: 'We use React.',
      }).scores.experienceMatch,
    ).toBeNull();
  });
  it('compares explicit years and caps the result at 100', () => {
    expect(extractExperienceYears('4+ years of professional experience')).toBe(4);
    const result = analyseResume(
      'A developer with 8 years of experience building React apps.',
      file,
      { title: 'Developer', company: '', text: '3 years of experience with React.' },
    );
    expect(result.scores.experienceMatch).toBe(100);
  });
  it('keeps scores in a bounded range', () => {
    for (const text of ['', 'React', SAMPLE_RESUME_TEXT, '�'.repeat(1000)]) {
      const result = analyseResume(text, file, SAMPLE_TARGET);
      Object.values(result.scores).forEach((score) => {
        if (score !== null) {
          expect(score).toBeGreaterThanOrEqual(0);
          expect(score).toBeLessThanOrEqual(100);
        }
      });
    }
  });
  it('labels the fixture and keeps its checklist consistent', () => {
    const sample = createSampleAnalysis();
    expect(sample.mode).toBe('sample');
    expect(sample.scores.readiness).toBe(
      sample.checks.reduce((sum, check) => sum + (check.passed ? check.weight : 0), 0),
    );
    expect(sample.scores.skillMatch).toBe(79);
    expect(sample.scores.jobFit).toBe(Math.round(79 * 0.8 + 75 * 0.2));
  });
});
