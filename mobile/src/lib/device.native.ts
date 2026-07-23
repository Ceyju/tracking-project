import * as Crypto from 'expo-crypto';
import * as Device from 'expo-device';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { DeviceSetupError } from './errors';

const INSTALLATION_KEY = 'mkgeo.installation-id';

export async function getInstallationId() {
  try {
    const existing = await SecureStore.getItemAsync(INSTALLATION_KEY);
    if (existing) return existing;
    const created = Crypto.randomUUID();
    await SecureStore.setItemAsync(INSTALLATION_KEY, created);
    return created;
  } catch {
    throw new DeviceSetupError('Secure device storage is unavailable. Check the app installation and try again.');
  }
}

export async function getDevicePayload() {
  return {
    installation_id: await getInstallationId(),
    platform: Platform.OS === 'ios' ? 'ios' : 'android',
    device_name: Device.deviceName ?? Device.modelName ?? 'Mobile device',
    app_version: '2.0.0',
  } as const;
}
