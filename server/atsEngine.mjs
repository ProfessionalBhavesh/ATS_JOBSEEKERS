/**
 * Deterministic NLP ATS Engine
 * Implements TF-IDF vectorization, cosine similarity, bigram overlap,
 * structured section/parseability heuristics, skill extraction, and
 * experience matching without requiring an external LLM.
 */

const STOP_WORDS = new Set([
  'a', 'an', 'the', 'and', 'or', 'but', 'if', 'then', 'else', 'when', 'at', 'by',
  'for', 'from', 'in', 'into', 'of', 'on', 'to', 'with', 'as', 'is', 'are', 'was',
  'were', 'be', 'been', 'being', 'have', 'has', 'had', 'do', 'does', 'did', 'will',
  'would', 'could', 'should', 'may', 'might', 'must', 'can', 'this', 'that', 'these',
  'those', 'i', 'you', 'he', 'she', 'it', 'we', 'they', 'my', 'your', 'our', 'their',
  'what', 'which', 'who', 'whom', 'how', 'all', 'any', 'both', 'each', 'more', 'most',
  'other', 'some', 'such', 'no', 'nor', 'not', 'only', 'own', 'same', 'so', 'than',
  'too', 'very', 'just', 'about', 'above', 'after', 'again', 'against', 'between',
  'during', 'before', 'below', 'under', 'over', 'out', 'up', 'down', 'off', 'through',
  'using', 'used', 'use', 'work', 'working', 'worked', 'experience', 'including',
  'strong', 'ability', 'skills', 'team', 'role', 'company', 'looking', 'required',
  'preferred', 'plus', 'etc', 'well', 'also', 'within', 'across', 'new', 'years',
]);

export const SKILL_DICTIONARY = [
  // Development
  { id: 'react', name: 'React', category: 'Development', terms: ['react', 'reactjs', 'react.js'], related: ['next.js', 'vue', 'angular'] },
  { id: 'typescript', name: 'TypeScript', category: 'Development', terms: ['typescript'], related: ['javascript'] },
  { id: 'javascript', name: 'JavaScript', category: 'Development', terms: ['javascript', 'ecmascript', 'es6'], related: ['typescript'] },
  { id: 'html-css', name: 'HTML & CSS', category: 'Development', terms: ['html', 'css', 'html5', 'css3', 'tailwind', 'tailwindcss', 'sass', 'scss'] },
  { id: 'python', name: 'Python', category: 'Development', terms: ['python', 'django', 'flask', 'fastapi'] },
  { id: 'java', name: 'Java', category: 'Development', terms: ['java', 'spring boot', 'spring'] },
  { id: 'csharp', name: 'C#', category: 'Development', terms: ['c#', 'csharp', '.net', 'asp.net'] },
  { id: 'cpp', name: 'C++', category: 'Development', terms: ['c++', 'cpp'] },
  { id: 'go', name: 'Go', category: 'Development', terms: ['golang', 'go language'] },
  { id: 'node', name: 'Node.js', category: 'Development', terms: ['node.js', 'nodejs', 'node js', 'express', 'expressjs'] },
  { id: 'next', name: 'Next.js', category: 'Development', terms: ['next.js', 'nextjs'], related: ['react'] },
  { id: 'vue', name: 'Vue.js', category: 'Development', terms: ['vue', 'vue.js', 'vuejs'], related: ['react'] },
  { id: 'angular', name: 'Angular', category: 'Development', terms: ['angular'], related: ['typescript'] },
  { id: 'rest', name: 'REST APIs', category: 'Development', terms: ['rest', 'restful', 'rest api', 'rest apis'], related: ['graphql'] },
  { id: 'graphql', name: 'GraphQL', category: 'Development', terms: ['graphql'], related: ['rest', 'rest api', 'restful'] },
  { id: 'responsive', name: 'Responsive Design', category: 'Development', terms: ['responsive', 'mobile-first', 'mobile first'] },
  { id: 'state', name: 'State Management', category: 'Development', terms: ['state management', 'redux', 'zustand', 'recoil', 'context api'] },
  { id: 'testing', name: 'Automated Testing', category: 'Development', terms: ['jest', 'vitest', 'playwright', 'cypress', 'selenium', 'unit testing', 'e2e', 'pytest'] },

  // Data
  { id: 'sql', name: 'SQL', category: 'Data', terms: ['sql', 'postgresql', 'postgres', 'mysql', 'sqlite', 'mssql'] },
  { id: 'nosql', name: 'NoSQL', category: 'Data', terms: ['mongodb', 'nosql', 'dynamodb', 'redis', 'firebase', 'firestore'] },
  { id: 'ml', name: 'Machine Learning', category: 'Data', terms: ['machine learning', 'deep learning', 'scikit-learn', 'tensorflow', 'pytorch', 'nlp'] },
  { id: 'data-analysis', name: 'Data Analysis', category: 'Data', terms: ['pandas', 'numpy', 'data analysis', 'power bi', 'tableau', 'excel'] },

  // Tools & workflow
  { id: 'git', name: 'Git & Version Control', category: 'Tools & workflow', terms: ['git', 'github', 'gitlab', 'bitbucket'] },
  { id: 'cicd', name: 'CI/CD', category: 'Tools & workflow', terms: ['ci/cd', 'github actions', 'jenkins', 'gitlab ci', 'circleci'] },
  { id: 'docker', name: 'Docker & Containers', category: 'Tools & workflow', terms: ['docker', 'kubernetes', 'k8s', 'containerization'] },
  { id: 'cloud', name: 'Cloud Platforms', category: 'Tools & workflow', terms: ['aws', 'azure', 'gcp', 'google cloud', 'vercel', 'netlify'] },
  { id: 'agile', name: 'Agile & Scrum', category: 'Tools & workflow', terms: ['agile', 'scrum', 'kanban', 'jira'] },

  // Design
  { id: 'figma', name: 'Figma & UI Design', category: 'Design', terms: ['figma', 'sketch', 'adobe xd', 'ui/ux', 'ui design', 'ux design', 'wireframing', 'prototyping'] },
  { id: 'a11y', name: 'Accessibility', category: 'Design', terms: ['accessibility', 'wcag', 'a11y', 'aria'] },

  // Professional
  { id: 'leadership', name: 'Leadership & Mentoring', category: 'Professional', terms: ['leadership', 'mentoring', 'mentored', 'led team', 'team lead', 'cross-functional'] },
  { id: 'problem-solving', name: 'Problem Solving', category: 'Professional', terms: ['problem solving', 'problem-solving', 'troubleshooting', 'debugging', 'optimization'] },
];

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function findTerm(text, terms) {
  const lower = text.toLowerCase();
  return terms.some((term) => {
    const escaped = escapeRegex(term.toLowerCase());
    // Allow boundary around alphanumeric words; handle symbols like c++, c#, .net
    const startsAlnum = /^[a-z0-9]/.test(term);
    const endsAlnum = /[a-z0-9]$/.test(term);
    const prefix = startsAlnum ? '(?<![a-z0-9])' : '';
    const suffix = endsAlnum ? '(?![a-z0-9])' : '';
    return new RegExp(`${prefix}${escaped}${suffix}`, 'i').test(lower);
  });
}

