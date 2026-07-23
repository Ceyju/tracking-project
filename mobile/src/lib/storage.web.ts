import type { Assignment, Session } from './types';
import { DeviceSetupError } from './errors';

const SESSION_KEY = 'mkgeo.session';
const QUEUE_KEY = 'mkgeo.queue';
const LOCATION_KEY = 'mkgeo.pending-locations';
const SEQUENCE_KEY = 'mkgeo.device-sequence';
const memory = new Map<string, string>();

function get(key: string) {
  try {
    if (typeof localStorage !== 'undefined') return localStorage.getItem(key);
    return memory.get(key) ?? null;
  } catch {
    throw new DeviceSetupError('Browser storage is blocked. Enable site data to use the Windows preview.');
  }
}

function set(key: string, value: string) {
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(key, value);
    else memory.set(key, value);
  } catch {
    throw new DeviceSetupError('Browser storage is blocked. Enable site data to use the Windows preview.');
  }
}

function remove(key: string) {
  try {
    if (typeof localStorage !== 'undefined') localStorage.removeItem(key);
    else memory.delete(key);
  } catch {
    throw new DeviceSetupError('Browser storage is blocked. Enable site data to use the Windows preview.');
  }
}

// Browser storage exists only for Windows UI preview; native builds use
// SecureStore and SQLite through storage.native.ts.
export async function loadSession(): Promise<Session | null> {
  const raw = get(SESSION_KEY);
  return raw ? JSON.parse(raw) : null;
}

export async function saveSession(session: Session) {
  set(SESSION_KEY, JSON.stringify(session));
}

export async function clearSession() {
  remove(SESSION_KEY);
}

function queueKey(userId: number) {
  return `${QUEUE_KEY}.${userId}`;
}

export async function cacheQueue(queue: Assignment[], userId: number) {
  set(queueKey(userId), JSON.stringify(queue));
}

export async function loadCachedQueue(userId: number): Promise<Assignment[]> {
  const raw = get(queueKey(userId));
  return raw ? JSON.parse(raw) : [];
}

export async function clearCachedQueue(userId: number) {
  remove(queueKey(userId));
}

export type PendingLocation = {
  latitude: number;
  longitude: number;
  accuracy: number | null;
  captured_at: string;
};

export async function appendLocations(points: PendingLocation[]) {
  const current = await pendingLocations();
  set(LOCATION_KEY, JSON.stringify([...current, ...points].slice(-500)));
}

export async function pendingLocations(): Promise<PendingLocation[]> {
  const raw = get(LOCATION_KEY);
  return raw ? JSON.parse(raw) : [];
}

export async function clearLocations() {
  remove(LOCATION_KEY);
}

export async function nextDeviceSequence() {
  const next = Number(get(SEQUENCE_KEY) ?? 0) + 1;
  set(SEQUENCE_KEY, String(next));
  return next;
}
