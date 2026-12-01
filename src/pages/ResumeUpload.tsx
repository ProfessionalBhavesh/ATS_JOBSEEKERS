import { useRef, useState } from 'react';
import type { DragEvent } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  FileText,
  FolderOpen,
  LoaderCircle,
  LockKeyhole,
  ShieldCheck,
  Upload,
  X,
} from 'lucide-react';
import { Button } from '../components/ui';
import { Progress } from '../components/Progress';
import { OllamaPanel } from '../components/OllamaPanel';
import { useWorkspace } from '../lib/workspace';
import { useUI } from '../components/AppUI';
import { cn, errorMessage, formatBytes } from '../lib/utils';
import { validateResume } from '../lib/resume';
import { navigate } from '../lib/navigation';

export function ResumeUpload() {
  const { file, setFile, loadSample } = useWorkspace();
  const { openDialog } = useUI();
  const [dragging, setDragging] = useState(false);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const dragDepth = useRef(0);
  const version = useRef(0);
  const selectFile = async (files: FileList | File[]) => {
    if (files.length !== 1) {
      setError('One resume at a time, please. Choose a single PDF or DOCX file.');
      return;
    }
    const selectedFile = files[0];
    const token = ++version.current;
    setChecking(true);
    setError('');
    try {
      await validateResume(selectedFile);
      if (token === version.current) setFile(selectedFile);
    } catch (err) {
      if (token === version.current) setError(errorMessage(err));
    } finally {
      if (token === version.current) setChecking(false);
    }
  };
  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    dragDepth.current = 0;
    setDragging(false);
    if (event.dataTransfer.files.length) void selectFile(event.dataTransfer.files);
  };
  return (
    <div className="onboarding-container">
      <Progress step={1} />
      <div className="onboarding-grid">
        <section className="onboarding-intro">
          <span className="eyebrow">
            <span className="intro-small-line" />
            YOUR NEXT CHAPTER, STEP 01
          </span>
          <h1 id="page-title" tabIndex={-1}>
            NO LOGIN.{' '}
            <span className="onboarding-title-end">
              FREE ATS<span className="heading-dot">.</span>
            </span>
          </h1>
          <p>One resume. A clearer view of what comes next. Analysed privately, in your browser.</p>
          <div className="intro-sample">
            <button onClick={loadSample}>
              Explore a sample report <ArrowUpRight size={15} />
            </button>
          </div>
        </section>
        <div className="onboarding-form-column">
          <section className="upload-panel panel">
            <div className="upload-panel-heading">
              <h2>Upload your resume.</h2>
              <span className="onboarding-step-indicator">01 / 02</span>
            </div>
            <input
              ref={input}
              id="resume-file"
              type="file"
              className="sr-only"
              accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              aria-label="Choose a resume file"
              onChange={(event) => {
                if (event.target.files?.length) void selectFile(event.target.files);
                event.target.value = '';
              }}
            />
            <div
              className={cn(
                'dropzone',
                dragging && 'is-dragging',
                file && 'has-file',
                error && 'has-error',
              )}
              onDragEnter={(event) => {
                event.preventDefault();
                dragDepth.current++;
                setDragging(true);
              }}
              onDragLeave={(event) => {
                event.preventDefault();
                dragDepth.current--;
                if (dragDepth.current <= 0) setDragging(false);
              }}
              onDragOver={(event) => event.preventDefault()}
              onDrop={handleDrop}
            >
              {checking ? (
                <div className="upload-validating" role="status">
                  <LoaderCircle className="spin" size={32} strokeWidth={1.3} />
                  <h3>Checking your file…</h3>
                  <p>Making sure we can work with your resume.</p>
                </div>
              ) : file ? (
                <div className="selected-file">
                  <div className="selected-file-icon">
                    <FileText size={34} strokeWidth={1.2} />
                    <span>
                      <Check size={12} />
                    </span>
                  </div>
                  <h3 title={file.name}>{file.name}</h3>
                  <p>
                    {formatBytes(file.size)}
                    <span>·</span>
                    {file.name.split('.').pop()?.toUpperCase()}
                  </p>
                  <span className="file-ready">
                    <Check size={12} />
                    Selected & ready to analyse
                  </span>
                  <div className="selected-file-actions">
                    <button onClick={() => input.current?.click()}>Choose a different file</button>
                    <span>·</span>
                    <button
                      onClick={() => {
                        setFile(null);
                        setError('');
                      }}
                      aria-label="Remove selected resume"
                    >
                      <X size={12} />
                      Remove
                    </button>
                  </div>
                </div>
              ) : (
                <div className="dropzone-empty">
                  <span className="upload-icon-wrap">
                    <Upload size={28} strokeWidth={1.3} />
                  </span>
                  <h3>{dragging ? 'Drop it here. We’ve got you.' : 'Drop your resume here.'}</h3>
                  <p>Choose a file to get started.</p>
                  <Button variant="secondary" size="sm" onClick={() => input.current?.click()}>
                    <FolderOpen size={15} />
                    Browse files <ArrowUpRight size={14} />
                  </Button>
                  <span className="upload-formats">
                    PDF OR DOCX <span>·</span> UP TO 10 MB
                  </span>
                </div>
              )}
            </div>
            {error && (
              <p className="upload-error" role="alert">
                <span>!</span>
                {error}
              </p>
            )}
            <div className="upload-panel-footer">
              <span>
                <LockKeyhole size={12} />
                Nothing leaves this tab.
              </span>
              <Button disabled={!file || checking} onClick={() => navigate('/job-description')}>
                Continue <ArrowRight size={16} />
              </Button>
            </div>
          </section>
          <OllamaPanel />
          <button className="onboarding-privacy" onClick={() => openDialog('privacy')}>
            <ShieldCheck size={12} />
            Private by design. Here’s what that means. <ArrowUpRight size={12} />
          </button>
        </div>
      </div>
    </div>
  );
}
