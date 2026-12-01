import type {
  Analysis,
  JobDescription,
  Recommendation,
  ResumeCheck,
  Skill,
  SkillComparison,
} from '../types';
import { SKILL_DICTIONARY, findTerm, hasBasicQualifier } from './skills';
import { weightedSkillMatch } from './utils';

export const MAX_FILE_SIZE = 10 * 1024 * 1024;

export async function validateResume(file: File): Promise<void> {
  if (!/\.(pdf|docx)$/i.test(file.name))
    throw new Error('Please choose a PDF or DOCX file. Other formats aren’t supported.');
  if (!file.size) throw new Error('This file is empty. Please choose a different resume.');
  if (file.size > MAX_FILE_SIZE)
    throw new Error('Your file is a little too large. Please keep it under 10 MB.');
  const header = new Uint8Array(await file.slice(0, 1024).arrayBuffer());
  const signature = new TextDecoder().decode(header);
  if (/\.pdf$/i.test(file.name) && !signature.includes('%PDF-'))
    throw new Error(
      'This doesn’t look like a valid PDF. Please export your resume as a PDF and try again.',
    );
  if (/\.docx$/i.test(file.name) && !(header[0] === 0x50 && header[1] === 0x4b))
    throw new Error(
      'This doesn’t look like a valid DOCX file. Please save it as a Word document and try again.',
    );
}

export async function extractResume(
  file: File,
  onStage: (stage: string) => void,
): Promise<{ text: string; pages: number }> {
  await validateResume(file);
  onStage('Reading your resume…');
  const buffer = await file.arrayBuffer();
  if (/\.docx$/i.test(file.name)) {
    const mammoth = await import('mammoth');
    const result = await mammoth.extractRawText({ arrayBuffer: buffer });
    if (result.value.trim().length < 50)
      throw new Error(
        'We couldn’t find enough readable text. Try exporting your resume as a text-based PDF.',
      );
    return { text: result.value.slice(0, 500_000), pages: 1 };
  }
  const pdfjs = await import('pdfjs-dist');
  const worker = await import('pdfjs-dist/build/pdf.worker.min.mjs?url');
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
  const loadingTask = pdfjs.getDocument({ data: new Uint8Array(buffer), useSystemFonts: true });
  try {
    const pdf = await loadingTask.promise;
    if (pdf.numPages > 40)
      throw new Error('That’s a long document. Please upload a resume with 40 pages or fewer.');
    const pages: string[] = [];
    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
      onStage(`Reading page ${pageNumber} of ${pdf.numPages}…`);
      const page = await pdf.getPage(pageNumber);
      const content = await page.getTextContent();
      pages.push(
        content.items
          .map((item) =>
            'str' in item ? `${item.str}${'hasEOL' in item && item.hasEOL ? '\n' : ' '}` : '',
          )
          .join(''),
      );
      page.cleanup();
    }
    const text = pages.join('\n');
    if (text.trim().length < 50)
      throw new Error(
        'This PDF may be scanned or image-only. Please upload a PDF with selectable text, or a DOCX file.',
      );
    return { text: text.slice(0, 500_000), pages: pdf.numPages };
  } catch (error) {
    if (error instanceof Error && error.name === 'PasswordException')
      throw new Error('This PDF is password-protected. Please unlock it and try again.');
    if (error instanceof Error && error.name === 'InvalidPDFException')
      throw new Error('This PDF couldn’t be read. Please re-export it and try again.');
    throw error;
  } finally {
    await loadingTask.destroy();
  }
}

export function extractExperienceYears(text: string): number | null {
  const matches = [
    ...text.matchAll(
      /\b(\d{1,2})\+?\s*(?:years?|yrs?)\s+(?:of\s+)?(?:professional\s+|relevant\s+|hands-on\s+)?(?:experience|in\b|working|developing)/gi,
    ),
  ];
  const years = matches
    .map((match) => Number(match[1]))
    .filter((value) => value > 0 && value <= 50);
  return years.length ? Math.max(...years) : null;
}

