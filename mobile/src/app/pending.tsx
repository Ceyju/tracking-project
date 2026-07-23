import { useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { ActionButton, BrandHeader, Panel, Screen, StatusPill } from '@/components/ui';
import { fonts, palette } from '@/constants/theme';
import { useSession } from '@/providers/session';

export default function PendingScreen() {
  const { registered } = useLocalSearchParams<{ registered?: string }>();
  const { user, refreshUser, signOut } = useSession();
  const [busy, setBusy] = useState(false);
  const check = async () => { setBusy(true); const current = await refreshUser(); setBusy(false); if (current?.approval_status === 'approved') router.replace('/(app)'); };
  if (!user && registered === '1') return <Screen><BrandHeader code="AUTH/03" title="Request received" /><Panel><StatusPill tone="amber">Awaiting approval</StatusPill><Text style={styles.title}>Your registration is waiting for dispatch approval.</Text><Text style={styles.copy}>Return to login to check your approval state. No location is collected before you clock in.</Text></Panel><ActionButton label="Return to login" onPress={() => router.replace('/login')} /></Screen>;
  const status = user?.approval_status ?? 'pending';
  return <Screen><BrandHeader code="AUTH/03" title="Access review" /><Panel><StatusPill tone={user?.approval_status === 'rejected' ? 'failure' : 'amber'}>{status}</StatusPill><Text style={styles.title}>{user?.name}, your field access is not active yet.</Text><Text style={styles.copy}>{user?.rejection_reason ?? 'Dispatch will review your employee details. Use the button below after an administrator approves your account.'}</Text><Text style={styles.meta}>{user?.employee_id} / {user?.email}</Text><ActionButton label="Check approval status" onPress={check} busy={busy} /><ActionButton label="Sign out" tone="paper" onPress={async () => { await signOut(); router.replace('/login'); }} /></Panel></Screen>;
}

const styles = StyleSheet.create({
  title: { color: palette.paperBright, fontFamily: fonts.display, fontSize: 28, lineHeight: 31, fontWeight: '800', textTransform: 'uppercase' },
  copy: { color: palette.muted, fontSize: 15, lineHeight: 23 },
  meta: { color: palette.signal, fontFamily: fonts.mono, fontSize: 9, letterSpacing: 1, textTransform: 'uppercase' },
});
