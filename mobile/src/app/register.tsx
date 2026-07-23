import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { ActionButton, BrandHeader, Field, Panel, Screen } from '@/components/ui';
import { ApiError, mobileApi } from '@/lib/api';
import { ApiConnectionError, DeviceSetupError } from '@/lib/errors';
import { fonts, palette } from '@/constants/theme';

const initial = { name: '', email: '', mobile_number: '', employee_id: '', password: '', password_confirmation: '' };

export default function RegisterScreen() {
  const [form, setForm] = useState(initial);
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const update = (key: keyof typeof form) => (value: string) => setForm((current) => ({ ...current, [key]: value }));
  const submit = async () => {
    setBusy(true); setError('');
    try {
      await mobileApi.register({ ...form, privacy_consent: consent });
      router.replace({ pathname: '/pending', params: { registered: '1' } });
    } catch (exception) {
      if (exception instanceof ApiError) setError(Object.values(exception.errors ?? {}).flat()[0] ?? exception.message);
      else if (exception instanceof ApiConnectionError || exception instanceof DeviceSetupError) setError(exception.message);
      else setError('Registration could not be submitted.');
    } finally { setBusy(false); }
  };
  const complete = Object.values(form).every(Boolean) && consent;
  return <Screen><BrandHeader code="AUTH/02" title="Registration" /><Text style={styles.intro}>Create your field account. Dispatch must approve it before shift tracking or client work becomes available.</Text><Panel><Field label="Full name" value={form.name} onChangeText={update('name')} autoComplete="name" /><Field label="Employee ID" value={form.employee_id} onChangeText={update('employee_id')} autoCapitalize="characters" /><Field label="Mobile number" value={form.mobile_number} onChangeText={update('mobile_number')} keyboardType="phone-pad" autoComplete="tel" /><Field label="Work email" value={form.email} onChangeText={update('email')} keyboardType="email-address" autoCapitalize="none" autoComplete="email" /><Field label="Password" value={form.password} onChangeText={update('password')} secureTextEntry autoComplete="new-password" /><Field label="Confirm password" value={form.password_confirmation} onChangeText={update('password_confirmation')} secureTextEntry autoComplete="new-password" /><Pressable accessibilityRole="checkbox" accessibilityState={{ checked: consent }} style={styles.consent} onPress={() => setConsent((value) => !value)}><View style={[styles.box, consent && styles.boxChecked]}><Text style={styles.tick}>{consent ? '✓' : ''}</Text></View><Text style={styles.consentText}>I consent to work-time and location tracking while clocked in, and understand that submitted evidence is final.</Text></Pressable>{error ? <Text style={styles.error}>{error}</Text> : null}<ActionButton label="Submit for approval" onPress={submit} busy={busy} disabled={!complete} /></Panel><ActionButton label="Back to login" tone="paper" onPress={() => router.replace('/login')} /></Screen>;
}

const styles = StyleSheet.create({
  intro: { color: palette.muted, fontSize: 15, lineHeight: 23 },
  consent: { minHeight: 58, flexDirection: 'row', alignItems: 'center', gap: 12 },
  box: { width: 26, height: 26, borderWidth: 1, borderColor: palette.signal, alignItems: 'center', justifyContent: 'center' },
  boxChecked: { backgroundColor: palette.signal }, tick: { color: palette.console, fontWeight: '900' },
  consentText: { flex: 1, color: palette.paper, fontSize: 13, lineHeight: 19 },
  error: { color: '#EF8E87', fontFamily: fonts.body, fontSize: 13 },
});
