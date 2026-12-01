import { describe, expect, it } from 'vitest';
import {
  analyzeResumeNLP,
  computeTfIdfCosineSimilarity,
  extractExperienceYears,
} from '../../server/atsEngine.mjs';

const SAMPLE_RESUME = `
Jane Doe
jane.doe@example.com | (555) 123-4567

Summary
Full-stack developer with 4 years of experience building scalable web applications.

Skills
React, TypeScript, Node.js, PostgreSQL, Docker, Git, REST APIs

Experience
Software Engineer (2022 - Present)
- Built React and TypeScript dashboards serving 50,000+ users.
- Reduced API latency by 35% using Node.js and PostgreSQL indexing.

Education
B.Tech in Computer Science

Projects
AI Resume Analyzer using Python and NLP.
`;

const SAMPLE_JD = {
  title: 'Senior Frontend Developer',
  company: 'Acme Tech',
  text: 'We are looking for a Frontend Developer with 3+ years of experience in React, TypeScript, GraphQL, and Docker. Familiarity with CI/CD and automated testing is a plus.',
};

describe('Deterministic NLP ATS Engine', () => {
  it('computes higher TF-IDF cosine similarity for matching domain text', () => {
    const high = computeTfIdfCosineSimilarity(SAMPLE_RESUME, SAMPLE_JD.text);
    const low = computeTfIdfCosineSimilarity(
      SAMPLE_RESUME,
      'Looking for an executive chef specializing in pastry arts and commercial kitchen inventory.',
    );
    expect(high).toBeGreaterThan(low);
    expect(high).toBeGreaterThan(0);
  });

  it('extracts experience years from explicit phrasing and date ranges', () => {
    expect(extractExperienceYears('4 years of experience in software')).toBe(4);
    expect(extractExperienceYears('Worked from 2020 - 2024 as developer')).toBe(4);
  });

  it('produces a complete ATS analysis with checks, comparison, and recommendations', () => {
    const result = analyzeResumeNLP(SAMPLE_RESUME, { name: 'jane.pdf', size: 1024, pages: 1 }, SAMPLE_JD);

    expect(result.mode).toBe('local');
    expect(result.checks).toHaveLength(10);
    expect(result.scores.readiness).toBeGreaterThanOrEqual(80);
    expect(result.scores.skillMatch).toBeGreaterThan(0);
    expect(result.scores.jobFit).toBeGreaterThan(0);
    expect(result.experienceYears).toBe(4);
    expect(result.requiredYears).toBe(3);

    const reactComp = result.comparison.find((c: { id: string }) => c.id === 'react');
    expect(reactComp?.status).toBe('matched');

    const graphqlComp = result.comparison.find((c: { id: string }) => c.id === 'graphql');
    expect(graphqlComp?.status).toBe('partial');

    expect(result.recommendations.length).toBeGreaterThan(0);
  });
});
