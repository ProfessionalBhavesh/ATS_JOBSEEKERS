import { afterEach, describe, expect, it, vi } from 'vitest';

async function api(enabled: boolean) {
  vi.resetModules();
  vi.stubEnv('VITE_API_ENABLED', String(enabled));
  return import('../services/api');
}
const json = (value: unknown) =>
  new Response(JSON.stringify(value), { headers: { 'Content-Type': 'application/json' } });

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('honest service states', () => {
  it('does not send requests when integrations are disabled', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const service = await api(false);
    await expect(service.fetchJobs(['React'], 'Developer')).rejects.toThrow('isn’t connected');
    await expect(service.fetchLearningVideos(['Docker'])).rejects.toThrow('isn’t connected');
    await expect(service.fetchOllamaStatus()).rejects.toThrow('isn’t connected');
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it('rejects an HTML fallback instead of treating it as successful data', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValue(
          new Response('<html></html>', { headers: { 'Content-Type': 'text/html' } }),
        ),
    );
    const service = await api(true);
    await expect(service.fetchOllamaStatus()).rejects.toThrow('unexpected response');
  });
  it('does not accept malformed or contradictory model states', async () => {
    const service = await api(true);
    for (const state of [null, { ready: 'yes' }, { installed: false, ready: true, model: null }]) {
      vi.stubGlobal('fetch', vi.fn().mockResolvedValue(json(state)));
      await expect(service.fetchOllamaStatus()).rejects.toThrow('invalid status');
    }
  });
  it('only consumes videos with real-provider URL shapes and complete metadata', async () => {
    const valid = {
      id: 'backend-video',
      title: 'Backend-supplied title',
      channel: 'Backend-supplied channel',
      thumbnailUrl: 'https://i.ytimg.com/vi/backend-video/hqdefault.jpg',
      youtubeUrl: 'https://www.youtube.com/watch?v=backend-video',
      skill: 'Docker',
      durationSeconds: 600,
    };
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        json({
          videos: [
            valid,
            { ...valid, id: 'invalid-host', youtubeUrl: 'https://example.com/watch' },
            { ...valid, id: 'no-title', title: undefined },
          ],
        }),
      ),
    );
    const service = await api(true);
    const result = await service.fetchLearningVideos(['Docker']);
    expect(result).toHaveLength(1);
    expect(result[0]).toEqual(valid);
  });
  it('confirms ready status after the model stream ends', async () => {
    const progress = vi.fn();
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValueOnce(
          new Response('{"status":"success"}\n', {
            headers: { 'Content-Type': 'application/x-ndjson' },
          }),
        )
        .mockResolvedValueOnce(json({ installed: true, ready: false, model: null })),
    );
    const service = await api(true);
    await expect(service.downloadModel(progress, new AbortController().signal)).rejects.toThrow(
      'not ready',
    );
    expect(progress).toHaveBeenCalledWith({ status: 'success' });
  });
  it('returns successful installation only after a successful status check', async () => {
    const state = { installed: true, ready: true, model: 'real-installed-model' };
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValueOnce(
          new Response('{"status":"pulling","completed":5,"total":10}\n{"status":"success"}\n'),
        )
        .mockResolvedValueOnce(json(state)),
    );
    const service = await api(true);
    await expect(service.downloadModel(vi.fn(), new AbortController().signal)).resolves.toEqual(
      state,
    );
  });
});
