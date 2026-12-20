import AsyncStorage from '@react-native-async-storage/async-storage';
import { getYolumRoute } from '../constants/yolumRoutes';

// The reader's active Yolum route. Local only: the server career state accepts
// just the legacy path ids, so this choice is not synced across devices yet.
const KEY = '@albor_yolum_route_v1';

/** Resolves to the saved route id, or null when none was chosen. Rejects when storage fails. */
export const loadActiveRoute = async () => {
  const id = await AsyncStorage.getItem(KEY);
  return getYolumRoute(id) ? id : null;
};

export const saveActiveRoute = async (id) => {
  if (!getYolumRoute(id)) throw new Error(`[yolumRouteStore] Unknown route: ${id}`);
  await AsyncStorage.setItem(KEY, id);
  return id;
};
