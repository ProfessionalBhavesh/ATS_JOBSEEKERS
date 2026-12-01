import type { Analysis, Job, JobDescription, SkillComparison } from '../types';
import { weightedSkillMatch } from '../lib/utils';

export const SAMPLE_TARGET: JobDescription = {
  title: 'Frontend Developer',
  company: 'Forma Studio',
  text: 'We’re looking for a Frontend Developer with 4 years of experience. You will build thoughtful, responsive web experiences using React, TypeScript, JavaScript, HTML and CSS. You should be comfortable with Git, REST APIs, responsive design, Figma, state management, and Agile teams. We value automated testing with Jest, WCAG accessibility, Docker, and CI/CD pipelines. This is an illustrative job description, not a live opening.',
};

export const SAMPLE_RESUME_TEXT = `Jamie Taylor — Frontend Developer
jamie@example.com | +1 415 555 0123
SUMMARY
Frontend developer with 3 years of experience crafting thoughtful digital products. I turn complex requirements into accessible, responsive experiences and enjoy collaborating with designers and other developers.
EXPERIENCE
Frontend Developer — Sample Studio — 2022 to present
Built and maintained React and TypeScript applications. Collaborated with designers in Figma and delivered responsive design with modern HTML and CSS. Connected applications to REST APIs and used Redux for state management. Worked with Git and participated in Agile planning.
PROJECTS
Built a component library and a personal portfolio using JavaScript, React, and CSS. Introduced basic Jest tests. Used semantic HTML to improve reading order.
SKILLS
React, TypeScript, JavaScript, HTML, CSS, REST APIs, Git, Figma, responsive design, Redux, Agile, basic Jest, semantic HTML.
EDUCATION
BSc Computer Science — Example University, 2021.`;

const sampleComparison: SkillComparison[] = [
  ...[
    ['react', 'React', 'Development'],
    ['typescript', 'TypeScript', 'Development'],
    ['javascript', 'JavaScript', 'Development'],
    ['html-css', 'HTML & CSS', 'Development'],
    ['git', 'Git', 'Tools & workflow'],
    ['rest', 'REST APIs', 'Development'],
    ['responsive', 'Responsive design', 'Development'],
    ['figma', 'Figma', 'Design'],
    ['state', 'State management', 'Development'],
    ['agile', 'Agile', 'Professional'],
  ].map(([id, name, category]) => ({
    id,
    required: name,
    existing: name,
    status: 'matched' as const,
    category: category as SkillComparison['category'],
    detail:
      'A matching term appears in both sample documents. Keyword alignment does not verify proficiency.',
  })),
  {
    id: 'testing',
    required: 'Automated testing',
    existing: 'Jest (basic)',
    status: 'partial',
    category: 'Development',
    detail:
      'The sample resume mentions introductory Jest experience. The sample role asks for broader automated testing experience.',
  },
  {
    id: 'accessibility',
    required: 'Accessibility',
    existing: 'Semantic HTML',
    status: 'partial',
    category: 'Development',
    detail:
      'The sample resume mentions semantic HTML. The role also calls for knowledge of WCAG accessibility.',
  },
  {
    id: 'docker',
    required: 'Docker',
    existing: null,
    status: 'missing',
    category: 'Tools & workflow',
    detail:
      'Docker is not mentioned in the sample resume. This is not a judgment of the candidate’s ability.',
  },
  {
    id: 'cicd',
    required: 'CI/CD',
    existing: null,
    status: 'missing',
    category: 'Tools & workflow',
    detail:
      'CI/CD is not mentioned in the sample resume. Add a relevant project only if it reflects real experience.',
  },
];

