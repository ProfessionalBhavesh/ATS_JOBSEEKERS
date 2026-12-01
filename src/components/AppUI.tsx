import { createContext, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import {
  ArrowUpRight,
  BookOpen,
  Check,
  CheckCheck,
  ExternalLink,
  Github,
  LockKeyhole,
  ShieldCheck,
} from 'lucide-react';
import { Button, Modal } from './ui';
import { safeExternalUrl } from '../lib/utils';
import { useWorkspace } from '../lib/workspace';

export type DialogType = 'methodology' | 'docs' | 'techstack' | 'privacy' | 'clear' | null;
interface UIContextType {
  openDialog: (dialog: DialogType) => void;
  toast: (message: string) => void;
  docsUrl: string | null;
}
const UIContext = createContext<UIContextType | null>(null);

function initialDocsUrl() {
  const fromEnv = safeExternalUrl(import.meta.env.VITE_DOCS_URL, ['react.dev', 'github.com']);
  if (fromEnv) return fromEnv;
  try {
    const saved = safeExternalUrl(localStorage.getItem('ats-buddy:docs-url'), ['react.dev', 'github.com']);
    if (saved) return saved;
  } catch {
    /* ignore storage error */
  }
  return 'https://react.dev/';
}

export function UIProvider({
  children,
  workspace = false,
}: {
  children: ReactNode;
  workspace?: boolean;
}) {
  const [dialog, openDialog] = useState<DialogType>(null);
  const [message, setMessage] = useState('');
  const [docsUrl, setDocsUrl] = useState<string | null>(initialDocsUrl);
  const [repoInput, setRepoInput] = useState(docsUrl || '');
  const [repoError, setRepoError] = useState('');
  const { clearWorkspace } = useWorkspace();
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(''), 4200);
    return () => clearTimeout(timer);
  }, [message]);
  const saveRepository = () => {
    const url = safeExternalUrl(repoInput, ['github.com']);
    if (!url || new URL(url).pathname.split('/').filter(Boolean).length < 2) {
      setRepoError(
        'Enter a valid HTTPS GitHub repository URL, including the owner and repository.',
      );
      return;
    }
    setDocsUrl(url);
    try {
      localStorage.setItem('ats-buddy:docs-url', url);
    } catch {
      /* A private browser may not allow storage. */
    }
    openDialog(null);
    setMessage('Documentation link saved in this browser.');
  };
  return (
    <UIContext.Provider value={{ openDialog, toast: setMessage, docsUrl }}>
      <div className={workspace ? 'ui-root workspace-theme' : 'ui-root'}>
        {children}
        {message && (
          <div className="toast" role="status">
            <span className="toast-icon">
              <Check size={14} />
            </span>
            {message}
            <button
              className="toast-dismiss"
              aria-label="Dismiss notification"
              onClick={() => setMessage('')}
            >
              ×
            </button>
          </div>
        )}
        {dialog === 'docs' && (
          <Modal title="Project documentation" onClose={() => openDialog(null)}>
            <div className="modal-illustration">
              <Github size={28} />
            </div>
            <p className="modal-lead">A home for the details.</p>
            <p className="muted">
              A project repository hasn’t been supplied
              {docsUrl ? ' in the app configuration' : ' yet'}. Add the real GitHub URL to enable
              View Docs. We won’t invent one.
            </p>
            <label className="field-label" htmlFor="repository-url">
              GitHub repository URL
            </label>
            <input
              id="repository-url"
              className="input"
              type="url"
              placeholder="https://github.com/owner/repository"
              value={repoInput}
              onChange={(event) => {
                setRepoInput(event.target.value);
                setRepoError('');
              }}
              aria-invalid={!!repoError}
              aria-describedby={repoError ? 'repo-error' : 'repo-hint'}
            />
            {repoError ? (
              <p id="repo-error" className="field-error" role="alert">
                {repoError}
              </p>
            ) : (
              <p id="repo-hint" className="field-hint">
                Saved only in this browser. Developers can also set VITE_GITHUB_URL.
              </p>
            )}
            <div className="modal-actions">
              <Button variant="secondary" onClick={() => openDialog(null)}>
                Not now
              </Button>
              <Button onClick={saveRepository}>
                Save link <Check size={15} />
              </Button>
            </div>
          </Modal>
        )}
        {dialog === 'techstack' && (
          <Modal
            title="Built with"
            onClose={() => openDialog(null)}
            className="techstack-modal"
          >
            <p className="muted">
              Every tool and library behind ATS Buddy, linked to its official docs.
            </p>
            <div className="techstack-grid">
              <TechCategory title="Frontend">
                <TechItem name="React" version="19" url="https://react.dev/" description="UI library" />
                <TechItem name="TypeScript" version="5.9" url="https://www.typescriptlang.org/docs/" description="Type safety" />
                <TechItem name="Vite" version="7" url="https://vite.dev/guide/" description="Build tool & dev server" />
                <TechItem name="Lucide React" url="https://lucide.dev/guide/packages/lucide-react" description="Icon library" />
              </TechCategory>
              <TechCategory title="Document Parsing">
                <TechItem name="PDF.js" url="https://mozilla.github.io/pdf.js/" description="PDF text extraction" />
                <TechItem name="Mammoth" url="https://github.com/mwilliamson/mammoth.js" description="DOCX reader" />
              </TechCategory>
              <TechCategory title="Backend">
                <TechItem name="Node.js" url="https://nodejs.org/en/docs" description="Runtime environment" />
                <TechItem name="Express" version="4" url="https://expressjs.com/" description="API proxy server" />
              </TechCategory>
              <TechCategory title="AI & Services">
                <TechItem name="Ollama" url="https://github.com/ollama/ollama#readme" description="Local LLM inference" />
                <TechItem name="RapidAPI (JSearch)" url="https://rapidapi.com/letscrape-6bRBa3QguO5/api/jsearch" description="Job search API" />
              </TechCategory>
              <TechCategory title="Testing & Quality">
                <TechItem name="Vitest" url="https://vitest.dev/" description="Unit test runner" />
                <TechItem name="Playwright" url="https://playwright.dev/docs/intro" description="End-to-end testing" />
                <TechItem name="Prettier" url="https://prettier.io/docs/" description="Code formatter" />
              </TechCategory>
            </div>
            <div className="modal-actions">
              <Button onClick={() => openDialog(null)}>
                Close <Check size={15} />
              </Button>
            </div>
          </Modal>
        )}
        {dialog === 'methodology' && (
          <Modal
            title="Clarity, not a crystal ball."
            onClose={() => openDialog(null)}
            className="methodology-modal"
          >
            <p className="muted">
              ATS Buddy gives you transparent, text-based signals to improve a resume. It does not
              reproduce any ATS vendor’s scoring or predict a hiring decision.
            </p>
            <div className="method-list">
              <div>
                <span>
                  <CheckCheck size={19} />
                </span>
                <section>
                  <h3>ATS readiness</h3>
                  <p>
                    A weighted checklist of readable text, contact details, recognizable sections,
                    length, and quantified impact. The full checklist is in your report.
                  </p>
                </section>
              </div>
              <div>
                <span>
                  <BookOpen size={19} />
                </span>
                <section>
                  <h3>Parseability</h3>
                  <p>
                    Extracted text quality and common section headings. This is a heuristic, not a
                    guarantee that every ATS will interpret your layout correctly.
                  </p>
                </section>
              </div>
              <div>
                <span>
                  <ArrowUpRight size={19} />
                </span>
                <section>
                  <h3>Job & skill alignment</h3>
                  <p>
                    Recognized skill terms are compared with the job description: exact mentions
                    count as 1; related or explicitly basic mentions count as ½. No mention counts
                    as 0. This is not a proficiency assessment.
                  </p>
                </section>
              </div>
              <div>
                <span>
                  <ShieldCheck size={19} />
                </span>
                <section>
                  <h3>Experience & fit</h3>
                  <p>
                    Experience is compared only when both documents explicitly state years of
                    experience. Job fit combines 80% skill alignment and 20% experience, or skill
                    alignment alone when experience can’t be assessed.
                  </p>
                </section>
              </div>
            </div>
            <p className="callout-neutral">
              A sample report uses clearly labeled, illustrative data. Local reports use the text
              actually extracted from your file.
            </p>
            <div className="modal-actions">
              <Button onClick={() => openDialog(null)}>
                Got it <Check size={15} />
              </Button>
            </div>
          </Modal>
        )}
        {dialog === 'privacy' && (
          <Modal title="Your resume. Your business." onClose={() => openDialog(null)}>
            <div className="modal-illustration">
              <LockKeyhole size={28} />
            </div>
            <p className="modal-lead">Private by design.</p>
            <div className="privacy-list">
              <p>
                <strong>Local analysis.</strong> PDF and DOCX parsing and readiness checks happen in
                your browser. Your file is not uploaded for this analysis.
              </p>
              <p>
                <strong>No account. No background storage.</strong> Resume contents stay in memory
                for this tab. Refreshing clears your real resume and report. Export a report if you
                want to keep it.
              </p>
              <p>
                <strong>Optional services.</strong> When enabled, job and learning services receive
                only skill names and a role title, not your resume file. Those services have their
                own privacy policies. Ollama is an optional model connection.
              </p>
            </div>
            <p className="field-hint">
              Only UI preferences, a documentation URL, and whether you opened a sample workspace
              may be saved in browser storage.
            </p>
            <div className="modal-actions">
              <Button variant="secondary" onClick={() => openDialog('clear')}>
                Clear workspace
              </Button>
              <Button onClick={() => openDialog(null)}>
                Sounds good <Check size={15} />
              </Button>
            </div>
          </Modal>
        )}
        {dialog === 'clear' && (
          <Modal title="Start with a clean page?" onClose={() => openDialog(null)}>
            <p className="muted">
              This removes your current resume, target role, and report from this tab. Export your
              report first if you’d like to keep a copy.
            </p>
            <div className="modal-actions">
              <Button variant="secondary" onClick={() => openDialog(null)}>
                Keep my workspace
              </Button>
              <Button
                onClick={() => {
                  clearWorkspace();
                  openDialog(null);
                  setMessage('Workspace cleared. A fresh start.');
                }}
              >
                Clear workspace
              </Button>
            </div>
          </Modal>
        )}
      </div>
    </UIContext.Provider>
  );
}

export function useUI() {
  const context = useContext(UIContext);
  if (!context) throw new Error('UIProvider is missing.');
  return context;
}

function TechCategory({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="tech-category">
      <h3 className="tech-category-title">{title}</h3>
      <div className="tech-items">{children}</div>
    </div>
  );
}

function TechItem({
  name,
  version,
  url,
  description,
}: {
  name: string;
  version?: string;
  url: string;
  description: string;
}) {
  return (
    <a
      className="tech-item"
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      title={`${name} documentation`}
    >
      <div className="tech-item-header">
        <span className="tech-item-name">{name}</span>
        {version && <span className="tech-item-version">v{version}</span>}
      </div>
      <span className="tech-item-desc">{description}</span>
      <ExternalLink size={11} className="tech-item-arrow" />
    </a>
  );
}

export function DocsButton() {
  const { openDialog } = useUI();
  return (
    <button
      className="button button-secondary button-sm"
      onClick={() => openDialog('techstack')}
      title="View technology documentation"
    >
      View Docs <BookOpen size={13} />
    </button>
  );
}
