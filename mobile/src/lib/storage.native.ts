import * as SecureStore from 'expo-secure-store';
import Storage from 'expo-sqlite/kv-store';
import type { Assignment, Session } from './types';
import { DeviceSetupError } from './errors';

// Native persistence uses the device keychain/Keystore and SQLite.

const SESSION_KEY = 'mkgeo.session';
const QUEUE_KEY = 'mkgeo.queue';
const LOCATION_KEY = 'mkgeo.pending-locations';
const SEQUENCE_KEY = 'mkgeo.device-sequence';

export async function loadSession(): Promise<Session | null> {
  try {
    const raw = await SecureStore.getItemAsync(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    throw new DeviceSetupError('Secure session storage is unavailable. Check the app installation and try again.');
  }
}

export async function saveSession(session: Session) {
  try {
    await SecureStore.setItemAsync(SESSION_KEY, JSON.stringify(session));
  } catch {
    throw new DeviceSetupError('Secure session storage is unavailable. Check the app installation and try again.');
  }
}

export async function clearSession() {
  try {
    await SecureStore.deleteItemAsync(SESSION_KEY);
  } catch {
    throw new DeviceSetupError('Secure session storage is unavailable. Check the app installation and try again.');
  }
}

function queueKey(userId: number) {
  return `${QUEUE_KEY}.${userId}`;
}

export async function cacheQueue(queue: Assignment[], userId: number) {
  await Storage.setItem(queueKey(userId), JSON.stringify(queue));
}

export async function loadCachedQueue(userId: number): Promise<Assignment[]> {
  const raw = await Storage.getItem(queueKey(userId));
  return raw ? JSON.parse(raw) : [];
}

export async function clearCachedQueue(userId: number) {
  await Storage.removeItem(queueKey(userId));
}

export type PendingLocation = { latitude: number; longitude: number; accuracy: number | null; captured_at: string };

export async function appendLocations(points: PendingLocation[]) {
  const current = await pendingLocations();
  await Storage.setItem(LOCATION_KEY, JSON.stringify([...current, ...points].slice(-500)));
}

export async function pendingLocations(): Promise<PendingLocation[]> {
  const raw = await Storage.getItem(LOCATION_KEY);
  return raw ? JSON.parse(raw) : [];
}

export async function clearLocations() {
  await Storage.removeItem(LOCATION_KEY);
}

export async function nextDeviceSequence() {
  const raw = await Storage.getItem(SEQUENCE_KEY);
  const next = Number(raw ?? 0) + 1;
  await Storage.setItem(SEQUENCE_KEY, String(next));
  return next;
}
