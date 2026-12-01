export type Route = '/' | '/upload' | '/job-description' | '/dashboard' | '/jobs' | '/skills';
export type SkillStatus = 'matched' | 'partial' | 'missing';
export type SkillCategory = 'Development' | 'Design' | 'Tools & workflow' | 'Data' | 'Professional';

export interface Skill {
  id: string;
  name: string;
  category: SkillCategory;
  evidence?: string;
}

export interface SkillComparison {
  id: string;
  required: string;
  existing: string | null;
  status: SkillStatus;
  category: SkillCategory;
  detail: string;
}

export interface JobDescription {
  title: string;
  company: string;
  text: string;
}

export interface ResumeCheck {
  id: string;
  label: string;
  passed: boolean;
  weight: number;
  description: string;
}

export interface Recommendation {
  id: string;
  title: string;
  description: string;
  priority: 'High priority' | 'Worth improving' | 'Fine-tuning';
  detail: string;
}

export interface Analysis {
  mode: 'sample' | 'local';
  createdAt: string;
  resume: { name: string; size: number; pages: number; words: number };
  target: JobDescription | null;
  scores: {
    readiness: number;
    parseability: number;
    skillMatch: number | null;
    experienceMatch: number | null;
    jobFit: number | null;
  };
  skills: Skill[];
  comparison: SkillComparison[];
  checks: ResumeCheck[];
  recommendations: Recommendation[];
  experienceYears: number | null;
  requiredYears: number | null;
}

export interface Job {
  id: string;
  title: string;
  company: string;
  monogram: string;
  location: string;
  workType: 'Remote' | 'Hybrid' | 'On-site';
  employment: string;
  salary: string | null;
  match: number;
  source: string;
  url: string | null;
  description: string;
  skills: string[];
  postedAt?: string;
}

export interface LearningVideo {
  id: string;
  title: string;
  channel: string;
  thumbnailUrl: string;
  youtubeUrl: string;
  durationSeconds?: number;
  skill: string;
}

export interface OllamaStatus {
  installed: boolean;
  ready: boolean;
  model: string | null;
  version?: string;
}

export interface ModelProgress {
  status: string;
  completed?: number;
  total?: number;
}
