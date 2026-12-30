let mockLocales;
jest.mock('expo-localization', () => ({ getLocales: () => mockLocales }));

import { getDeviceLang } from '../locale';

test.each([
  [[{ languageCode: 'tr' }], 'tr'],
  [[{ languageCode: 'de' }, { languageCode: 'en' }], 'de'],
  [[{ languageCode: 'fr' }], 'en'],
  [[], 'en'],
])('%j opens the app in %s', (locales, lang) => {
  mockLocales = locales;
  expect(getDeviceLang()).toBe(lang);
});
