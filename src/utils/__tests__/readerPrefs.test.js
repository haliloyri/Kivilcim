let mockStored;
jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(() => Promise.resolve(mockStored)),
  setItem: jest.fn((key, value) => { mockStored = value; return Promise.resolve(); }),
}));

import { loadReaderPrefs, saveReaderPrefs } from '../readerPrefs';

beforeEach(() => { mockStored = null; });

test('a size and spacing set in the reader are kept, with the nearest named size for Profile', async () => {
  await saveReaderPrefs({ fontSize: 19, lineSpacing: 1.8 });
  expect(await loadReaderPrefs()).toEqual({ textSize: 'large', fontSize: 19, lineSpacing: 1.8, narrationRate: 1 });
});

test('a size picked in Profile replaces the reader size', async () => {
  await saveReaderPrefs({ fontSize: 19 });
  await saveReaderPrefs({ textSize: 'small' });
  expect((await loadReaderPrefs()).fontSize).toBe(15);
});

test('settings stored before the exact size existed still load', async () => {
  mockStored = JSON.stringify({ textSize: 'large', narrationRate: 1.5 });
  expect(await loadReaderPrefs()).toEqual({ textSize: 'large', fontSize: 20, lineSpacing: 1.55, narrationRate: 1.5 });
});
