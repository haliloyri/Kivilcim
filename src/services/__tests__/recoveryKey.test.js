const mockKeychain = {};
jest.mock('expo-secure-store', () => ({
  getItemAsync: async (key) => mockKeychain[key] ?? null,
  setItemAsync: async (key, value) => { mockKeychain[key] = value; },
  deleteItemAsync: async (key) => { delete mockKeychain[key]; },
}));
jest.mock('@react-native-async-storage/async-storage', () => ({ getItem: async () => 'tr' }));

const { forgetPreviousAccount, getPreviousAccount, mirrorSession, savePreviousAccount, setAsidePreviousAccount, skipPreviousAccount } = require('../recoveryKey');

const session = (id) => ({ user: { id }, refresh_token: `token-${id}` });
beforeEach(() => Object.keys(mockKeychain).forEach((key) => delete mockKeychain[key]));

it('finds the earlier account after a reinstall, also once a new one is open', async () => {
  await mirrorSession('TOKEN_REFRESHED', session('a'));
  await mirrorSession('INITIAL_SESSION', null); // first start after the reinstall
  await setAsidePreviousAccount();
  await mirrorSession('SIGNED_IN', session('b'));
  await expect(getPreviousAccount()).resolves.toEqual({ userId: 'a', refresh_token: 'token-a', lang: 'tr' });
});

it('has nothing to offer after the account was deleted', async () => {
  await mirrorSession('SIGNED_IN', session('a'));
  await mirrorSession('SIGNED_OUT', null);
  await setAsidePreviousAccount();
  await expect(getPreviousAccount()).resolves.toBeNull();
});

it('keeps an unanswered account, puts a declined one behind the newer', async () => {
  await savePreviousAccount({ userId: 'a' });
  await mirrorSession('SIGNED_IN', session('b'));
  await setAsidePreviousAccount();
  expect((await getPreviousAccount()).userId).toBe('a');
  await savePreviousAccount({ userId: 'a', declined: true });
  await setAsidePreviousAccount();
  expect(await getPreviousAccount()).toMatchObject({ userId: 'b', older: { userId: 'a' } });
  await skipPreviousAccount();
  expect(await getPreviousAccount()).toEqual({ userId: 'a' });
  await forgetPreviousAccount();
  await expect(getPreviousAccount()).resolves.toBeNull();
});
