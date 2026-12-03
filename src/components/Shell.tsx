import { useLayoutEffect, useRef } from 'react';
import {
  ArrowDownToLine,
  ArrowUpRight,
  BriefcaseBusiness,
  ChartNoAxesCombined,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  FileText,
  LayoutDashboard,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import type { ReactNode } from 'react';
import type { Route } from '../types';
import { Brand } from './Brand';
import { Button } from './ui';
import { cn, downloadReport } from '../lib/utils';
import { navigate } from '../lib/navigation';
import { useWorkspace } from '../lib/workspace';
import { DocsButton, useUI } from './AppUI';

const navigation = [
  { route: '/upload' as const, label: 'Upload New Resume', tooltip: 'Your resume', Icon: Upload },
  { route: '/dashboard' as const, label: 'Dashboard', tooltip: 'Dashboard', Icon: LayoutDashboard },
  {
    route: '/jobs' as const,
    label: 'Job Recommendations',
    tooltip: 'Job opportunities',
    Icon: BriefcaseBusiness,
  },
  {
    route: '/skills' as const,
    label: 'Skill Analysis',
    tooltip: 'Skill analysis',
    Icon: ChartNoAxesCombined,
  },
];

const pageLabels: Partial<Record<Route, string>> = {
  '/upload': 'Your resume',
  '/job-description': 'Target role',
  '/dashboard': 'Overview',
  '/jobs': 'Job opportunities',
  '/skills': 'Skill analysis',
};

function GitHubIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true">
      <path d="M12 .5a12 12 0 0 0-3.79 23.39c.6.11.82-.26.82-.58v-2.05c-3.34.73-4.04-1.42-4.04-1.42-.55-1.39-1.33-1.76-1.33-1.76-1.09-.75.08-.74.08-.74 1.2.08 1.83 1.23 1.83 1.23 1.07 1.83 2.81 1.3 3.5.99.11-.78.42-1.3.76-1.6-2.67-.3-5.47-1.34-5.47-5.95 0-1.31.47-2.38 1.23-3.22-.12-.3-.53-1.52.12-3.18 0 0 1-.32 3.3 1.23a11.5 11.5 0 0 1 6 0c2.29-1.55 3.29-1.23 3.29-1.23.66 1.66.25 2.88.13 3.18.77.84 1.23 1.91 1.23 3.22 0 4.62-2.8 5.65-5.48 5.95.43.37.81 1.1.81 2.22v3.29c0 .32.22.69.83.58A12 12 0 0 0 12 .5Z" />
    </svg>
  );
}

export function Shell({ route, children }: { route: Route; children: ReactNode }) {
  const workspace = useRef<HTMLElement>(null);
  const { openDialog } = useUI();
  const { analysis } = useWorkspace();
  const onboarding = route === '/upload' || route === '/job-description';

  useLayoutEffect(() => {
    workspace.current?.scrollTo({ top: 0, behavior: 'instant' });
  }, [route]);

  return (
    <div id="Main" className={cn('application', onboarding && 'is-onboarding')}>
      <aside id="navbar" className="sidebar">
        <nav className="sidenav" aria-label="Main navigation">
          <div className="rail-brand">
            <Brand inverse compact />
          </div>
          <div className="rail-links">
            {navigation.map(({ route: path, label, tooltip, Icon }) => {
              const active = route === path || (path === '/upload' && route === '/job-description');
              return (
                <a
                  key={path}
                  href={`#${path}`}
                  className={cn('nav-item', active && 'active')}
                  aria-label={label}
                  aria-current={active ? 'page' : undefined}
                  title={tooltip}
                >
                  <Icon size={22} strokeWidth={1.65} />
                  <span className="rail-tooltip" aria-hidden="true">
                    {tooltip}
                  </span>
                </a>
              );
            })}
          </div>
        </nav>
      </aside>
      <section id="curved" className="workspace-main" ref={workspace} aria-label="Workspace">
        <header className="workspace-header">
          <div className="workspace-breadcrumb">
            <a className="workspace-wordmark" href="#/" aria-label="ATS Buddy home">
              ats buddy.
            </a>
            <ChevronRight size={12} className="breadcrumb-separator" />
            <span className="breadcrumb-page">{pageLabels[route]}</span>
          </div>
          <div className="workspace-header-actions">
            <button
              className="privacy-status"
              aria-label="Privacy details"
              title="Your resume stays local"
              onClick={() => openDialog('privacy')}
            >
              <ShieldCheck size={15} />
              <span>Local workspace</span>
            </button>
            <button
              className="icon-button help-icon"
              aria-label="How it works"
              title="How ATS Buddy works"
              onClick={() => openDialog('methodology')}
            >
              <CircleHelp size={18} strokeWidth={1.5} />
            </button>
            <a
              className="icon-button github-header-icon"
              href="https://github.com/ProfessionalBhavesh/ATS_JOBSEEKERS"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="View on GitHub"
              title="GitHub repository"
            >
              <GitHubIcon />
            </a>
            <DocsButton />
          </div>
        </header>
        <main className="workspace-content" id="main-content" key={route}>
          {children}
        </main>
        <footer className="workspace-footer">
          <span>A little insight. A better next chapter.</span>
          <button onClick={() => openDialog('methodology')}>
            Made to guide. Not to decide. <ArrowUpRight size={12} />
          </button>
        </footer>
      </section>
      {analysis && (
        <span className="sr-only">
          {analysis.mode === 'sample'
            ? 'You are viewing a sample report, not your own resume.'
            : 'Your resume was analysed locally in this browser.'}
        </span>
      )}
    </div>
  );
}