export function createSampleAnalysis(): Analysis {
  return {
    mode: 'sample',
    createdAt: new Date().toISOString(),
    resume: { name: 'Jamie_Taylor_Resume.pdf', size: 128_400, pages: 1, words: 234 },
    target: SAMPLE_TARGET,
    scores: {
      readiness: 84,
      parseability: 92,
      skillMatch: weightedSkillMatch(sampleComparison),
      experienceMatch: 75,
      jobFit: 78,
    },
    skills: sampleComparison
      .filter((skill) => skill.existing)
      .map((skill) => ({
        id: skill.id,
        name: skill.status === 'partial' ? skill.existing! : skill.required,
        category: skill.category,
      })),
    comparison: sampleComparison,
    checks: [
      {
        id: 'text',
        label: 'Readable resume text',
        passed: true,
        weight: 18,
        description: 'Selectable text could be extracted.',
      },
      {
        id: 'email',
        label: 'Email address included',
        passed: true,
        weight: 10,
        description: 'An email address is present in the sample.',
      },
      {
        id: 'phone',
        label: 'Phone number included',
        passed: true,
        weight: 6,
        description: 'A phone number is present in the sample.',
      },
      {
        id: 'experience',
        label: 'Clear experience section',
        passed: true,
        weight: 14,
        description: 'A standard experience heading is present.',
      },
      {
        id: 'education',
        label: 'Education section present',
        passed: true,
        weight: 10,
        description: 'An education heading is present.',
      },
      {
        id: 'skills',
        label: 'Dedicated skills section',
        passed: true,
        weight: 12,
        description: 'Skills are clearly labeled.',
      },
      {
        id: 'projects',
        label: 'Projects or achievements',
        passed: true,
        weight: 8,
        description: 'A project section is present.',
      },
      {
        id: 'impact',
        label: 'Measurable impact',
        passed: false,
        weight: 8,
        description: 'No quantified outcomes are included in the sample.',
      },
      {
        id: 'length',
        label: 'Focused resume length',
        passed: false,
        weight: 8,
        description: 'The short sample could use more relevant detail.',
      },
      {
        id: 'summary',
        label: 'Professional introduction',
        passed: true,
        weight: 6,
        description: 'A professional summary is present.',
      },
    ],
    recommendations: [
      {
        id: 'impact',
        title: 'Let your impact do the talking',
        description: 'Add measurable outcomes to your experience, not just responsibilities.',
        priority: 'High priority',
        detail:
          'Choose one or two accomplishments and describe the action and result. Include numbers only when they are accurate and verifiable. For example, explain how an interface change improved a real product metric.',
      },
      {
        id: 'missing-skills',
        title: 'Bridge the gap with Docker & CI/CD',
        description: 'Two skills in your target role aren’t mentioned in your resume.',
        priority: 'Worth improving',
        detail:
          'If you have container or deployment experience, connect it to a concrete project. Otherwise, start with a small project: containerize an app, then learn how a build-and-test pipeline works. Don’t add skills before you have experience with them.',
      },
      {
        id: 'partial',
        title: 'Give your testing experience more context',
        description: 'Show how you use tests to make your work more reliable.',
        priority: 'Fine-tuning',
        detail:
          'The sample mentions basic Jest. A real project description could explain what was tested, which test types were used, and what you learned. Accessibility examples can also help show the depth behind semantic HTML.',
      },
    ],
    experienceYears: 3,
    requiredYears: 4,
  };
}

// Fictional companies and illustrative roles. These are never represented as live job results.
export const SAMPLE_JOBS: Job[] = [
  [
    '01',
    'Frontend Developer',
    'Forma',
    'F',
    'San Francisco, US',
    'Remote',
    '$110k – $145k',
    96,
    ['React', 'TypeScript', 'Figma'],
  ],
  [
    '02',
    'React Developer',
    'Layers',
    'L',
    'New York, US',
    'Remote',
    '$105k – $140k',
    92,
    ['React', 'JavaScript', 'REST APIs'],
  ],
  [
    '03',
    'UI Engineer',
    'Pollen',
    'P',
    'London, UK',
    'Hybrid',
    '£65k – £85k',
    91,
    ['TypeScript', 'CSS', 'Design systems'],
  ],
  [
    '04',
    'Frontend Engineer',
    'Orbit Studio',
    'O',
    'Austin, US',
    'Remote',
    '$115k – $150k',
    88,
    ['React', 'TypeScript', 'Git'],
  ],
  [
    '05',
    'Web Developer',
    'Fieldwork',
    'fw',
    'Amsterdam, NL',
    'Hybrid',
    '€60k – €80k',
    87,
    ['JavaScript', 'HTML & CSS', 'REST APIs'],
  ],
  [
    '06',
    'Product Engineer',
    'Goodkind',
    'g',
    'Berlin, DE',
    'Remote',
    '€70k – €95k',
    85,
    ['React', 'Figma', 'State management'],
  ],
  [
    '07',
    'Frontend Developer II',
    'Morrow',
    'm',
    'Toronto, CA',
    'Remote',
    'CA$100k – $130k',
    82,
    ['React', 'TypeScript', 'Testing'],
  ],
  [
    '08',
    'Software Engineer, Web',
    'Northline',
    'N',
    'Boston, US',
    'On-site',
    '$100k – $135k',
    79,
    ['JavaScript', 'React', 'Docker'],
  ],
  [
    '09',
    'Creative Developer',
    'Common Ground',
    'cg',
    'London, UK',
    'Hybrid',
    '£55k – £75k',
    78,
    ['CSS', 'Figma', 'JavaScript'],
  ],
  [
    '10',
    'Design Engineer',
    'Paperplane',
    'p',
    'Remote, Europe',
    'Remote',
    '€65k – €90k',
    76,
    ['React', 'Accessibility', 'Design systems'],
  ],
  [
    '11',
    'Frontend Platform Engineer',
    'Daybreak',
    'd',
    'Seattle, US',
    'Hybrid',
    '$120k – $160k',
    73,
    ['TypeScript', 'CI/CD', 'Docker'],
  ],
  [
    '12',
    'Full Stack Developer',
    'Juniper Labs',
    'J',
    'Remote, US',
    'Remote',
    '$110k – $150k',
    70,
    ['React', 'Node.js', 'SQL'],
  ],
].map((row) => {
  const [id, title, company, monogram, location, workType, salary, match, skills] = row as [
    string,
    string,
    string,
    string,
    string,
    Job['workType'],
    string,
    number,
    string[],
  ];
  return {
    id,
    title,
    company,
    monogram,
    location,
    workType,
    employment: 'Full-time',
    salary,
    match,
    skills,
    source: 'Demo',
    url: null,
    description: `This is an illustrative ${title.toLowerCase()} opportunity at the fictional company ${company}. It shows how ATS Buddy can present a role, its requirements, and your alignment. This is not a real vacancy and you cannot apply to it.`,
  };
});
