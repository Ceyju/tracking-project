import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { ApiError } from '@/lib/api';
import { ApiConnectionError, DeviceSetupError } from '@/lib/errors';
import { useSession } from '@/providers/session';
import { ActionButton, BrandHeader, Field, Panel, Screen } from '@/components/ui';
import { fonts, palette, spacing } from '@/constants/theme';

export default function LoginScreen() {
  const { signIn } = useSession();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setBusy(true); setError('');
    try {
      const user = await signIn(email.trim(), password);
      router.replace(user.approval_status === 'approved' ? '/(app)' : '/pending');
    } catch (exception) {
      if (exception instanceof ApiError || exception instanceof ApiConnectionError || exception instanceof DeviceSetupError) {
        setError(exception.message);
      } else {
        setError('Sign-in could not be completed. Try again.');
      }
    } finally { setBusy(false); }
  };

  return <Screen><BrandHeader code="AUTH/01" title="Field access" /><View style={styles.hero}><Text style={styles.kicker}>DISPATCH NETWORK / SECURE ENTRY</Text><Text style={styles.headline}>Your route starts here.</Text><Text style={styles.copy}>Welcome to the Dispatch Network Field Application.</Text></View><Panel><Field label="Work email" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" /><Field label="Password" value={password} onChangeText={setPassword} secureTextEntry autoComplete="current-password" />{error ? <Text style={styles.error}>{error}</Text> : null}<ActionButton label="Log in to field network" onPress={submit} busy={busy} disabled={!email || !password} /></Panel><Pressable style={styles.register} onPress={() => router.push('/register')}><Text style={styles.registerTop}>NEW FIELD MANAGER?</Text><Text style={styles.registerMain}>Register for approval →</Text></Pressable><Text style={styles.privacy}>Location is shared with dispatch only while you are logged in.</Text></Screen>;
}

const styles = StyleSheet.create({
  hero: { paddingVertical: spacing.lg, gap: spacing.sm },
  kicker: { color: palette.amber, fontFamily: fonts.mono, fontSize: 9, fontWeight: '800', letterSpacing: 1.5 },
  headline: { color: palette.paperBright, fontFamily: fonts.display, fontSize: 38, lineHeight: 40, fontWeight: '900', textTransform: 'uppercase' },
  copy: { color: palette.muted, fontFamily: fonts.body, fontSize: 15, lineHeight: 23, maxWidth: 460 },
  error: { color: '#EF8E87', fontSize: 13, lineHeight: 18 },
  register: { minHeight: 72, borderWidth: 1, borderColor: palette.signal, padding: spacing.md, justifyContent: 'center' },
  registerTop: { color: palette.muted, fontFamily: fonts.mono, fontSize: 9, letterSpacing: 1.3 },
  registerMain: { color: palette.signal, fontFamily: fonts.display, fontSize: 22, fontWeight: '800', textTransform: 'uppercase', marginTop: 3 },
  privacy: { color: palette.muted, fontFamily: fonts.mono, fontSize: 9, lineHeight: 15, letterSpacing: 0.5, textAlign: 'center', paddingHorizontal: spacing.md },
});
