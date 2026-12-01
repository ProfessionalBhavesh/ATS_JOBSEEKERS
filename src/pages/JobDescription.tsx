import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { ArrowRight, ArrowUpRight, FileText, LoaderCircle, LockKeyhole } from 'lucide-react';
import { Button, InfoTip } from '../components/ui';
import { Progress } from '../components/Progress';
import { useWorkspace } from '../lib/workspace';
import { analyseResume, extractResume } from '../lib/resume';
import { analyzeResumeWithAI, servicesEnabled } from '../services/api';
import type { Analysis } from '../types';
import { errorMessage } from '../lib/utils';
import { navigate } from '../lib/navigation';

export function JobDescriptionPage() {
  const {
    file,
    target,
    setTarget,
    resumeText,
    setResumeText,
    setAnalysis,
    analysis,
    isSample,
    loadSample,
  } = useWorkspace();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [stage, setStage] = useState('Reading your resume…');
  const [invalid, setInvalid] = useState(false);
  const alive = useRef(true);
  const textarea = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const runAnalysis = async (general = false) => {
    setError('');
    if (!general && target.text.trim().length < 80) {
      setError(
        'Add a little more detail — at least 80 characters will give us a useful role description.',
      );
      setInvalid(true);
      textarea.current?.focus();
      return;
    }
    if (!file && !resumeText) {
      setError('Your resume is no longer in this tab. Please upload it again.');
      return;
    }
    setBusy(true);
    setStage('Reading your resume…');
    try {
      let text = resumeText;
      let pages = analysis?.resume.pages || 1;
      if (!text && file) {
        const extracted = await extractResume(file, (nextStage) => {
          if (alive.current) setStage(nextStage);
        });
        text = extracted.text;
        pages = extracted.pages;
      }
      if (!alive.current) return;
      setStage(general ? 'Checking resume readiness…' : 'Comparing your skills with the role…');
      await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
      if (!alive.current) return;
      const fileInfo = {
        name: file?.name || analysis?.resume.name || 'Sample_Resume.pdf',
        size: file?.size || analysis?.resume.size || 0,
        pages,
      };
      const targetInfo = general
        ? null
        : {
            title: target.title.trim(),
            company: target.company.trim(),
            text: target.text.trim(),
          };

      let result: Analysis;
      if (servicesEnabled && !isSample) {
        try {
          if (alive.current) setStage('Evaluating…');
          result = await analyzeResumeWithAI(text, fileInfo, targetInfo);
        } catch (aiErr) {
          console.warn('AI analysis fallback to local heuristics:', aiErr);
          result = analyseResume(text, fileInfo, targetInfo);
        }
      } else {
        result = analyseResume(text, fileInfo, targetInfo);
      }

      if (isSample) result.mode = 'sample';
      setResumeText(text);
      setAnalysis(result);
      navigate('/dashboard');
    } catch (err) {
      if (alive.current) {
        setError(
          errorMessage(err, 'We couldn’t read this resume. Try re-exporting it as a PDF or DOCX.'),
        );
        setBusy(false);
      }
    }
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    void runAnalysis();
  };
  const missingResume = !file && !resumeText;

  return (
    <div className="onboarding-container">
      <Progress step={2} />
      <div className="onboarding-grid job-description-grid">
        <section className="onboarding-intro">
          <span className="eyebrow">
            <span className="intro-small-line" />
            YOUR NEXT CHAPTER, STEP 02
          </span>
          <h1 className="role-heading" id="page-title" tabIndex={-1}>
            WHAT ROLE ARE YOU AIMING FOR<span className="heading-dot">?</span>
          </h1>
          <p>
            Add a job description to see how the role’s requirements line up with your experience.
          </p>
        </section>
        <div className="onboarding-form-column">
          <section className="job-description-panel panel">
            {missingResume ? (
              <div className="missing-resume">
                <FileText size={32} strokeWidth={1.3} />
                <h2>Let’s start with your resume.</h2>
                <p>
                  Real resumes are kept only in memory. If you refreshed, please choose your file
                  again.
                </p>
                <Button onClick={() => navigate('/upload')}>
                  Choose a resume <ArrowRight size={15} />
                </Button>
                <button className="text-link" onClick={loadSample}>
                  Or explore the sample <ArrowUpRight size={14} />
                </button>
              </div>
            ) : busy ? (
              <div className="analysis-working" role="status" aria-live="polite">
                <div className="analysis-spinner">
                  <LoaderCircle size={42} className="spin" strokeWidth={1} />
                  <span>✳</span>
                </div>
                <span className="eyebrow">A LITTLE CLARITY, COMING UP</span>
                <h2>{stage}</h2>
                <p>
                  We’re working locally in your browser.
                  <br />
                  Your story stays right here.
                </p>
                <div className="working-file">
                  <FileText size={14} />
                  {file?.name || analysis?.resume.name}
                </div>
              </div>
            ) : (
              <form onSubmit={submit} noValidate>
                <div className="upload-panel-heading">
                  <div>
                    <span className="eyebrow">GIVE YOUR INSIGHTS A DIRECTION</span>
                    <h2>Your target role.</h2>
                  </div>
                  <span className="onboarding-step-indicator">02 / 02</span>
                </div>
                <div className="form-resume-summary">
                  <FileText size={16} strokeWidth={1.5} />
                  <span>{file?.name || analysis?.resume.name}</span>
                  <button type="button" onClick={() => navigate('/upload')}>
                    Change <ArrowUpRight size={12} />
                  </button>
                </div>
                <div className="form-two-column">
                  <div>
                    <label className="field-label" htmlFor="job-title">
                      Job title <span>optional</span>
                    </label>
                    <input
                      className="input"
                      id="job-title"
                      maxLength={120}
                      placeholder="e.g. Frontend Developer"
                      value={target.title}
                      onChange={(event) => setTarget({ ...target, title: event.target.value })}
                    />
                  </div>
                  <div>
                    <label className="field-label" htmlFor="company">
                      Company <span>optional</span>
                    </label>
                    <input
                      className="input"
                      id="company"
                      maxLength={120}
                      placeholder="e.g. Your next chapter"
                      value={target.company}
                      onChange={(event) => setTarget({ ...target, company: event.target.value })}
                    />
                  </div>
                </div>
                <div className="field-label">
                  <label htmlFor="job-description">Job description</label>
                  <InfoTip label="Why we need a job description">
                    Your resume is compared with recognized skills in this text. A fuller
                    description makes the comparison more useful.
                  </InfoTip>
                </div>
                <textarea
                  ref={textarea}
                  className="input job-description-input"
                  id="job-description"
                  placeholder={
                    'Paste the job description here.\n\nInclude the responsibilities, required skills, and experience. The more relevant detail, the clearer your insights will be.'
                  }
                  maxLength={25000}
                  value={target.text}
                  onChange={(event) => {
                    setTarget({ ...target, text: event.target.value });
                    setInvalid(false);
                    setError('');
                  }}
                  aria-invalid={invalid}
                  aria-describedby="description-hint description-error"
                />
                <div className="textarea-bottom">
                  <span id="description-hint">A role description, not just a job title.</span>
                  <span>{target.text.length.toLocaleString()} / 25,000</span>
                </div>
                {error && (
                  <p className="field-error" id="description-error" role="alert">
                    {error}
                  </p>
                )}
                <Button type="submit" className="analyse-button">
                  Find my fit <ArrowRight size={17} />
                </Button>
                <div className="skip-analysis">
                  <button type="button" onClick={() => void runAnalysis(true)}>
                    Skip for general ATS readiness <ArrowUpRight size={13} />
                  </button>
                  <InfoTip label="About general resume analysis">
                    General analysis checks your resume’s structure and text. Job-specific scores
                    and skill gaps are not assessed without a job description.
                  </InfoTip>
                </div>
              </form>
            )}
          </section>
          <span className="form-local-note">
            <LockKeyhole size={12} />
            Local analysis. No model or account required.
          </span>
        </div>
      </div>
    </div>
  );
}
