let mockStoredSession = null;
const mockAuth = {
  storageKey: 'auth-key',
  getSession: jest.fn(), getUser: jest.fn(), signInAnonymously: jest.fn(), signOut: jest.fn(),
  onAuthStateChange: jest.fn(),
};
const mockUpsert = jest.fn(() => ({ select: () => ({ single: async () => ({ data: {}, error: null }) }) }));

jest.mock('react-native-url-polyfill/auto', () => ({}));
jest.mock('@supabase/supabase-js', () => ({
  createClient: () => ({ auth: mockAuth, from: () => ({ upsert: mockUpsert }) }),
}));
jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: async (key) => (key === 'auth-key' ? mockStoredSession : 'device-1'), setItem: async () => {},
}));
jest.mock('expo-application', () => ({}));
jest.mock('expo-constants', () => ({
  expoConfig: { extra: { supabase: { url: 'https://example.supabase.co', anonKey: 'anon', enabled: true } } },
}));

const { ensureDeviceSession, getStoredUserId } = require('../supabase');

beforeEach(() => {
  jest.clearAllMocks();
  mockAuth.getSession.mockResolvedValue({ data: { session: null } });
  mockAuth.getUser.mockResolvedValue({ data: {}, error: null });
  mockAuth.signOut.mockResolvedValue({ error: null });
  mockAuth.signInAnonymously.mockResolvedValue({ data: { user: { id: 'new-user' } }, error: null });
});

it('opens one anonymous account for concurrent callers', async () => {
  const users = await Promise.all([ensureDeviceSession(), ensureDeviceSession()]);
  expect(users.map((u) => u.id)).toEqual(['new-user', 'new-user']);
  expect(mockAuth.signInAnonymously).toHaveBeenCalledTimes(1);
  expect(mockUpsert).toHaveBeenCalledWith(expect.objectContaining({ id: 'new-user', device_id: 'device-1' }));
});

it('reuses the stored session, also when the check fails for another reason', async () => {
  mockAuth.getSession.mockResolvedValue({ data: { session: { user: { id: 'old-user' } } } });
  mockAuth.getUser.mockResolvedValue({ data: {}, error: { message: 'Network request failed' } });
  await expect(ensureDeviceSession()).resolves.toEqual({ id: 'old-user' });
  expect(mockAuth.signInAnonymously).not.toHaveBeenCalled();
});

it('replaces a session whose account was deleted on the server', async () => {
  mockAuth.getSession.mockResolvedValue({ data: { session: { user: { id: 'deleted' } } } });
  mockAuth.getUser.mockResolvedValue({ data: {}, error: { code: 'user_not_found' } });
  await expect(ensureDeviceSession()).resolves.toEqual({ id: 'new-user' });
  expect(mockAuth.signOut).toHaveBeenCalledWith({ scope: 'local' });
});

it('keeps the account when an expired token cannot be refreshed offline', async () => {
  mockStoredSession = JSON.stringify({ user: { id: 'old-user' } });
  mockAuth.getSession.mockResolvedValue({ data: { session: null }, error: { name: 'AuthRetryableFetchError' } });
  await expect(ensureDeviceSession()).resolves.toEqual({ id: 'old-user' });
  await expect(getStoredUserId()).resolves.toBe('old-user');
  expect(mockAuth.signInAnonymously).not.toHaveBeenCalled();
});
