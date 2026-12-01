import type { SkillCategory } from '../types';

export interface SkillDefinition {
  id: string;
  name: string;
  category: SkillCategory;
  terms: string[];
  related?: string[];
}

export const SKILL_DICTIONARY: SkillDefinition[] = [
  { id: 'react', name: 'React', category: 'Development', terms: ['react', 'reactjs', 'react.js'] },
  { id: 'typescript', name: 'TypeScript', category: 'Development', terms: ['typescript'] },
  {
    id: 'javascript',
    name: 'JavaScript',
    category: 'Development',
    terms: ['javascript', 'ecmascript'],
    related: ['typescript'],
  },
  {
    id: 'html-css',
    name: 'HTML & CSS',
    category: 'Development',
    terms: ['html', 'css', 'html5', 'css3', 'tailwind', 'sass'],
  },
  { id: 'python', name: 'Python', category: 'Development', terms: ['python'] },
  { id: 'java', name: 'Java', category: 'Development', terms: ['java', 'spring boot'] },
  { id: 'csharp', name: 'C#', category: 'Development', terms: ['c#', 'csharp', '.net'] },
  { id: 'cpp', name: 'C++', category: 'Development', terms: ['c++', 'cpp'] },
  { id: 'node', name: 'Node.js', category: 'Development', terms: ['node.js', 'nodejs', 'node js'] },
  { id: 'next', name: 'Next.js', category: 'Development', terms: ['next.js', 'nextjs'] },
  { id: 'vue', name: 'Vue.js', category: 'Development', terms: ['vue', 'vue.js', 'vuejs'] },
  { id: 'angular', name: 'Angular', category: 'Development', terms: ['angular'] },
  {
    id: 'rest',
    name: 'REST APIs',
    category: 'Development',
    terms: ['rest', 'restful', 'rest api', 'rest apis'],
  },
  {
    id: 'graphql',
    name: 'GraphQL',
    category: 'Development',
    terms: ['graphql'],
    related: ['rest api', 'restful'],
  },
  {
    id: 'responsive',
    name: 'Responsive design',
    category: 'Development',
    terms: ['responsive', 'mobile-first', 'mobile first'],
  },
  {
    id: 'state',
    name: 'State management',
    category: 'Development',
    terms: ['state management', 'redux', 'zustand', 'recoil', 'context api'],
  },
  {
    id: 'testing',
    name: 'Automated testing',
    category: 'Development',
    terms: ['automated testing', 'unit testing', 'jest', 'vitest', 'cypress', 'playwright'],
    related: ['manual testing', 'quality assurance'],
  },
  {
    id: 'accessibility',
    name: 'Accessibility',
    category: 'Development',
    terms: ['accessibility', 'wcag', 'aria', 'a11y'],
    related: ['semantic html'],
  },
  {
    id: 'git',
    name: 'Git',
    category: 'Tools & workflow',
    terms: ['git', 'github', 'gitlab', 'bitbucket'],
  },
  {
    id: 'docker',
    name: 'Docker',
    category: 'Tools & workflow',
    terms: ['docker', 'containerization', 'containerisation'],
    related: ['podman'],
  },
  {
    id: 'cicd',
    name: 'CI/CD',
    category: 'Tools & workflow',
    terms: [
      'ci/cd',
      'ci cd',
      'continuous integration',
      'continuous delivery',
      'github actions',
      'jenkins',
    ],
  },
  { id: 'aws', name: 'AWS', category: 'Tools & workflow', terms: ['aws', 'amazon web services'] },
  { id: 'azure', name: 'Azure', category: 'Tools & workflow', terms: ['azure'] },
  { id: 'gcp', name: 'Google Cloud', category: 'Tools & workflow', terms: ['gcp', 'google cloud'] },
  {
    id: 'kubernetes',
    name: 'Kubernetes',
    category: 'Tools & workflow',
    terms: ['kubernetes', 'k8s'],
    related: ['docker'],
  },
  { id: 'figma', name: 'Figma', category: 'Design', terms: ['figma'] },
  {
    id: 'ux',
    name: 'UX research',
    category: 'Design',
    terms: ['ux research', 'user research', 'usability testing'],
  },
  {
    id: 'design-systems',
    name: 'Design systems',
    category: 'Design',
    terms: ['design system', 'design systems'],
  },
  {
    id: 'prototyping',
    name: 'Prototyping',
    category: 'Design',
    terms: ['prototyping', 'prototype', 'wireframing'],
  },
  {
    id: 'sql',
    name: 'SQL',
    category: 'Data',
    terms: ['sql', 'postgresql', 'mysql', 'sqlite', 't-sql'],
  },
  { id: 'excel', name: 'Excel', category: 'Data', terms: ['excel', 'spreadsheets'] },
  { id: 'tableau', name: 'Tableau', category: 'Data', terms: ['tableau'], related: ['power bi'] },
  {
    id: 'powerbi',
    name: 'Power BI',
    category: 'Data',
    terms: ['power bi', 'powerbi'],
    related: ['tableau'],
  },
  { id: 'pandas', name: 'Pandas', category: 'Data', terms: ['pandas'] },
  {
    id: 'ml',
    name: 'Machine learning',
    category: 'Data',
    terms: ['machine learning', 'scikit-learn', 'tensorflow', 'pytorch'],
  },
  {
    id: 'analytics',
    name: 'Data analysis',
    category: 'Data',
    terms: ['data analysis', 'data analytics', 'statistical analysis'],
  },
  { id: 'agile', name: 'Agile', category: 'Professional', terms: ['agile', 'scrum', 'kanban'] },
  {
    id: 'leadership',
    name: 'Leadership',
    category: 'Professional',
    terms: ['leadership', 'team lead', 'mentoring', 'mentorship'],
  },
  {
    id: 'project-management',
    name: 'Project management',
    category: 'Professional',
    terms: ['project management', 'project planning', 'pmp'],
  },
  {
    id: 'marketing',
    name: 'Digital marketing',
    category: 'Professional',
    terms: ['digital marketing', 'content marketing', 'campaign management'],
  },
  {
    id: 'seo',
    name: 'SEO',
    category: 'Professional',
    terms: ['seo', 'search engine optimization', 'search engine optimisation'],
  },
  { id: 'crm', name: 'CRM', category: 'Professional', terms: ['crm', 'salesforce', 'hubspot'] },
];

export function findTerm(text: string, terms: string[]): string | null {
  for (const term of terms) {
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (new RegExp(`(?<![\\p{L}\\p{N}_])${escaped}(?![\\p{L}\\p{N}_])`, 'iu').test(text))
      return term;
  }
  return null;
}

export function hasBasicQualifier(text: string, term: string): boolean {
  const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(
    `(?:basic|beginner|introductory|learning|familiar with)\\s+(?:\\w+\\s+){0,2}${escaped}|${escaped}\\s*[(:—-]?\\s*(?:basic|beginner|introductory)`,
    'i',
  ).test(text);
}
