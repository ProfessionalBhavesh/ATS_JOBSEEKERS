import { createContext, useContext, useState } from 'react';
import type { ReactNode } from 'react';
import type { Analysis, JobDescription } from '../types';
import { createSampleAnalysis, SAMPLE_RESUME_TEXT, SAMPLE_TARGET } from '../data/demo';
import { navigate } from './navigation';

interface WorkspaceState {
  file: File | null;
  setFile: (file: File | null) => void;
  resumeText: string;
  setResumeText: (text: string) => void;
  target: JobDescription;
  setTarget: (target: JobDescription) => void;
  analysis: Analysis | null;
  setAnalysis: (analysis: Analysis) => void;
  isSample: boolean;
  loadSample: () => void;
  clearWorkspace: () => void;
}

const WorkspaceContext = createContext<WorkspaceState | null>(null);
const emptyTarget: JobDescription = { title: '', company: '', text: '' };

function sampleSession() {
  try {
    return sessionStorage.getItem('ats-buddy:sample') === 'true';
  } catch {
    return false;
  }
}

function setSampleSession(enabled: boolean) {
  try {
    if (enabled) sessionStorage.setItem('ats-buddy:sample', 'true');
    else sessionStorage.removeItem('ats-buddy:sample');
  } catch {
    /* Storage is optional. Resume contents are never persisted. */
  }
}

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [initialSample] = useState(sampleSession);
  const [file, updateFile] = useState<File | null>(null);
  const [resumeText, setResumeText] = useState(initialSample ? SAMPLE_RESUME_TEXT : '');
  const [target, setTarget] = useState<JobDescription>(initialSample ? SAMPLE_TARGET : emptyTarget);
  const [analysis, updateAnalysis] = useState<Analysis | null>(
    initialSample ? createSampleAnalysis() : null,
  );
  const [isSample, setIsSample] = useState(initialSample);

  const setFile = (nextFile: File | null) => {
    updateFile(nextFile);
    setResumeText('');
    if (isSample && nextFile) setTarget(emptyTarget);
    setIsSample(false);
    setSampleSession(false);
  };
  const setAnalysis = (nextAnalysis: Analysis) => {
    updateAnalysis(nextAnalysis);
    setIsSample(nextAnalysis.mode === 'sample');
    setSampleSession(nextAnalysis.mode === 'sample');
  };
  const loadSample = () => {
    updateFile(null);
    setResumeText(SAMPLE_RESUME_TEXT);
    setTarget(SAMPLE_TARGET);
    setAnalysis(createSampleAnalysis());
    navigate('/dashboard');
  };
  const clearWorkspace = () => {
    updateFile(null);
    setResumeText('');
    setTarget(emptyTarget);
    updateAnalysis(null);
    setIsSample(false);
    setSampleSession(false);
    navigate('/upload');
  };
  return (
    <WorkspaceContext.Provider
      value={{
        file,
        setFile,
        resumeText,
        setResumeText,
        target,
        setTarget,
        analysis,
        setAnalysis,
        isSample,
        loadSample,
        clearWorkspace,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace() {
  const context = useContext(WorkspaceContext);
  if (!context) throw new Error('WorkspaceProvider is missing.');
  return context;
}
