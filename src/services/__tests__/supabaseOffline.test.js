const mockCreateClient = jest.fn(() => ({ auth: { onAuthStateChange: jest.fn() } }));

jest.mock('react-native-url-polyfill/auto', () => ({}));
jest.mock('@supabase/supabase-js', () => ({ createClient: (...args) => mockCreateClient(...args) }));
jest.mock('@react-native-async-storage/async-storage', () => ({}));
jest.mock('expo-application', () => ({}));

const loadWithConfig = (supabaseConfig) => {
  jest.resetModules();
  mockCreateClient.mockClear();
  jest.doMock('expo-constants', () => ({ expoConfig: { extra: { supabase: supabaseConfig } } }));
  return require('../supabase');
};

describe('Supabase offline switch', () => {
  const realConfig = { url: 'https://example.supabase.co', anonKey: 'real-anon-key' };

  it('stays offline when enabled is false, even with real url and key', () => {
    const { SUPABASE_LIVE } = loadWithConfig({ ...realConfig, enabled: false });
    expect(SUPABASE_LIVE).toBe(false);
    const [url, , options] = mockCreateClient.mock.calls[0];
    expect(url).toBe('https://placeholder.supabase.co');
    expect(options.auth.autoRefreshToken).toBe(false);
  });

  it('keeps narration lookups available in offline mode, without the auth client', async () => {
    const { AUDIO_LOOKUP_LIVE, invokeAudioUrl } = loadWithConfig({ ...realConfig, enabled: false });
    expect(AUDIO_LOOKUP_LIVE).toBe(true);

    const payload = { available: true, url: 'https://r2.example/a', expiresAt: 1 };
    global.fetch = jest.fn().mockResolvedValue({ ok: true, json: async () => payload });
    const result = await invokeAudioUrl({ storyId: 1456, lang: 'tr' });

    expect(result).toEqual({ data: payload, error: null });
    const [url, init] = global.fetch.mock.calls[0];
    expect(url).toBe('https://example.supabase.co/functions/v1/audio-url');
    expect(init.method).toBe('POST');
    expect(init.headers.apikey).toBe('real-anon-key');
    expect(init.headers.Authorization).toBe('Bearer real-anon-key');
    expect(JSON.parse(init.body)).toEqual({ storyId: 1456, lang: 'tr' });
  });

  it('reports a failed offline narration lookup as an error', async () => {
    const { invokeAudioUrl } = loadWithConfig({ ...realConfig, enabled: false });
    global.fetch = jest.fn().mockResolvedValue({ ok: false, status: 500 });
    const { data, error } = await invokeAudioUrl({ storyId: 1, lang: 'tr' });
    expect(data).toBeNull();
    expect(error).toBeInstanceOf(Error);
  });

  it('turns narration lookups off when there are no real credentials', () => {
    const { AUDIO_LOOKUP_LIVE } = loadWithConfig({ url: '', anonKey: '', enabled: false });
    expect(AUDIO_LOOKUP_LIVE).toBe(false);
  });

  it('goes live with real url and key when enabled is not false', () => {
    const { SUPABASE_LIVE } = loadWithConfig(realConfig);
    expect(SUPABASE_LIVE).toBe(true);
    expect(mockCreateClient.mock.calls[0][2].auth.autoRefreshToken).toBe(true);
  });
});
