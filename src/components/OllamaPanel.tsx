import { useEffect, useRef, useState } from 'react';
import {
  ArrowDownToLine,
  ArrowUpRight,
  Check,
  Cpu,
  LoaderCircle,
  RefreshCw,
  X,
} from 'lucide-react';
import type { ModelProgress, OllamaStatus } from '../types';
import {
  configuredModel,
  downloadModel,
  fetchOllamaStatus,
  servicesEnabled,
} from '../services/api';
import { cn, errorMessage } from '../lib/utils';
import { Button, InfoTip } from './ui';

export function OllamaPanel() {
  const [status, setStatus] = useState<OllamaStatus | null>(null);
  const [checking, setChecking] = useState(servicesEnabled);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState('');
  const [progress, setProgress] = useState<ModelProgress | null>(null);
  const controller = useRef<AbortController | null>(null);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    if (servicesEnabled)
      fetchOllamaStatus()
        .then((result) => {
          if (alive.current) setStatus(result);
        })
        .catch((err: unknown) => {
          if (alive.current) setError(errorMessage(err));
        })
        .finally(() => {
          if (alive.current) setChecking(false);
        });
    return () => {
      alive.current = false;
      controller.current?.abort();
    };
  }, []);
  const checkConnection = async () => {
    setChecking(true);
    setError('');
    try {
      const result = await fetchOllamaStatus();
      if (alive.current) setStatus(result);
    } catch (err) {
      if (alive.current) setError(errorMessage(err));
    } finally {
      if (alive.current) setChecking(false);
    }
  };
  const startDownload = async () => {
    setDownloading(true);
    setError('');
    setProgress(null);
    const abort = new AbortController();
    controller.current = abort;
    try {
      const result = await downloadModel((update) => {
        if (alive.current) setProgress(update);
      }, abort.signal);
      if (alive.current) setStatus(result);
    } catch (err) {
      if (alive.current)
        setError(
          abort.signal.aborted
            ? 'Download stopped. You can try again whenever you’re ready.'
            : errorMessage(err),
        );
    } finally {
      if (alive.current) setDownloading(false);
    }
  };
  const percent =
    progress?.total && progress.completed !== undefined
      ? Math.max(0, Math.min(100, Math.round((progress.completed / progress.total) * 100)))
      : null;
  const isGemini =
    configuredModel.toLowerCase().includes('gemini') ||
    Boolean(status?.version?.toLowerCase().includes('gemini'));
  const modelBrand = isGemini ? 'Gemini' : 'Ollama';
  return (
    <section className="ollama-panel" aria-labelledby="ollama-title">
      <div className="ollama-heading">
        <span className="ollama-icon">
          <Cpu size={20} strokeWidth={1.5} />
        </span>
        <div>
          <h2 id="ollama-title">
            {isGemini ? 'AI MODEL — GEMINI' : 'LOCAL MODEL — OLLAMA'}{' '}
            <InfoTip label={isGemini ? 'About the Gemini model' : 'About the local model'}>
              {isGemini
                ? 'Optional. The built-in browser checks work without a model. Powered by Google AI Studio Gemini API.'
                : 'Optional. The built-in browser checks work without a model. Model downloads require a real, connected Ollama backend.'}
            </InfoTip>
          </h2>
          <p>
            {checking
              ? 'Checking your connection…'
              : status?.ready
                ? `${status.model} · ready on your machine`
                : status?.installed
                  ? `${configuredModel} · ${isGemini ? 'connecting…' : 'model not downloaded'}`
                  : 'A little more intelligence. Entirely on your terms.'}
          </p>
        </div>
      </div>
      <div className="ollama-bottom">
        <span className={cn('connection-status', status?.ready && 'is-ready')}>
          <span className="status-dot" />
          {checking
            ? 'Checking'
            : status?.ready
              ? 'Model ready'
              : status?.installed
                ? `${modelBrand} connected`
                : 'Not connected'}
        </span>
        <div className="ollama-actions">
          <button
            className="icon-button"
            aria-label={`Check ${modelBrand} connection`}
            disabled={checking || downloading}
            onClick={checkConnection}
          >
            <RefreshCw size={14} className={checking ? 'spin' : ''} />
          </button>
          {status?.ready ? (
            <span className="model-ready">
              <Check size={14} />
              Installed
            </span>
          ) : (
            <Button
              variant="secondary"
              size="sm"
              disabled={checking || downloading}
              onClick={startDownload}
            >
              {downloading ? (
                <LoaderCircle size={14} className="spin" />
              ) : (
                <ArrowDownToLine size={14} />
              )}
              {downloading
                ? percent === null
                  ? isGemini
                    ? 'Connecting…'
                    : 'Downloading…'
                  : `${percent}%`
                : isGemini
                  ? 'Connect Model'
                  : 'Download Model'}
            </Button>
          )}
          {downloading && (
            <button
              className="icon-button"
              aria-label={`Cancel ${modelBrand} download`}
              onClick={() => controller.current?.abort()}
            >
              <X size={14} />
            </button>
          )}
        </div>
      </div>
      {downloading && (
        <div className="model-progress">
          <progress max="100" value={percent ?? undefined} aria-label="Model download progress" />
          <span>{progress?.status || `Connecting to ${modelBrand}…`}</span>
        </div>
      )}
      {error && (
        <div className="ollama-error" role="alert">
          <p>{error}</p>
          <a
            href={isGemini ? 'https://aistudio.google.com/' : 'https://ollama.com/download'}
            target="_blank"
            rel="noopener noreferrer"
          >
            {modelBrand} setup <ArrowUpRight size={12} />
          </a>
        </div>
      )}
    </section>
  );
}