/**
 * Tokenize text into normalized unigrams while preserving tech tokens (c++, c#, node.js, ci/cd).
 */
export function tokenize(text) {
  if (!text || typeof text !== 'string') return [];
  const raw = text
    .toLowerCase()
    .replace(/[^a-z0-9+#./\s-]/g, ' ')
    .split(/\s+/)
    .map((t) => t.replace(/^[.-]+|[.-]+$/g, ''))
    .filter((t) => t.length >= 2 && !STOP_WORDS.has(t));
  return raw;
}

/**
 * Build bigrams from a token array.
 */
export function buildBigrams(tokens) {
  const bigrams = [];
  for (let i = 0; i < tokens.length - 1; i++) {
    bigrams.push(`${tokens[i]} ${tokens[i + 1]}`);
  }
  return bigrams;
}

/**
 * Compute TF-IDF cosine similarity between resume and job description.
 * Splits both texts into sentence/line chunks to form a mini-corpus for realistic IDF weights.
 * Returns a score in [0, 100].
 */
export function computeTfIdfCosineSimilarity(resumeText, jobText) {
  if (!resumeText || !jobText) return 0;

  const resumeTokens = tokenize(resumeText);
  const jobTokens = tokenize(jobText);
  if (!resumeTokens.length || !jobTokens.length) return 0;

  // Split into sentence/line documents for IDF estimation
  const chunkDocs = [
    ...resumeText.split(/[\n.!?;]+/),
    ...jobText.split(/[\n.!?;]+/),
  ]
    .map((chunk) => new Set(tokenize(chunk)))
    .filter((set) => set.size > 0);

  const totalDocs = Math.max(chunkDocs.length, 2);
  const vocab = new Set([...resumeTokens, ...jobTokens]);

  const idf = new Map();
  for (const term of vocab) {
    let df = 0;
    for (const docSet of chunkDocs) {
      if (docSet.has(term)) df++;
    }
    // Smoothed IDF
    idf.set(term, Math.log((totalDocs + 1) / (df + 1)) + 1);
  }

  const tfVector = (tokens) => {
    const counts = new Map();
    for (const t of tokens) counts.set(t, (counts.get(t) || 0) + 1);
    const len = tokens.length;
    const vec = new Map();
    for (const [t, c] of counts.entries()) {
      vec.set(t, (c / len) * (idf.get(t) || 1));
    }
    return vec;
  };

  const vecA = tfVector(resumeTokens);
  const vecB = tfVector(jobTokens);

  let dot = 0;
  let normA = 0;
  let normB = 0;

  for (const [term, weightA] of vecA.entries()) {
    normA += weightA * weightA;
    if (vecB.has(term)) {
      dot += weightA * vecB.get(term);
    }
  }
  for (const weightB of vecB.values()) {
    normB += weightB * weightB;
  }

  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  const cosine = denom > 0 ? dot / denom : 0;

  // Bigram overlap bonus (captures multi-word phrases like "machine learning", "rest api")
  const resumeBigrams = new Set(buildBigrams(resumeTokens));
  const jobBigrams = new Set(buildBigrams(jobTokens));
  let bigramOverlap = 0;
  if (jobBigrams.size > 0) {
    let hits = 0;
    for (const bg of jobBigrams) {
      if (resumeBigrams.has(bg)) hits++;
    }
    bigramOverlap = hits / jobBigrams.size;
  }

  // Blend cosine similarity (75%) + bigram phrase overlap (25%), scaled to 0-100
  const combined = cosine * 0.75 + Math.min(1, bigramOverlap * 2.5) * 0.25;
  return Math.max(0, Math.min(100, Math.round(combined * 100)));
}

export function extractExperienceYears(text) {
  if (!text) return null;
  const matches = [
    ...text.matchAll(
      /\b(\d{1,2})\+?\s*(?:years?|yrs?)\s+(?:of\s+)?(?:professional\s+|relevant\s+|hands-on\s+|total\s+)?(?:experience|in\b|working|developing|engineering|software)/gi,
    ),
  ];
  const years = matches.map((m) => Number(m[1])).filter((v) => v > 0 && v <= 45);
  if (years.length) return Math.max(...years);

  // Fallback: estimate from date ranges like "2021 - 2025" or "2022 - Present"
  const currentYear = new Date().getFullYear();
  const rangeMatches = [
    ...text.matchAll(/\b(20\d{2}|19\d{2})\s*[-–—to]+\s*(20\d{2}|present|current|now)\b/gi),
  ];
  if (rangeMatches.length) {
    let minStart = Infinity;
    let maxEnd = 0;
    for (const m of rangeMatches) {
      const start = Number(m[1]);
      const end = /present|current|now/i.test(m[2]) ? currentYear : Number(m[2]);
      if (start >= 1980 && end >= start && end <= currentYear + 1) {
        minStart = Math.min(minStart, start);
        maxEnd = Math.max(maxEnd, end);
      }
    }
    if (minStart < Infinity && maxEnd >= minStart) {
      return Math.max(1, Math.min(45, maxEnd - minStart));
    }
  }
  return null;
}

export function extractSkills(text) {
  return SKILL_DICTIONARY.filter((def) => findTerm(text, def.terms)).map((def) => ({
    id: def.id,
    name: def.name,
    category: def.category,
  }));
}

export function compareSkills(resumeText, jobText) {
  const requiredDefs = SKILL_DICTIONARY.filter((def) => findTerm(jobText, def.terms));
  return requiredDefs.map((def) => {
    const directMatch = findTerm(resumeText, def.terms);
    if (directMatch) {
      return {
        id: def.id,
        required: def.name,
        existing: def.name,
        status: 'matched',
        category: def.category,
        detail: `${def.name} was found directly in your resume text.`,
      };
    }

    if (def.related?.length) {
      const relatedHit = def.related.find((rel) => findTerm(resumeText, [rel]));
      if (relatedHit) {
        return {
          id: def.id,
          required: def.name,
          existing: relatedHit,
          status: 'partial',
          category: def.category,
          detail: `Related skill "${relatedHit}" found, but "${def.name}" is not explicitly listed.`,
        };
      }
    }

    return {
      id: def.id,
      required: def.name,
      existing: null,
      status: 'missing',
      category: def.category,
      detail: `Requested in the target job description, not detected in your resume.`,
    };
  });
}

export function runAtsChecks(text) {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  const hasEmail = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/.test(text);
  const hasPhone = /(?:\+?\d{1,3}[\s.-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}/.test(text);
  const hasExperience = /\b(experience|employment|work history|career history|internships?)\b/i.test(text);
  const hasEducation = /\b(education|university|college|bachelor|master|b\.tech|b\.sc|m\.sc|degree|diploma)\b/i.test(text);
  const hasSkills = /\b(skills|technologies|tech stack|competencies|tools)\b/i.test(text);
  const hasProjects = /\b(projects?|achievements?|accomplishments?|certifications?|publications?)\b/i.test(text);
  const hasImpact = /(\d+%|\$\d+|\d+\+?\s*(users|clients|requests|ms|seconds|hours|projects|team|members|x\b))/i.test(text);
  const goodLength = words >= 200 && words <= 1400;
  const hasSummary = /\b(summary|objective|profile|about me|introduction)\b/i.test(text);

  return [
    {
      id: 'text',
      label: 'Readable resume text',
      passed: words >= 50,
      weight: 18,
      description: words >= 50 ? `Extracted ${words} readable words.` : 'Very little selectable text was found.',
    },
    {
      id: 'email',
      label: 'Email address included',
      passed: hasEmail,
      weight: 10,
      description: hasEmail ? 'A recognizable email address was detected.' : 'Add a professional email address near the top.',
    },
    {
      id: 'phone',
      label: 'Phone number included',
      passed: hasPhone,
      weight: 6,
      description: hasPhone ? 'A phone number was detected.' : 'Include a reachable phone number in your contact header.',
    },
    {
      id: 'experience',
      label: 'Clear experience section',
      passed: hasExperience,
      weight: 14,
      description: hasExperience ? 'Work or internship experience section detected.' : 'Use a standard "Experience" heading so ATS parsers index your roles.',
    },
    {
      id: 'education',
      label: 'Education section present',
      passed: hasEducation,
      weight: 10,
      description: hasEducation ? 'Education credentials detected.' : 'Include an "Education" section with degree and institution.',
    },
    {
      id: 'skills',
      label: 'Dedicated skills section',
      passed: hasSkills,
      weight: 12,
      description: hasSkills ? 'Dedicated skills section detected.' : 'Add a "Skills" section listing your core tools and technologies.',
    },
    {
      id: 'projects',
      label: 'Projects or achievements',
      passed: hasProjects,
      weight: 8,
      description: hasProjects ? 'Projects or achievements section detected.' : 'Highlight key projects or certifications to strengthen relevance.',
    },
    {
      id: 'impact',
      label: 'Measurable impact',
      passed: hasImpact,
      weight: 8,
      description: hasImpact ? 'Quantified metrics (%, numbers, scale) detected.' : 'Add numbers, percentages, or outcomes to quantify your bullet points.',
    },
    {
      id: 'length',
      label: 'Focused resume length',
      passed: goodLength,
      weight: 8,
      description: goodLength
        ? `Word count (${words} words) is well-paced for ATS review.`
        : `Word count (${words} words) is ${words < 200 ? 'too brief' : 'quite dense'}; aim for 250–1,200 words.`,
    },
    {
      id: 'summary',
      label: 'Professional introduction',
      passed: hasSummary,
      weight: 6,
      description: hasSummary ? 'Summary or objective section detected.' : 'A brief 2–3 line summary helps frame your target role.',
    },
  ];
}

function computeParseability(text, checks) {
  const totalChars = text.length || 1;
  const nonAsciiRatio = (text.match(/[^\x20-\x7E\n\r\t]/g) || []).length / totalChars;
  const passedChecks = checks.filter((c) => c.passed).length;
  const structureScore = (passedChecks / checks.length) * 40;
  const cleanlinessScore = Math.max(0, 60 - Math.round(nonAsciiRatio * 200));
  return Math.max(50, Math.min(99, Math.round(structureScore + cleanlinessScore)));
}

function buildRecommendations(checks, comparison, tfidfScore, expYears, reqYears) {
  const recs = [];

  const missingSkills = comparison.filter((c) => c.status === 'missing').map((c) => c.required);
  if (missingSkills.length > 0) {
    recs.push({
      id: 'missing-skills',
      title: `Address missing role keywords (${missingSkills.slice(0, 3).join(', ')})`,
      description: `The target description emphasizes ${missingSkills.slice(0, 4).join(', ')}, which were not detected in your resume.`,
      priority: 'High priority',
      detail: 'Add only skills you have genuinely used, placing them in both your Skills section and project/experience bullet points.',
    });
  }

  const failedImpact = checks.find((c) => c.id === 'impact' && !c.passed);
  if (failedImpact) {
    recs.push({
      id: 'quantify-impact',
      title: 'Quantify your achievements with metrics',
      description: 'No measurable outcomes (percentages, latency reductions, user counts, or revenue impact) were detected.',
      priority: 'High priority',
      detail: 'Rewrite 2–3 bullets using the formula: Action Verb + Task + Measurable Result (e.g., "Reduced API latency by 35%").',
    });
  }

  if (tfidfScore !== null && tfidfScore < 45) {
    recs.push({
      id: 'keyword-alignment',
      title: 'Increase terminology alignment with the job description',
      description: `TF-IDF cosine similarity between your resume and the target role is ${tfidfScore}%, indicating low phrasing overlap.`,
      priority: 'Worth improving',
      detail: 'Mirror the exact domain phrases and tool names used in the job posting where they accurately describe your work.',
    });
  }

  for (const check of checks) {
    if (!check.passed && check.id !== 'impact' && recs.length < 4) {
      recs.push({
        id: `fix-${check.id}`,
        title: `Improve: ${check.label}`,
        description: check.description,
        priority: check.weight >= 10 ? 'High priority' : 'Worth improving',
        detail: `Passing this check adds +${check.weight} points to your overall ATS readiness score.`,
      });
    }
  }

  if (reqYears !== null && expYears !== null && expYears < reqYears && recs.length < 4) {
    recs.push({
      id: 'experience-framing',
      title: 'Highlight relevant project & internship depth',
      description: `The role asks for ~${reqYears} years of experience while ~${expYears} years were detected.`,
      priority: 'Worth improving',
      detail: 'Emphasize production-scale projects, ownership, and measurable outcomes to bridge the experience gap.',
    });
  }

  if (recs.length === 0) {
    recs.push({
      id: 'tailor-summary',
      title: 'Tailor your top summary to the specific role',
      description: 'Your core ATS structure and keyword coverage look strong.',
      priority: 'Fine-tuning',
      detail: 'Customize the first 2 lines of your summary to echo the target company’s primary stack and domain.',
    });
  }

  return recs.slice(0, 4);
}

/**
 * Run full deterministic NLP ATS analysis.
 */
export function analyzeResumeNLP(text, file = {}, target = null) {
  const words = Number(file?.words) || text.trim().split(/\s+/).filter(Boolean).length;
  const checks = runAtsChecks(text);
  const readiness = Math.max(
    0,
    Math.min(100, checks.reduce((sum, c) => sum + (c.passed ? c.weight : 0), 0)),
  );
  const parseability = computeParseability(text, checks);
  const skills = extractSkills(text);
  const expYears = extractExperienceYears(text);

  let comparison = [];
  let skillMatch = null;
  let reqYears = null;
  let expMatch = null;
  let jobFit = null;
  let tfidfScore = null;

  if (target && typeof target.text === 'string' && target.text.trim().length > 0) {
    const jobFullText = `${target.title || ''} ${target.text}`;
    comparison = compareSkills(text, jobFullText);
    tfidfScore = computeTfIdfCosineSimilarity(text, jobFullText);

    const dictSkillMatch = comparison.length
      ? Math.round(
          (comparison.reduce(
            (sum, c) => sum + (c.status === 'matched' ? 1 : c.status === 'partial' ? 0.5 : 0),
            0,
          ) /
            comparison.length) *
            100,
        )
      : tfidfScore;

    // Blend structured skill match (65%) with TF-IDF cosine similarity (35%)
    skillMatch = Math.max(0, Math.min(100, Math.round(dictSkillMatch * 0.65 + tfidfScore * 0.35)));

    reqYears = extractExperienceYears(target.text);
    expMatch =
      reqYears && expYears !== null
        ? Math.min(100, Math.round((expYears / reqYears) * 100))
        : null;
    jobFit = Math.round(
      expMatch !== null ? skillMatch * 0.8 + expMatch * 0.2 : skillMatch,
    );
  }

  const recommendations = buildRecommendations(checks, comparison, tfidfScore, expYears, reqYears);

  return {
    mode: 'local',
    createdAt: new Date().toISOString(),
    resume: {
      name: file?.name || 'Uploaded_Resume.pdf',
      size: Number(file?.size) || text.length,
      pages: Number(file?.pages) || 1,
      words,
    },
    target: target || null,
    scores: {
      readiness,
      parseability,
      skillMatch,
      experienceMatch: expMatch,
      jobFit,
    },
    skills,
    comparison,
    checks,
    recommendations,
    experienceYears: expYears,
    requiredYears: reqYears,
  };
}
