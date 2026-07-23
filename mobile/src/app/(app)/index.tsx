import { useCallback, useEffect, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import NetInfo from '@react-native-community/netinfo';
import { router, useFocusEffect } from 'expo-router';
import { ActionButton, BrandHeader, Divider, Panel, Screen, StatusPill } from '@/components/ui';
import { fonts, palette, spacing } from '@/constants/theme';
import { ApiError, mobileApi } from '@/lib/api';
import { cacheQueue, loadCachedQueue } from '../../lib/storage';
import { eventPayload, flushPendingLocations, startShiftTracking, stopShiftTracking } from '@/lib/tracking';
import type { Assignment, Shift } from '@/lib/types';
import { useSession } from '@/providers/session';

export default function FieldDashboard() {
  const { user, signOut } = useSession();
  const [shift, setShift] = useState<Shift | null>(null);
  const [queue, setQueue] = useState<Assignment[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    try {
      const [current, assignments] = await Promise.all([mobileApi.currentShift(), mobileApi.queue()]);
      setShift(current); setQueue(assignments); if (user) await cacheQueue(assignments, user.id);
      if (current) flushPendingLocations().catch(() => undefined);
    } catch (error) {
      if (error instanceof ApiError) {
        setQueue([]);
        setNotice(error.message);
        return;
      }
      setQueue(user ? await loadCachedQueue(user.id) : []);
      setNotice('Offline view — showing the latest saved queue.');
    }
  }, [user]);

  useFocusEffect(useCallback(() => { load(); }, [load]));
  useEffect(() => NetInfo.addEventListener((state) => { if (state.isConnected && shift) flushPendingLocations().catch(() => undefined); }), [shift]);
  useEffect(() => {
    if (!shift) return;
    const timer = setInterval(async () => { try { await mobileApi.heartbeat(await eventPayload()); await flushPendingLocations(); } catch { /* background points remain queued */ } }, 5 * 60_000);
    return () => clearInterval(timer);
  }, [shift]);

  const toggleShift = async () => {
    setBusy(true); setNotice('');
    try {
      if (shift) {
        const ended = await mobileApi.clockOut(await eventPayload());
        await stopShiftTracking(); setShift(null); setNotice(`Shift closed at ${formatTime(ended.clocked_out_at)}.`);
      } else {
        const started = await mobileApi.clockIn(await eventPayload());
        setShift(started);
        try { await startShiftTracking(); } catch (error) { setNotice(error instanceof Error ? `${error.message} Keep the app open for foreground updates.` : 'Background tracking needs permission.'); }
      }
    } catch (error) { setNotice(error instanceof ApiError ? error.message : 'Shift action failed. Check location and network access.'); }
    finally { setBusy(false); }
  };

  return <Screen scroll={false}><BrandHeader code="FIELD/01" title="Route desk" right={<StatusPill tone={shift ? 'success' : 'amber'}>{shift ? 'Clocked in' : 'Off shift'}</StatusPill>} /><ScrollView refreshControl={<RefreshControl refreshing={refreshing} tintColor={palette.signal} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} />} contentContainerStyle={styles.body}><Panel><View style={styles.identity}><View style={styles.avatar}><Text style={styles.avatarText}>{user?.name.charAt(0)}</Text></View><View style={styles.identityText}><Text style={styles.name}>{user?.name}</Text><Text style={styles.meta}>{user?.employee_id} / FIELD MANAGER</Text></View></View><Divider /><View style={styles.shiftRow}><View><Text style={styles.label}>{shift ? 'SHIFT STARTED' : 'TIME STATUS'}</Text><Text style={styles.shiftTime}>{shift ? formatTime(shift.clocked_in_at) : 'Not clocked in'}</Text></View><Text style={styles.live}>{shift ? '● LIVE' : '○ IDLE'}</Text></View><ActionButton label={shift ? 'Clock out' : 'Clock in and share location'} tone={shift ? 'paper' : 'signal'} onPress={toggleShift} busy={busy} /></Panel>{notice ? <View style={styles.notice}><Text style={styles.noticeText}>{notice}</Text></View> : null}<View style={styles.sectionHead}><View><Text style={styles.label}>ASSIGNMENT QUEUE</Text><Text style={styles.sectionTitle}>{queue.length} CLIENT{queue.length === 1 ? '' : 'S'} REMAINING</Text></View><Text style={styles.queueCode}>Q/{String(queue.length).padStart(2, '0')}</Text></View>{queue.length ? queue.map((assignment, index) => <AssignmentCard key={assignment.id} assignment={assignment} locked={!shift || (index > 0 && assignment.state !== 'active')} />) : <Panel><Text style={styles.emptyTitle}>Queue clear.</Text><Text style={styles.emptyCopy}>New client assignments from dispatch will appear here.</Text></Panel>}<Pressable style={styles.signOut} onPress={async () => { await signOut(); router.replace('/login'); }}><Text style={styles.signOutText}>SIGN OUT OF DEVICE</Text></Pressable></ScrollView></Screen>;
}

