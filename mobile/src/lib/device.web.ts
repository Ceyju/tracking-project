import * as Crypto from 'expo-crypto';
import { DeviceSetupError } from './errors';

const INSTALLATION_KEY = 'mkgeo.installation-id';

function browserStorage(): Storage {
  if (typeof window === 'undefined' || !window.localStorage) {
    throw new DeviceSetupError('Browser storage is unavailable. Enable site data to use the Windows preview.');
  }

  return window.localStorage;
}

export async function getInstallationId() {
  try {
    const storage = browserStorage();
    const existing = storage.getItem(INSTALLATION_KEY);
    if (existing) return existing;

    const created = Crypto.randomUUID();
    storage.setItem(INSTALLATION_KEY, created);
    return created;
  } catch (error) {
    if (error instanceof DeviceSetupError) throw error;
    throw new DeviceSetupError('Browser storage is blocked. Enable site data to use the Windows preview.');
  }
}

export async function getDevicePayload() {
  return {
    installation_id: await getInstallationId(),
    platform: 'web',
    device_name: 'Windows web preview',
    app_version: '2.0.0',
  } as const;
}
