jest.mock('expo-notifications', () => ({
  getPermissionsAsync: jest.fn().mockResolvedValue({ status: 'granted' }),
  getExpoPushTokenAsync: jest.fn().mockResolvedValue({ data: 'ExponentPushToken[x]' }),
  setNotificationChannelAsync: jest.fn().mockResolvedValue(),
  AndroidImportance: { HIGH: 4 },
}));
jest.mock('expo-constants', () => ({ __esModule: true, default: { isDevice: true, expoConfig: {} } }));
jest.mock('../../db/db', () => ({ getReadHistory: jest.fn().mockResolvedValue([]) }));
jest.mock('../analytics', () => ({ ANALYTICS_EVENTS: {}, trackEvent: jest.fn() }));
jest.mock('../notificationImages', () => ({
  getNotificationAttachments: jest.fn(),
  clearNotificationImageCache: jest.fn(),
}));
jest.mock('../../services/supabase', () => ({
  SUPABASE_LIVE: false,
  upsertPushToken: jest.fn(),
  removePushToken: jest.fn(),
}));

import * as Notifications from 'expo-notifications';
import { registerAndSavePushToken } from '../notifications';

it('does not fetch an Expo push token while Supabase is offline', async () => {
  await expect(registerAndSavePushToken('u1')).resolves.toBeNull();
  expect(Notifications.getExpoPushTokenAsync).not.toHaveBeenCalled();
});
