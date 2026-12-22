import { afterEach, describe, expect, it, vi } from 'vitest';
import api, { SESSION_TOKEN_KEY } from './api.js';

describe('API client authentication handling', () => {
  const originalAdapter = api.defaults.adapter;
  let onUnauthorized;

  afterEach(() => {
    api.defaults.adapter = originalAdapter;
    window.sessionStorage.clear();
    if (onUnauthorized) window.removeEventListener('interntrack:unauthorized', onUnauthorized);
    onUnauthorized = undefined;
  });

  it('clears an expired session and announces unauthorized responses', async () => {
    onUnauthorized = vi.fn();
    window.addEventListener('interntrack:unauthorized', onUnauthorized);
    window.sessionStorage.setItem(SESSION_TOKEN_KEY, 'test-only-session-token');
    api.defaults.adapter = async (config) => {
      throw Object.assign(new Error('Unauthorized'), {
        config,
        response: { status: 401, config, data: { error: { message: 'Unauthorized' } }, headers: {} },
      });
    };

    await expect(api.get('/protected')).rejects.toMatchObject({ response: { status: 401 } });
    expect(window.sessionStorage.getItem(SESSION_TOKEN_KEY)).toBeNull();
    expect(onUnauthorized).toHaveBeenCalledOnce();
    window.removeEventListener('interntrack:unauthorized', onUnauthorized);
  });
});
