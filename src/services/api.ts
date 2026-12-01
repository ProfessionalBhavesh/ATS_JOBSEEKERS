import type {
  Analysis,
  Job,
  JobDescription,
  LearningVideo,
  ModelProgress,
  OllamaStatus,
} from '../types';
import { safeExternalUrl } from '../lib/utils';

export const servicesEnabled = import.meta.env.VITE_API_ENABLED === 'true';
const configuredBase = import.meta.env.VITE_API_BASE_PATH || '/api';
const API_BASE = /^\/(?!\/)[a-zA-Z0-9/._-]*$/.test(configuredBase)
  ? configuredBase.replace(/\/$/, '')
  : '/api';
export const configuredModel = import.meta.env.VITE_OLLAMA_MODEL || 'llama3.2:3b';

export class ServiceUnavailableError extends Error {
  constructor(service: string) {
    super(`${service} isn’t connected yet. Your resume and local analysis are still available.`);
    this.name = 'ServiceUnavailableError';
  }
}

async function request<T>(
  path: string,
  service: string,
  options?: RequestInit & { timeoutMs?: number },
): Promise<T> {
  if (!servicesEnabled) throw new ServiceUnavailableError(service);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), options?.timeoutMs ?? 30_000);
  const onAbort = () => controller.abort();
  options?.signal?.addEventListener('abort', onAbort, { once: true });
  if (options?.signal?.aborted) controller.abort();
  try {
    const response = await fetch(`${API_BASE}${path}`, {
      ...options,
      signal: controller.signal,
      headers: { Accept: 'application/json', ...options?.headers },
    });
    if (!response.ok)
      throw new Error(
        `${service} couldn’t complete the request (${response.status}). Please try again later.`,
      );
    if (!response.headers.get('content-type')?.includes('application/json'))
      throw new Error(
        `${service} returned an unexpected response. Please check the backend connection.`,
      );
    return (await response.json()) as T;
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError')
      throw new Error(`${service} took too long to respond. Please try again.`);
    if (error instanceof TypeError)
      throw new Error(`${service} couldn’t be reached. Check your connection and try again.`);
    throw error;
  } finally {
    clearTimeout(timeout);
    options?.signal?.removeEventListener('abort', onAbort);
  }
}

export async function fetchJobs(
  skills: string[],
  title: string,
  signal?: AbortSignal,
): Promise<Job[]> {
  const params = new URLSearchParams({ skills: skills.join(','), title });
  const data = await request<{ jobs: Job[] }>(`/jobs?${params}`, 'Job recommendations', { signal });
  if (!Array.isArray(data.jobs)) throw new Error('The job service returned an invalid response.');
  return data.jobs
    .filter(
      (job) =>
        typeof job.id === 'string' &&
        typeof job.title === 'string' &&
        typeof job.company === 'string' &&
        typeof job.location === 'string' &&
        typeof job.source === 'string' &&
        typeof job.employment === 'string' &&
        ['Remote', 'Hybrid', 'On-site'].includes(job.workType) &&
        typeof job.match === 'number' &&
        Number.isFinite(job.match) &&
        job.match >= 0 &&
        job.match <= 100 &&
        safeExternalUrl(job.url),
    )
    .map((job) => ({
      ...job,
      monogram: job.company.slice(0, 1),
      salary: typeof job.salary === 'string' ? job.salary : null,
      description: typeof job.description === 'string' ? job.description : '',
      skills: Array.isArray(job.skills)
        ? job.skills.filter((skill): skill is string => typeof skill === 'string')
        : [],
      url: safeExternalUrl(job.url),
    }));
}

export async function fetchLearningVideos(
  skills: string[],
  signal?: AbortSignal,
): Promise<LearningVideo[]> {
  const params = new URLSearchParams({ skills: skills.join(',') });
  const data = await request<{ videos: LearningVideo[] }>(
    `/learning/videos?${params}`,
    'Learning recommendations',
    { signal },
  );
  if (!Array.isArray(data.videos))
    throw new Error('The learning service returned an invalid response.');
  return data.videos
    .filter(
      (video) =>
        typeof video.id === 'string' &&
        typeof video.title === 'string' &&
        typeof video.channel === 'string' &&
        typeof video.skill === 'string' &&
        safeExternalUrl(video.youtubeUrl, ['youtube.com', 'youtu.be']) &&
        safeExternalUrl(video.thumbnailUrl, ['ytimg.com', 'youtube.com']),
    )
    .map((video) => ({
      ...video,
      durationSeconds:
        typeof video.durationSeconds === 'number' &&
        Number.isFinite(video.durationSeconds) &&
        video.durationSeconds > 0
          ? video.durationSeconds
          : undefined,
    }));
}

export async function analyzeResumeWithAI(
  text: string,
  file: { name: string; size: number; pages: number },
  target: JobDescription | null,
  signal?: AbortSignal,
): Promise<Analysis> {
  const words = text.trim().split(/\s+/).length;
  const payload = {
    text,
    file: { ...file, words },
    target,
  };
  const data = await request<{ analysis: Analysis }>('/resume/analyze', 'AI Resume Analysis', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal,
    timeoutMs: 45_000,
  });
  return data.analysis;
}

export async function fetchOllamaStatus(): Promise<OllamaStatus> {
  const result = await request<OllamaStatus>('/ollama/status', 'Ollama');
  if (
    !result ||
    typeof result.installed !== 'boolean' ||
    typeof result.ready !== 'boolean' ||
    (result.model !== null && typeof result.model !== 'string') ||
    (result.ready && (!result.installed || !result.model?.trim()))
  )
    throw new Error('Ollama returned an invalid status.');
  return result;
}

export async function downloadModel(
  onProgress: (progress: ModelProgress) => void,
  signal: AbortSignal,
): Promise<OllamaStatus> {
  if (!servicesEnabled) throw new ServiceUnavailableError('Ollama');
  let response: Response;
  try {
    response = await fetch(`${API_BASE}/ollama/pull`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/x-ndjson' },
      body: JSON.stringify({ model: configuredModel }),
      signal,
    });
  } catch (error) {
    if (error instanceof TypeError)
      throw new Error('Ollama couldn’t be reached. Check your connection and try again.');
    throw error;
  }
  if (!response.ok || !response.body)
    throw new Error('The model download couldn’t start. Check that Ollama is running.');
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let pending = '';
  const consume = (line: string) => {
    if (!line.trim()) return;
    let progress: ModelProgress & { error?: string };
    try {
      progress = JSON.parse(line) as ModelProgress & { error?: string };
    } catch {
      throw new Error('Ollama returned an invalid progress event.');
    }
    if (progress.error) throw new Error(progress.error);
    if (typeof progress.status !== 'string')
      throw new Error('Ollama returned an invalid progress event.');
    onProgress(progress);
  };
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      pending += decoder.decode(value, { stream: true });
      const lines = pending.split('\n');
      pending = lines.pop() || '';
      lines.forEach(consume);
    }
    pending += decoder.decode();
    consume(pending);
  } finally {
    reader.releaseLock();
  }
  const status = await fetchOllamaStatus();
  if (!status.ready)
    throw new Error(
      'The download ended, but the model is not ready. Check the Ollama service and retry.',
    );
  return status;
}
