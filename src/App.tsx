import { Component } from 'react';
import type { ErrorInfo, ReactNode } from 'react';
import { ArrowRight, RefreshCw } from 'lucide-react';
import { WorkspaceProvider } from './lib/workspace';
import { useRoute } from './lib/navigation';
import { UIProvider } from './components/AppUI';
import { Journey } from './components/Journey';
import { Shell } from './components/Shell';
import { Button } from './components/ui';
import { Dashboard } from './pages/Dashboard';
import { JobsPage } from './pages/Jobs';
import { SkillsPage } from './pages/Skills';
import { ResumeUpload } from './pages/ResumeUpload';
import { JobDescriptionPage } from './pages/JobDescription';

function Application() {
  const route = useRoute();
  return (
    <UIProvider workspace={route !== '/'}>
      <a
        className="skip-link"
        href="#main-content"
        onClick={(event) => {
          event.preventDefault();
          const main = document.getElementById('main-content');
          main?.setAttribute('tabindex', '-1');
          main?.focus();
        }}
      >
        Skip to content <ArrowRight size={14} />
      </a>
      {route === '/' ? (
        <Journey />
      ) : (
        <Shell route={route}>
          {route === '/upload' ? (
            <ResumeUpload />
          ) : route === '/job-description' ? (
            <JobDescriptionPage />
          ) : route === '/dashboard' ? (
            <Dashboard />
          ) : route === '/jobs' ? (
            <JobsPage />
          ) : (
            <SkillsPage />
          )}
        </Shell>
      )}
    </UIProvider>
  );
}

class ErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean }> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('ATS Buddy encountered a rendering error:', error, info.componentStack);
  }
  render() {
    if (this.state.hasError)
      return (
        <main className="app-error">
          <span className="eyebrow">LET’S TRY THAT AGAIN</span>
          <h1>
            A small hiccup.
            <br />
            Not a dead end.
          </h1>
          <p>
            Something unexpected happened. Reload to start fresh.
            <br />
            Any real resume in this tab will need to be selected again.
          </p>
          <Button onClick={() => window.location.reload()}>
            <RefreshCw size={15} />
            Reload ATS Buddy
          </Button>
        </main>
      );
    return this.props.children;
  }
}

export default function App() {
  return (
    <ErrorBoundary>
      <WorkspaceProvider>
        <Application />
      </WorkspaceProvider>
    </ErrorBoundary>
  );
}