export function compareSkills(resumeText: string, jobText: string): SkillComparison[] {
  return SKILL_DICTIONARY.filter((definition) => findTerm(jobText, definition.terms)).map(
    (definition) => {
      const exact = findTerm(resumeText, definition.terms);
      const related = definition.related ? findTerm(resumeText, definition.related) : null;
      const basic = exact ? hasBasicQualifier(resumeText, exact) : false;
      const status = exact && !basic ? 'matched' : exact || related ? 'partial' : 'missing';
      return {
        id: definition.id,
        required: definition.name,
        existing: exact
          ? basic
            ? `${definition.name} (basic)`
            : definition.name
          : related
            ? related.charAt(0).toUpperCase() + related.slice(1)
            : null,
        status,
        category: definition.category,
        detail:
          status === 'matched'
            ? 'A matching skill term appears in both documents. This does not verify proficiency.'
            : status === 'partial'
              ? `Your resume mentions ${exact || related}, ${basic ? 'qualified as introductory experience' : 'a related skill'}. Add evidence of the required skill if you have it.`
              : 'This skill wasn’t found in the extracted resume text. That doesn’t necessarily mean you don’t have it.',
      };
    },
  );
}

export function analyseResume(
  text: string,
  file: { name: string; size: number; pages: number },
  target: JobDescription | null,
): Analysis {
  const words = text.trim().split(/\s+/).length;
  const checks: ResumeCheck[] = [
    {
      id: 'text',
      label: 'Readable resume text',
      passed: text.trim().length >= 400,
      weight: 18,
      description: 'At least 400 characters of selectable text could be extracted.',
    },
    {
      id: 'email',
      label: 'Email address included',
      passed: /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(text),
      weight: 10,
      description: 'A recognizable email address is present.',
    },
    {
      id: 'phone',
      label: 'Phone number included',
      passed: /(?:\+\d{1,3}[\s.-]?)?(?:\(?\d{3}\)?[\s.-]?)\d{3}[\s.-]?\d{4}\b/.test(text),
      weight: 6,
      description:
        'A common phone-number pattern is present; international formats may need manual review.',
    },
    {
      id: 'experience',
      label: 'Clear experience section',
      passed: /\b(experience|employment|work history)\b/i.test(text),
      weight: 14,
      description: 'A standard experience heading makes relevant information easier to identify.',
    },
    {
      id: 'education',
      label: 'Education section present',
      passed: /\b(education|qualifications|academic)\b/i.test(text),
      weight: 10,
      description: 'A recognizable education or qualifications heading is present.',
    },
    {
      id: 'skills',
      label: 'Dedicated skills section',
      passed: /\b(skills|technologies|technical expertise|competencies)\b/i.test(text),
      weight: 12,
      description: 'A clearly labeled skills section helps surface your capabilities.',
    },
    {
      id: 'projects',
      label: 'Projects or achievements',
      passed: /\b(projects?|achievements?|accomplishments?|awards?)\b/i.test(text),
      weight: 8,
      description: 'A project or achievement section adds evidence to your experience.',
    },
    {
      id: 'impact',
      label: 'Measurable impact',
      passed:
        /\b\d+(?:\.\d+)?\s*(?:%|percent\b)|[$€£]\s*\d|\b\d+[kKmM]?\s+(?:users|customers|clients|hours|people|teams)\b/.test(
          text,
        ),
      weight: 8,
      description: 'A percentage, financial figure, or quantified outcome was detected.',
    },
    {
      id: 'length',
      label: 'Focused resume length',
      passed: words >= 250 && words <= 1000,
      weight: 8,
      description:
        'A general guideline of 250–1,000 words; the right length depends on your field and experience.',
    },
    {
      id: 'summary',
      label: 'Professional introduction',
      passed: /\b(summary|profile|objective|about me)\b/i.test(text),
      weight: 6,
      description: 'A summary or profile heading introduces your professional focus.',
    },
  ];
  const readiness = checks.reduce((sum, check) => sum + (check.passed ? check.weight : 0), 0);
  const sectionChecks = checks.filter((check) =>
    ['experience', 'education', 'skills', 'summary'].includes(check.id),
  );
  const replacementRatio = (text.match(/�/g) || []).length / Math.max(text.length, 1);
  const parseability = Math.round(
    Math.max(0, 50 * (1 - Math.min(1, replacementRatio * 10))) +
      (text.length >= 400 ? 20 : 10) +
      sectionChecks.filter((check) => check.passed).length * 7.5,
  );
  const skills: Skill[] = SKILL_DICTIONARY.filter((definition) =>
    findTerm(text, definition.terms),
  ).map(({ id, name, category }) => ({ id, name, category }));
  const comparison = target ? compareSkills(text, target.text) : [];
  const skillMatch = weightedSkillMatch(comparison);
  const experienceYears = extractExperienceYears(text);
  const requiredYears = target ? extractExperienceYears(target.text) : null;
  const experienceMatch =
    requiredYears !== null && experienceYears !== null
      ? Math.min(100, Math.round((experienceYears / requiredYears) * 100))
      : null;
  const jobFit =
    skillMatch === null
      ? null
      : Math.round(
          experienceMatch === null ? skillMatch : skillMatch * 0.8 + experienceMatch * 0.2,
        );
  const recommendations: Recommendation[] = [];
  const missing = comparison.filter((skill) => skill.status === 'missing');
  if (missing.length)
    recommendations.push({
      id: 'missing-skills',
      title: `Make room for ${missing
        .slice(0, 2)
        .map((skill) => skill.required)
        .join(' & ')}`,
      description: `${missing.length} required skill${missing.length === 1 ? ' wasn’t' : 's weren’t'} found in your resume.`,
      priority: 'High priority',
      detail:
        'If you have experience with these skills, add a concrete example in a project or role. If not, use the skill analysis to identify a useful next learning step. Never add skills you don’t have.',
    });
  if (!checks.find((check) => check.id === 'impact')?.passed)
    recommendations.push({
      id: 'impact',
      title: 'Let your impact do the talking',
      description: 'Bring your achievements to life with a few meaningful numbers.',
      priority: 'High priority',
      detail:
        'Choose an accomplishment and explain the action, the context, and the result. Include a percentage, time saved, or customer outcome only when you can substantiate it.',
    });
  const absentSections = checks.filter(
    (check) => ['experience', 'education', 'skills', 'summary'].includes(check.id) && !check.passed,
  );
  if (absentSections.length)
    recommendations.push({
      id: 'sections',
      title: 'Give your experience a clear structure',
      description: `Review these sections: ${absentSections.map((check) => check.id).join(', ')}.`,
      priority: 'Worth improving',
      detail:
        'Use recognizable headings and a simple reading order. A missing keyword may also be a parsing limitation, so review the original document before making changes.',
    });
  const partial = comparison.filter((skill) => skill.status === 'partial');
  if (partial.length)
    recommendations.push({
      id: 'partial',
      title: 'Add a little more depth',
      description: `Show how you’ve used ${partial
        .slice(0, 2)
        .map((skill) => skill.required)
        .join(' and ')}.`,
      priority: 'Worth improving',
      detail:
        'Related or introductory experience was detected. A specific, honest example of using the required skill will explain your level better than a longer keyword list.',
    });
  if (!checks.find((check) => check.id === 'length')?.passed)
    recommendations.push({
      id: 'length',
      title:
        words < 250
          ? 'Tell a little more of your story'
          : 'Give your best work some breathing room',
      description: `Your resume has ${words.toLocaleString()} words. Focus on the most relevant evidence.`,
      priority: 'Fine-tuning',
      detail:
        'Length is a guideline, not a rule. Aim for useful detail without repetition, and consider conventions in your industry.',
    });
  if (!recommendations.length)
    recommendations.push({
      id: 'polish',
      title: 'Make the opening feel personal',
      description: 'Tailor your introduction to the role you’re excited about.',
      priority: 'Fine-tuning',
      detail:
        'Your basic checks look good. Read the resume aloud, remove generic phrases, and connect your most relevant achievement to the role. This tool cannot assess every element of resume quality.',
    });
  return {
    mode: 'local',
    createdAt: new Date().toISOString(),
    resume: { ...file, words },
    target,
    scores: { readiness, parseability, skillMatch, experienceMatch, jobFit },
    skills,
    comparison,
    checks,
    recommendations: recommendations.slice(0, 4),
    experienceYears,
    requiredYears,
  };
}
