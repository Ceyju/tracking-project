import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, type TextInputProps, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { fonts, palette, spacing } from '@/constants/theme';

export function Screen({ children, scroll = true }: { children: ReactNode; scroll?: boolean }) {
  const content = <View style={styles.content}>{children}</View>;
  return <SafeAreaView style={styles.safe}>{scroll ? <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">{content}</ScrollView> : content}</SafeAreaView>;
}

export function BrandHeader({ code, title, right }: { code: string; title: string; right?: ReactNode }) {
  return <View style={styles.header}><View><Text style={styles.eyebrow}>{code} / MOBILE NETWORK</Text><Text style={styles.title}>{title}</Text></View>{right}</View>;
}

export function Panel({ children, tone = 'dark' }: { children: ReactNode; tone?: 'dark' | 'paper' }) {
  return <View style={[styles.panel, tone === 'paper' && styles.panelPaper]}>{children}</View>;
}

export function Label({ children }: { children: ReactNode }) { return <Text style={styles.label}>{children}</Text>; }

export function Field({ label, error, ...props }: TextInputProps & { label: string; error?: string }) {
  return <View style={styles.fieldWrap}><Label>{label}</Label><TextInput placeholderTextColor={palette.muted} style={styles.input} {...props} />{error ? <Text style={styles.error}>{error}</Text> : null}</View>;
}

export function ActionButton({ label, onPress, busy = false, disabled = false, tone = 'signal' }: { label: string; onPress: () => void; busy?: boolean; disabled?: boolean; tone?: 'signal' | 'paper' | 'danger' }) {
  return <Pressable accessibilityRole="button" disabled={disabled || busy} onPress={onPress} style={({ pressed }) => [styles.button, tone === 'paper' && styles.buttonPaper, tone === 'danger' && styles.buttonDanger, (disabled || busy) && styles.disabled, pressed && styles.pressed]}>{busy ? <ActivityIndicator color={tone === 'paper' ? palette.ink : palette.console} /> : <Text style={[styles.buttonText, tone === 'paper' && styles.buttonTextPaper]}>{label}</Text>}</Pressable>;
}

export function StatusPill({ children, tone = 'signal' }: { children: ReactNode; tone?: 'signal' | 'amber' | 'success' | 'failure' }) {
  const color = palette[tone];
  return <View style={[styles.pill, { borderColor: color }]}><View style={[styles.dot, { backgroundColor: color }]} /><Text style={[styles.pillText, { color }]}>{children}</Text></View>;
}

export function Divider() { return <View style={styles.divider} />; }

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: palette.console },
  scroll: { flexGrow: 1 },
  content: { flexGrow: 1, padding: spacing.md, gap: spacing.md, backgroundColor: palette.console },
  header: { minHeight: 72, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingBottom: spacing.md, borderBottomWidth: 1, borderColor: palette.line },
  eyebrow: { color: palette.signal, fontFamily: fonts.mono, fontSize: 9, fontWeight: '700', letterSpacing: 1.7 },
  title: { color: palette.paperBright, fontFamily: fonts.display, fontSize: 27, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 1.2, marginTop: 3 },
  panel: { borderWidth: 1, borderColor: palette.line, backgroundColor: palette.raised, padding: spacing.md, gap: spacing.md },
  panelPaper: { backgroundColor: palette.paper, borderColor: palette.paperBright },
  fieldWrap: { gap: 7 },
  label: { color: palette.muted, fontFamily: fonts.mono, fontSize: 9, fontWeight: '700', letterSpacing: 1.3, textTransform: 'uppercase' },
  input: { minHeight: 50, borderWidth: 1, borderColor: palette.line, backgroundColor: palette.console, color: palette.paperBright, paddingHorizontal: 14, fontFamily: fonts.body, fontSize: 16 },
  error: { color: '#EF8E87', fontSize: 12, lineHeight: 17 },
  button: { minHeight: 50, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18, backgroundColor: palette.signal, borderWidth: 1, borderColor: palette.signal },
  buttonPaper: { backgroundColor: palette.paper, borderColor: palette.paperBright },
  buttonDanger: { backgroundColor: palette.failure, borderColor: palette.failure },
  buttonText: { color: palette.console, fontFamily: fonts.mono, fontSize: 11, fontWeight: '800', letterSpacing: 1.3, textTransform: 'uppercase' },
  buttonTextPaper: { color: palette.ink },
  disabled: { opacity: 0.45 }, pressed: { opacity: 0.8 },
  pill: { minHeight: 28, flexDirection: 'row', alignItems: 'center', gap: 7, borderWidth: 1, paddingHorizontal: 9, alignSelf: 'flex-start' },
  dot: { width: 6, height: 6 },
  pillText: { fontFamily: fonts.mono, fontSize: 9, fontWeight: '800', letterSpacing: 1.1, textTransform: 'uppercase' },
  divider: { height: 1, backgroundColor: palette.line },
});
