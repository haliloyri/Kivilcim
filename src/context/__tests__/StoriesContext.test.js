import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';

let mockCatalog;
let mockOnlineFirst;
let mockConnectivity;
jest.mock('@react-native-async-storage/async-storage', () => ({ getItem: async () => null, setItem: async () => {} }));
jest.mock('../ThemeContext', () => ({ useTheme: () => ({ lang: 'tr' }) }));
jest.mock('../../services/supabase', () => ({ SUPABASE_LIVE: true }));
jest.mock('../../services/contentSync', () => ({ syncContentFromSupabase: jest.fn(async () => ({ changed: true })) }));
jest.mock('../../services/storiesCache', () => ({ clearStoriesCache: async () => {} }));
jest.mock('../../services/connectivity', () => ({
  isOnline: async () => true, onReconnect: () => () => {},
  onConnectivityChange: (callback) => { mockConnectivity = callback; return () => {}; },
}));
jest.mock('../../services/remoteStories', () => ({
  shouldReadStoriesOnline: async () => mockOnlineFirst,
  fetchRemoteCatalog: jest.fn(async () => mockCatalog()),
}));
jest.mock('../../db/db', () => ({
  waitForData: async () => {},
  getStoriesForLang: jest.fn(async () => [{ id: 1, title: 'phone' }]),
  getCategoriesFromDb: async () => [], getParentCategories: async () => [], getAgendaPathsForLang: async () => [],
}));

const { StoriesProvider, useStories } = require('../StoriesContext');
const { getStoriesForLang } = require('../../db/db');
const { syncContentFromSupabase } = require('../../services/contentSync');

const server = () => ({ stories: [{ id: 2, title: 'server' }], categories: [], parentCategories: [], agendaPaths: [] });
let seen;
const Probe = () => { seen = useStories(); return null; };
const mount = () => act(async () => { TestRenderer.create(<StoriesProvider><Probe /></StoriesProvider>); });

beforeEach(() => {
  mockOnlineFirst = true;
  mockCatalog = server;
  jest.clearAllMocks();
  jest.spyOn(console, 'warn').mockImplementation(() => {});
  jest.spyOn(console, 'error').mockImplementation(() => {});
});

it('shows the server lists and never the phone copy, also after the background sync', async () => {
  await mount();
  expect(seen).toMatchObject({ stories: [{ title: 'server' }], storiesLoading: false, errorMsg: null, contentLang: 'tr' });
  expect(syncContentFromSupabase).toHaveBeenCalledTimes(1);
  expect(getStoriesForLang).not.toHaveBeenCalled();
});

it('shows an error, not the phone copy, when the server refuses', async () => {
  mockCatalog = () => { throw new Error('stories: permission denied'); };
  await mount();
  expect(seen).toMatchObject({ stories: [], storiesLoading: false, errorMsg: 'stories: permission denied' });
  expect(getStoriesForLang).not.toHaveBeenCalled();
});

it('uses the phone copy without a connection and switches to the server on reconnect', async () => {
  syncContentFromSupabase.mockRejectedValueOnce(new Error('Network request failed'));
  mockCatalog = () => { throw new Error('Network request failed'); };
  await mount();
  expect(seen.stories).toEqual([expect.objectContaining({ title: 'phone' })]);
  mockCatalog = server;
  await act(async () => { mockConnectivity(true); });
  expect(seen.stories).toEqual([expect.objectContaining({ title: 'server' })]);
});

it('shows the phone copy first when the flag is off', async () => {
  mockOnlineFirst = false;
  await mount();
  expect(seen.stories).toEqual([expect.objectContaining({ title: 'phone' })]);
});
