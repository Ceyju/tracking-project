import { clearSession, loadSession, saveSession } from './storage';
import { getInstallationId } from './device';
import { ApiConnectionError, DeviceSetupError } from './errors';
import type { Assignment, FieldManager, Session, Shift } from './types';

export const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? 'http://127.0.0.1:8000/api/v2/mobile').replace(/\/$/, '');

export class ApiError extends Error {
  constructor(public status: number, message: string, public errors?: Record<string, string[]>) {
    super(message);
  }
}

async function dispatchFetch(path: string, init: RequestInit): Promise<Response> {
  try {
    return await fetch(`${API_URL}${path}`, init);
  } catch {
    throw new ApiConnectionError(`Unable to reach dispatch at ${API_URL}. Confirm Laravel is running and the API address is correct.`);
  }
}

async function decode(response: Response) {
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new ApiError(response.status, body.message || 'The request could not be completed.', body.errors);
  return body;
}

async function refreshSession(session: Session) {
  const response = await dispatchFetch('/auth/refresh', {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify({ refresh_token: session.refresh_token, installation_id: await getInstallationId() }),
  });
  const body = await decode(response);
  await saveSession(body.data);
  return body.data as Session;
}

export async function apiRequest<T>(path: string, init: RequestInit = {}, retry = true): Promise<T> {
  let session = await loadSession();
  const formData = init.body instanceof FormData;
  const headers = new Headers(init.headers);
  headers.set('Accept', 'application/json');
  if (!formData) headers.set('Content-Type', 'application/json');
  if (session?.access_token) headers.set('Authorization', `Bearer ${session.access_token}`);

  let response = await dispatchFetch(path, { ...init, headers });
  if (response.status === 401 && retry && session?.refresh_token && path !== '/auth/refresh') {
    try {
      session = await refreshSession(session);
      headers.set('Authorization', `Bearer ${session.access_token}`);
      response = await dispatchFetch(path, { ...init, headers });
    } catch (error) {
      await clearSession();
      if (error instanceof ApiConnectionError || error instanceof DeviceSetupError) throw error;
      throw new ApiError(401, 'Your session expired. Sign in again.');
    }
  }
  const body = await decode(response);
  return body.data as T;
}

export const mobileApi = {
  register: (payload: Record<string, unknown>) => apiRequest<FieldManager>('/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  login: (payload: Record<string, unknown>) => apiRequest<Session>('/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  me: () => apiRequest<FieldManager>('/me'),
  logout: (installationId: string) => apiRequest<void>('/auth/logout', { method: 'POST', body: JSON.stringify({ installation_id: installationId }) }),
  currentShift: () => apiRequest<Shift | null>('/shifts/current'),
  clockIn: (payload: Record<string, unknown>) => apiRequest<Shift>('/shifts/clock-in', { method: 'POST', body: JSON.stringify(payload) }),
  heartbeat: (payload: Record<string, unknown>) => apiRequest<Shift>('/shifts/heartbeat', { method: 'POST', body: JSON.stringify(payload) }),
  clockOut: (payload: Record<string, unknown>) => apiRequest<Shift>('/shifts/clock-out', { method: 'POST', body: JSON.stringify(payload) }),
  queue: () => apiRequest<Assignment[]>('/queue'),
  assignment: (id: number) => apiRequest<Assignment>(`/assignments/${id}`),
  startAssignment: (id: number, payload: Record<string, unknown>) => apiRequest<Assignment>(`/assignments/${id}/start`, { method: 'POST', body: JSON.stringify(payload) }),
  saveResponses: (id: number, answers: { question_id: number; value: string }[]) => apiRequest(`/assignments/${id}/responses`, { method: 'POST', body: JSON.stringify({ answers }) }),
  sendLocations: (locations: unknown[]) => apiRequest<{ accepted: number }>('/locations/batch', { method: 'POST', body: JSON.stringify({ locations }) }),
  uploadEvidence: (id: number, form: FormData) => apiRequest<{ proof_id: number; finalized_at: string; service_duration_seconds: number; next_assignment_id: number | null }>(`/assignments/${id}/evidence`, { method: 'POST', body: form }),
};
