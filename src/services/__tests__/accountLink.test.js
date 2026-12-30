const mockStorage = {};
const mockAuth = {
  linkIdentity: jest.fn(), signInWithIdToken: jest.fn(), signInWithOAuth: jest.fn(),
  exchangeCodeForSession: jest.fn(), getSession: jest.fn(), setSession: jest.fn(), signOut: jest.fn(),
};
const mockCounts = {};
const mockOldClient = {
  auth: { setSession: jest.fn(), refreshSession: jest.fn() }, rpc: jest.fn(),
  from: (table) => ({ select: () => ({ eq: async (_, id) => ({ count: mockCounts[`${id}:${table}`] ?? mockCounts[table] ?? 0, error: null }) }) }),
};
let mockPrevious;
jest.mock('../recoveryKey', () => ({
  getPreviousAccount: async () => mockPrevious,
  savePreviousAccount: async (account) => { mockPrevious = account; },
  forgetPreviousAccount: async () => { mockPrevious = null; },
  skipPreviousAccount: async () => { mockPrevious = mockPrevious?.older ?? null; },
}));
let mockOnline;
const mockCalls = [];
jest.mock('../connectivity', () => ({ onReconnect: jest.fn(() => () => {}), isOnline: async () => mockOnline }));
const mockOpen = jest.fn();
const mockMigrate = jest.fn();
let mockUser;

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: async (key) => mockStorage[key] ?? null,
  setItem: async (key, value) => { mockStorage[key] = value; },
  removeItem: async (key) => { delete mockStorage[key]; },
}));
jest.mock('expo-web-browser', () => ({ openAuthSessionAsync: (...args) => mockOpen(...args) }));
jest.mock('expo-crypto', () => ({
  randomUUID: () => 'nonce', digestStringAsync: async () => 'hashed', CryptoDigestAlgorithm: { SHA256: 'SHA-256' },
}));
jest.mock('expo-apple-authentication', () => ({
  AppleAuthenticationScope: { EMAIL: 1 }, isAvailableAsync: async () => true,
  signInAsync: async () => ({ identityToken: 'apple-token' }),
}));
jest.mock('@supabase/supabase-js', () => ({ createClient: () => mockOldClient }));
jest.mock('../supabase', () => ({
  SUPABASE_LIVE: true, SUPABASE_URL: 'https://example.supabase.co', SUPABASE_ANON: 'anon',
  supabase: { auth: mockAuth }, ensureDeviceSession: async () => mockUser,
  getStoredUser: async () => mockUser, rememberDeviceUser: jest.fn(),
}));
jest.mock('../migrateLocalToServer', () => ({ migrateLocalToServer: () => mockMigrate() }));
jest.mock('../offlineQueue', () => ({ isBackfillDone: async () => true, flushOfflineQueue: async () => { mockCalls.push('flush'); } }));
jest.mock('../../utils/notifications', () => ({
  registerAndSavePushToken: jest.fn(async () => 'push-token'),
  unregisterPushToken: jest.fn(async () => { mockCalls.push('unregister'); }),
}));
jest.mock('../../utils/analytics', () => ({ setAnalyticsContext: jest.fn() }));

const {
  declinePreviousAccount, findPreviousRecords, getLinkedAccount, linkAccount, removeReplacedAccount,
  restorePreviousAccount, signOutAccount, switchToExistingAccount,
} = require('../accountLink');

const { onReconnect } = require('../connectivity');
const { registerAndSavePushToken } = require('../../utils/notifications');

const KEY = '@albor_replaced_session';
const oauth = { data: { url: 'https://accounts.example' }, error: null };
let warnSpy;

