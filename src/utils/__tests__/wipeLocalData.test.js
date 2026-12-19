import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { wipeLocalData } from '../wipeLocalData';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'));

const mockDeleted = [];
let mockDirExists = true;
let mockDeleteError = null;
jest.mock('expo-file-system', () => ({
  Paths: { cache: 'file:///cache' },
  Directory: class {
    constructor(...parts) { this.uri = parts.join('/'); }
    get exists() { return mockDirExists; }
    delete() {
      if (mockDeleteError) throw mockDeleteError;
      mockDeleted.push(this.uri);
    }
  },
}));

const originalOS = Platform.OS;

beforeEach(async () => {
  mockDeleted.length = 0;
  mockDirExists = true;
  mockDeleteError = null;
  await AsyncStorage.clear();
  await AsyncStorage.multiSet([
    ['story_audio_list_1456', '[{"uri":"file:///cache/ExpoAudio/recording-1.m4a"}]'],
    ['story_audio_12', 'file:///old.m4a'],
    ['@albor_recent_searches', '["habit"]'],
    ['@albor_in_progress_stories', '[{"id":"1456"}]'],
    ['@albor_learning_milestones_v1', '{}'],
    ['@albor_install_at', '1700000000000'],
    ['@albor_referral_claimed', '1'],
  ]);
});

afterEach(() => { Platform.OS = originalOS; });

test('removes every stored key except the install time and the referral flag', async () => {
  await wipeLocalData();
  expect((await AsyncStorage.getAllKeys()).sort()).toEqual(['@albor_install_at', '@albor_referral_claimed']);
});

test.each([
  ['ios', 'file:///cache/ExpoAudio'],
  ['android', 'file:///cache/Audio'],
])('deletes the voice recording files on %s', async (os, dir) => {
  Platform.OS = os;
  await wipeLocalData();
  expect(mockDeleted).toEqual([dir]);
});

test('works when nothing was ever recorded', async () => {
  mockDirExists = false;
  await wipeLocalData();
  expect(mockDeleted).toEqual([]);
});

test('reports a failed file deletion and keeps the recording list', async () => {
  mockDeleteError = new Error('busy');
  await expect(wipeLocalData()).rejects.toThrow('busy');
  expect(await AsyncStorage.getItem('story_audio_list_1456')).not.toBeNull();
});