export function PageHeading({
  eyebrow,
  title,
  description,
  exportable = false,
  action,
}: {
  eyebrow: string;
  title: string;
  description: string;
  exportable?: boolean;
  action?: ReactNode;
}) {
  const { analysis } = useWorkspace();
  const { toast } = useUI();
  return (
    <div className="page-heading">
      <div>
        <span className="eyebrow">{eyebrow}</span>
        <h1 id="page-title" tabIndex={-1}>
          {title}
        </h1>
        <p>{description}</p>
      </div>
      {action ||
        (exportable && analysis && (
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              downloadReport(analysis);
              toast('Your report is ready to keep.');
            }}
          >
            <ArrowDownToLine size={14} />
            Export report
          </Button>
        ))}
    </div>
  );
}

export function AnalysisContext() {
  const { analysis } = useWorkspace();
  if (!analysis) return null;
  return (
    <div className="analysis-context">
      <div className="resume-context">
        <span className="file-icon-small">
          <FileText size={17} strokeWidth={1.5} />
        </span>
        <span className="context-file-name">{analysis.resume.name}</span>
        <span className={cn('context-badge', analysis.mode === 'sample' && 'sample-badge')}>
          {analysis.mode === 'sample' ? 'Sample report' : 'Analysed locally'}
        </span>
      </div>
      <div className="target-context">
        <span className="context-target-label">TARGET ROLE</span>
        <span>
          {analysis.target?.title || (analysis.target ? 'Custom role' : 'General readiness')}
        </span>
        <button
          className="icon-button"
          aria-label="Edit target role"
          title="Edit target role"
          onClick={() => navigate('/job-description')}
        >
          <ArrowUpRight size={15} />
        </button>
      </div>
    </div>
  );
}

export function NoAnalysis() {
  const { loadSample } = useWorkspace();
  return (
    <div className="no-analysis">
      <span className="no-analysis-motif">
        <FileText size={40} strokeWidth={1} />
        <span>✳</span>
      </span>
      <span className="eyebrow">LET’S START WITH YOUR STORY</span>
      <h1 id="page-title" tabIndex={-1}>
        A clearer next step
        <br />
        starts with your resume.
      </h1>
      <p>
        Upload your resume for private, practical insights.
        <br />
        No account. No guesswork.
      </p>
      <div>
        <Button onClick={() => navigate('/upload')}>
          Upload a resume <ArrowUpRight size={16} />
        </Button>
        <Button variant="ghost" onClick={loadSample}>
          Explore a sample report
        </Button>
      </div>
      <button className="back-home" onClick={() => navigate('/')}>
        <ChevronLeft size={14} />
        Back to the beginning
      </button>
    </div>
  );
}