beforeEach(() => {
  jest.clearAllMocks();
  Object.keys(mockStorage).forEach((key) => delete mockStorage[key]);
  warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
  mockOnline = true;
  mockCalls.length = 0;
  mockUser = { id: 'anon-user', is_anonymous: true };
  Object.keys(mockCounts).forEach((key) => delete mockCounts[key]);
  mockPrevious = { userId: 'before', refresh_token: 'old', lang: 'tr' };
  mockOldClient.auth.refreshSession.mockResolvedValue({ data: { session: { access_token: 'a2', refresh_token: 'new' } }, error: null });
  mockAuth.linkIdentity.mockResolvedValue(oauth);
  mockAuth.signInWithOAuth.mockResolvedValue(oauth);
  mockAuth.getSession.mockResolvedValue({ data: { session: { user: mockUser, access_token: 'a', refresh_token: 'r' } } });
  mockAuth.exchangeCodeForSession.mockImplementation(async () => {
    mockUser = { id: 'real-user' };
    return { data: { user: mockUser }, error: null };
  });
  mockOldClient.auth.setSession.mockResolvedValue({ error: null });
  mockOldClient.rpc.mockResolvedValue({ error: null });
  mockMigrate.mockResolvedValue({ migrated: true });
});
afterEach(() => warnSpy.mockRestore());

it('links Google with the one-time code from the callback', async () => {
  mockOpen.mockResolvedValue({ type: 'success', url: 'albor://auth/callback?code=abc' });
  await expect(linkAccount('google')).resolves.toEqual({ status: 'linked' });
  expect(mockAuth.exchangeCodeForSession).toHaveBeenCalledWith('abc', undefined);
});

it('changes nothing when the reader closes the browser', async () => {
  mockOpen.mockResolvedValue({ type: 'cancel' });
  await expect(linkAccount('google')).resolves.toEqual({ status: 'cancelled' });
  expect(mockAuth.exchangeCodeForSession).not.toHaveBeenCalled();
});

it.each(['?', '#'])('reports an account that already has records (%s)', async (mark) => {
  mockOpen.mockResolvedValue({ type: 'success', url: `albor://auth/callback${mark}error=server_error&error_code=identity_already_exists` });
  await expect(linkAccount('google')).resolves.toEqual({ status: 'exists', credential: null });
  expect(mockAuth.signInWithOAuth).not.toHaveBeenCalled();
});

it('reuses the Apple credential when switching to the existing account', async () => {
  mockAuth.linkIdentity.mockResolvedValue({ error: { code: 'identity_already_exists' } });
  const { status, credential } = await linkAccount('apple');
  expect(status).toBe('exists');
  mockAuth.signInWithIdToken.mockImplementation(async () => { mockUser = { id: 'real-user' }; return { data: { user: mockUser } }; });
  await expect(switchToExistingAccount('apple', credential)).resolves.toEqual({ status: 'merged' });
  expect(mockAuth.signInWithIdToken).toHaveBeenCalledWith({ provider: 'apple', token: 'apple-token', nonce: 'nonce' });
});

it('deletes the replaced anonymous account only after the merge', async () => {
  mockOpen.mockResolvedValue({ type: 'success', url: 'albor://auth/callback?code=abc' });
  mockMigrate.mockImplementation(async () => { expect(mockOldClient.rpc).not.toHaveBeenCalled(); return { migrated: true }; });
  await expect(switchToExistingAccount('google')).resolves.toEqual({ status: 'merged' });
  expect(mockOldClient.auth.setSession).toHaveBeenCalledWith({ access_token: 'a', refresh_token: 'r' });
  expect(mockOldClient.rpc).toHaveBeenCalledWith('delete_my_account');
  expect(mockStorage[KEY]).toBeUndefined();
});

it('keeps the replaced account when the merge did not finish', async () => {
  mockOpen.mockResolvedValue({ type: 'success', url: 'albor://auth/callback?code=abc' });
  mockMigrate.mockResolvedValue({ migrated: false, reason: 'error' });
  await expect(switchToExistingAccount('google')).resolves.toEqual({ status: 'pending' });
  expect(mockOldClient.rpc).not.toHaveBeenCalled();
  expect(JSON.parse(mockStorage[KEY]).userId).toBe('anon-user');
});

it('never deletes the account in use, or a linked one', async () => {
  mockStorage[KEY] = JSON.stringify({ userId: 'anon-user' });
  await removeReplacedAccount();
  expect(mockOldClient.rpc).not.toHaveBeenCalled();
  expect(mockStorage[KEY]).toBeUndefined();

  mockAuth.getSession.mockResolvedValue({ data: { session: { user: { id: 'linked', is_anonymous: false } } } });
  mockOpen.mockResolvedValue({ type: 'success', url: 'albor://auth/callback?code=abc' });
  await switchToExistingAccount('google');
  expect(mockOldClient.rpc).not.toHaveBeenCalled();
});

