import * as Crypto from 'expo-crypto';
import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import { Platform } from 'react-native';
import { mobileApi } from './api';
import { getInstallationId } from './device';
import { appendLocations, clearLocations, nextDeviceSequence, pendingLocations } from './storage';
import type { Coordinates } from './types';

export const LOCATION_TASK = 'mkgeo-shift-location';

TaskManager.defineTask(LOCATION_TASK, async ({ data, error }) => {
  if (error || !data) return;
  const locations = (data as { locations: Location.LocationObject[] }).locations ?? [];
  await appendLocations(locations.map((point) => ({
    latitude: point.coords.latitude,
    longitude: point.coords.longitude,
    accuracy: point.coords.accuracy,
    captured_at: new Date(point.timestamp).toISOString(),
  })));
  try {
    const queued = await pendingLocations();
    if (queued.length) {
      await mobileApi.sendLocations(queued);
      await clearLocations();
    }
  } catch {
    // The next background or foreground heartbeat retries the persisted batch.
  }
});

export async function currentCoordinates(): Promise<Coordinates> {
  const foreground = await Location.requestForegroundPermissionsAsync();
  if (!foreground.granted) throw new Error('Location permission is required to record work time.');
  const location = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
  return { latitude: location.coords.latitude, longitude: location.coords.longitude, accuracy: location.coords.accuracy };
}

export async function startShiftTracking() {
  if (Platform.OS === 'web') return;
  const foreground = await Location.requestForegroundPermissionsAsync();
  if (!foreground.granted) throw new Error('Foreground location permission was not granted.');
  const background = await Location.requestBackgroundPermissionsAsync();
  if (!background.granted) throw new Error('Background location permission is required while clocked in.');
  if (await Location.hasStartedLocationUpdatesAsync(LOCATION_TASK)) return;
  await Location.startLocationUpdatesAsync(LOCATION_TASK, {
    accuracy: Location.Accuracy.High,
    timeInterval: 60_000,
    distanceInterval: 30,
    deferredUpdatesInterval: 60_000,
    pausesUpdatesAutomatically: false,
    showsBackgroundLocationIndicator: true,
    foregroundService: {
      notificationTitle: 'MK/GEO shift tracking active',
      notificationBody: 'Your work location is visible to dispatch while you are clocked in.',
      notificationColor: '#22B8CB',
    },
  });
}

export async function stopShiftTracking() {
  if (Platform.OS !== 'web' && await Location.hasStartedLocationUpdatesAsync(LOCATION_TASK)) {
    await Location.stopLocationUpdatesAsync(LOCATION_TASK);
  }
}

export async function eventPayload() {
  const position = await currentCoordinates();
  return {
    installation_id: await getInstallationId(),
    event_uuid: Crypto.randomUUID(),
    device_sequence: await nextDeviceSequence(),
    client_occurred_at: new Date().toISOString(),
    latitude: position.latitude,
    longitude: position.longitude,
  };
}

export async function flushPendingLocations() {
  const points = await pendingLocations();
  if (!points.length) return 0;
  const result = await mobileApi.sendLocations(points);
  await clearLocations();
  return result.accepted;
}