function AssignmentCard({ assignment, locked }: { assignment: Assignment; locked: boolean }) {
  const active = assignment.state === 'active';
  return <Pressable disabled={locked && !active} onPress={() => router.push({ pathname: '/(app)/assignment/[id]', params: { id: String(assignment.id) } })} style={({ pressed }) => [styles.card, active && styles.cardActive, locked && styles.cardLocked, pressed && styles.pressed]}><View style={styles.routeRail}><Text style={styles.position}>{String(assignment.queue_position).padStart(2, '0')}</Text><View style={[styles.rail, active && styles.railActive]} /></View><View style={styles.cardBody}><View style={styles.cardTop}><Text style={styles.type}>{assignment.assignment_type} / {assignment.priority}</Text><StatusPill tone={active ? 'success' : locked ? 'amber' : 'signal'}>{active ? 'In progress' : locked ? 'Queued' : 'Next'}</StatusPill></View><Text style={styles.client}>{assignment.client_name}</Text><Text style={styles.address} numberOfLines={2}>{assignment.address}</Text><Text style={styles.tracking}>{assignment.tracking_number} {locked && !active ? ' / COMPLETE EARLIER CLIENT FIRST' : ' / OPEN BRIEF →'}</Text></View></Pressable>;
}

function formatTime(value: string | null) { return value ? new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit' }).format(new Date(value)) : '—'; }

const styles = StyleSheet.create({
  body: { gap: spacing.md, paddingBottom: spacing.xl },
  identity: { flexDirection: 'row', alignItems: 'center', gap: 12 }, avatar: { width: 48, height: 48, backgroundColor: palette.signal, alignItems: 'center', justifyContent: 'center' }, avatarText: { color: palette.console, fontFamily: fonts.display, fontSize: 25, fontWeight: '900' }, identityText: { flex: 1 },
  name: { color: palette.paperBright, fontFamily: fonts.display, fontSize: 22, fontWeight: '800', textTransform: 'uppercase' }, meta: { color: palette.muted, fontFamily: fonts.mono, fontSize: 9, letterSpacing: 1.1 },
  shiftRow: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }, label: { color: palette.muted, fontFamily: fonts.mono, fontSize: 9, fontWeight: '800', letterSpacing: 1.3 }, shiftTime: { color: palette.paperBright, fontFamily: fonts.display, fontSize: 25, fontWeight: '800', textTransform: 'uppercase', marginTop: 3 }, live: { color: palette.signal, fontFamily: fonts.mono, fontSize: 10, fontWeight: '800', letterSpacing: 1 },
  notice: { borderLeftWidth: 3, borderColor: palette.amber, backgroundColor: '#2A2418', padding: 13 }, noticeText: { color: palette.paper, fontSize: 13, lineHeight: 19 },
  sectionHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', paddingTop: spacing.sm }, sectionTitle: { color: palette.paperBright, fontFamily: fonts.display, fontSize: 23, fontWeight: '800', marginTop: 3 }, queueCode: { color: palette.signal, fontFamily: fonts.mono, fontSize: 14, fontWeight: '800' },
  card: { minHeight: 150, flexDirection: 'row', borderWidth: 1, borderColor: palette.line, backgroundColor: palette.raised }, cardActive: { borderColor: palette.success }, cardLocked: { opacity: 0.62 }, pressed: { opacity: 0.8 },
  routeRail: { width: 48, borderRightWidth: 1, borderColor: palette.line, alignItems: 'center' }, position: { color: palette.paper, fontFamily: fonts.mono, fontWeight: '800', fontSize: 11, marginTop: 17 }, rail: { flex: 1, width: 2, backgroundColor: palette.line, marginTop: 9 }, railActive: { backgroundColor: palette.success },
  cardBody: { flex: 1, padding: 15, gap: 7 }, cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }, type: { color: palette.amber, fontFamily: fonts.mono, fontSize: 9, fontWeight: '800', letterSpacing: 1, textTransform: 'uppercase' }, client: { color: palette.paperBright, fontFamily: fonts.display, fontSize: 24, lineHeight: 26, fontWeight: '900', textTransform: 'uppercase' }, address: { color: palette.muted, fontSize: 13, lineHeight: 18 }, tracking: { color: palette.signal, fontFamily: fonts.mono, fontSize: 8, letterSpacing: .6, marginTop: 'auto' },
  emptyTitle: { color: palette.paperBright, fontFamily: fonts.display, fontSize: 26, fontWeight: '800', textTransform: 'uppercase' }, emptyCopy: { color: palette.muted, fontSize: 14 },
  signOut: { minHeight: 48, alignItems: 'center', justifyContent: 'center' }, signOutText: { color: palette.muted, fontFamily: fonts.mono, fontSize: 9, letterSpacing: 1.2 },
});