it('shows the linked provider, not an anonymous account', async () => {
  await expect(getLinkedAccount()).resolves.toBeNull();
  mockUser = { id: 'u', email: 'a@example.com', app_metadata: { providers: ['google'] } };
  await expect(getLinkedAccount()).resolves.toEqual({ provider: 'google', email: 'a@example.com' });
});

describe('after a reinstall', () => {
  it('reports the earlier records and keeps the replaced token', async () => {
    mockCounts.user_reads = 3;
    await expect(findPreviousRecords()).resolves.toEqual({ lang: 'tr' });
    expect(mockPrevious.refresh_token).toBe('new');
  });

  it('asks nothing when the earlier account is empty or gone', async () => {
    await expect(findPreviousRecords()).resolves.toBeNull();
    expect(mockPrevious).toBeNull();

    mockPrevious = { userId: 'before', refresh_token: 'old' };
    mockOldClient.auth.refreshSession.mockResolvedValue({ data: {}, error: { status: 400 } });
    await expect(findPreviousRecords()).resolves.toBeNull();
    expect(mockPrevious).toBeNull();
  });

  it('offers the older account when the newer one is empty', async () => {
    mockPrevious = { userId: 'empty', refresh_token: 'e', older: { userId: 'before', refresh_token: 'old', lang: 'tr' } };
    mockCounts['before:user_reads'] = 2;
    await expect(findPreviousRecords()).resolves.toEqual({ lang: 'tr' });
    expect(mockPrevious.userId).toBe('before');
  });

  it('keeps the key when the server cannot be reached', async () => {
    mockOldClient.auth.refreshSession.mockResolvedValue({ data: {}, error: { name: 'AuthRetryableFetchError' } });
    await expect(findPreviousRecords()).resolves.toBeNull();
    await expect(restorePreviousAccount()).resolves.toEqual({ status: 'error' });
    expect(mockPrevious.refresh_token).toBe('old');
  });

  it('does not ask again after "start fresh", but can still load', async () => {
    mockCounts.user_reads = 3;
    await declinePreviousAccount();
    await expect(findPreviousRecords()).resolves.toBeNull();

    mockAuth.setSession.mockImplementation(async () => { mockUser = { id: 'before' }; return { data: { user: mockUser }, error: null }; });
    await expect(restorePreviousAccount()).resolves.toEqual({ status: 'merged' });
    expect(mockAuth.setSession).toHaveBeenCalledWith({ access_token: 'a2', refresh_token: 'new' });
    expect(mockOldClient.rpc).toHaveBeenCalledWith('delete_my_account'); // the new, empty account
    expect(mockPrevious).toBeNull();
  });
});

describe('signing out', () => {
  beforeEach(() => {
    mockUser = { id: 'linked', app_metadata: { providers: ['apple'] } };
    mockAuth.signOut.mockImplementation(async () => {
      mockCalls.push('signOut');
      mockUser = { id: 'guest', is_anonymous: true };
      return { error: null };
    });
  });

  it('sends waiting records first, then copies the phone\'s records to a guest account', async () => {
    mockMigrate.mockImplementation(async () => { mockCalls.push(`migrate:${mockUser.id}`); return { migrated: true }; });
    await expect(signOutAccount()).resolves.toEqual({ status: 'signed_out' });
    expect(mockCalls).toEqual(['flush', 'unregister', 'signOut', 'migrate:guest']);
    expect(mockAuth.signOut).toHaveBeenCalledWith({ scope: 'local' });
    expect(registerAndSavePushToken).toHaveBeenLastCalledWith('guest');
    expect(mockOldClient.rpc).not.toHaveBeenCalled(); // the linked account stays
  });

  it('stays signed in without a connection', async () => {
    mockOnline = false;
    await expect(signOutAccount()).resolves.toEqual({ status: 'error' });
    expect(mockAuth.signOut).not.toHaveBeenCalled();
  });

  it('retries on reconnect when the guest account could not be prepared', async () => {
    mockMigrate.mockResolvedValue({ migrated: false, reason: 'error' });
    await expect(signOutAccount()).resolves.toEqual({ status: 'signed_out' });
    expect(onReconnect).toHaveBeenCalledTimes(1);
  });
});
