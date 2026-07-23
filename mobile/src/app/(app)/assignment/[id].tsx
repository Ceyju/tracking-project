import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { ActionButton, BrandHeader, Divider, Label, Panel, Screen, StatusPill } from '@/components/ui';
import { fonts, palette, spacing } from '@/constants/theme';
import { ApiError, mobileApi } from '@/lib/api';
import { eventPayload } from '@/lib/tracking';
import type { Assignment, InterviewQuestion } from '@/lib/types';

export default function AssignmentScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const assignmentId = Number(id);
  const [assignment, setAssignment] = useState<Assignment | null>(null);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const returnToQueue = () => router.replace('/(app)');
  const load = useCallback(() => {
    mobileApi.assignment(assignmentId)
      .then(setAssignment)
      .catch((exception) => setError(exception instanceof ApiError ? exception.message : 'Unable to load this assignment.'));
  }, [assignmentId]);
  useEffect(load, [load]);
  if (!assignment && !error) return <Screen><BrandHeader code="FIELD/02" title="Client brief" /><ActivityIndicator color={palette.signal} /></Screen>;
  if (!assignment) return <Screen><BrandHeader code="FIELD/02" title="Client brief" /><Panel><Text style={styles.error}>{error}</Text><ActionButton label="Back to queue" onPress={returnToQueue} /></Panel></Screen>;

  const start = async () => { setBusy(true); setError(''); try { setAssignment(await mobileApi.startAssignment(assignment.id, await eventPayload())); } catch (exception) { setError(exception instanceof ApiError ? exception.message : 'Could not start this visit.'); } finally { setBusy(false); } };
  const proceed = async () => {
    setBusy(true); setError('');
    try {
      if (assignment.assignment_type === 'interview' && assignment.interview_template) {
        const missing = assignment.interview_template.questions.find((question) => question.required && !answers[question.id]?.trim());
        if (missing) throw new Error(`${missing.label} is required.`);
        await mobileApi.saveResponses(assignment.id, assignment.interview_template.questions.map((question) => ({ question_id: question.id, value: answers[question.id] ?? '' })));
      }
      router.push({ pathname: '/(app)/capture/[id]', params: { id: String(assignment.id) } });
    } catch (exception) { setError(exception instanceof Error ? exception.message : 'The client form could not be saved.'); }
    finally { setBusy(false); }
  };

  const active = assignment.state === 'active';
  return <Screen><BrandHeader code="FIELD/02" title="Client brief" right={<StatusPill tone={active ? 'success' : 'amber'}>{active ? 'Timer running' : `Queue ${assignment.queue_position}`}</StatusPill>} /><Pressable onPress={returnToQueue} style={styles.back}><Text style={styles.backText}>← RETURN TO QUEUE</Text></Pressable><Panel><Text style={styles.type}>{assignment.assignment_type} / {assignment.priority}</Text><Text style={styles.client}>{assignment.client_name}</Text><Text style={styles.address}>{assignment.address}</Text><Divider /><View style={styles.metaGrid}><Meta label="Tracking" value={assignment.tracking_number} /><Meta label="Campaign" value={assignment.campaign ?? 'General operations'} /><Meta label="Schedule" value={assignment.scheduled_at ? new Date(assignment.scheduled_at).toLocaleString() : 'Route order'} /></View></Panel>{assignment.items?.length ? <Panel><Text style={styles.panelTitle}>Materials / manifest</Text>{assignment.items.map((item) => <View key={item.id} style={styles.item}><Text style={styles.itemQty}>{item.quantity}×</Text><View style={styles.itemBody}><Text style={styles.itemName}>{item.name}</Text>{item.notes ? <Text style={styles.itemNotes}>{item.notes}</Text> : null}</View></View>)}</Panel> : null}{active && assignment.assignment_type === 'interview' && assignment.interview_template ? <Panel><Text style={styles.panelTitle}>{assignment.interview_template.name}</Text>{assignment.interview_template.description ? <Text style={styles.description}>{assignment.interview_template.description}</Text> : null}{assignment.interview_template.questions.map((question) => <Question key={question.id} question={question} value={answers[question.id] ?? ''} onChange={(value) => setAnswers((current) => ({ ...current, [question.id]: value }))} />)}</Panel> : null}{error ? <Text style={styles.error}>{error}</Text> : null}{!active ? <><View style={styles.warning}><Text style={styles.warningTitle}>Starting begins the client timer.</Text><Text style={styles.warningCopy}>Only the first queued client can be active. Finish its final evidence before moving to the next.</Text></View><ActionButton label="Start client visit" onPress={start} busy={busy} /></> : <ActionButton label={assignment.assignment_type === 'interview' ? 'Save interview and collect evidence' : 'Collect final evidence'} onPress={proceed} busy={busy} />}</Screen>;
}

function Meta({ label, value }: { label: string; value: string }) { return <View style={styles.metaItem}><Label>{label}</Label><Text style={styles.metaValue}>{value}</Text></View>; }

function Question({ question, value, onChange }: { question: InterviewQuestion; value: string; onChange: (value: string) => void }) {
  return <View style={styles.question}><Text style={styles.questionLabel}>{question.position}. {question.label}{question.required ? ' *' : ''}</Text>{question.type === 'yes_no' || question.type === 'single_choice' ? <View style={styles.options}>{(question.type === 'yes_no' ? ['Yes', 'No'] : question.options ?? []).map((option) => <Pressable key={option} onPress={() => onChange(option)} style={[styles.option, value === option && styles.optionSelected]}><Text style={[styles.optionText, value === option && styles.optionTextSelected]}>{option}</Text></Pressable>)}</View> : <TextInput value={value} onChangeText={onChange} multiline={question.type === 'long_text'} keyboardType={question.type === 'numeric' ? 'numeric' : 'default'} style={[styles.answer, question.type === 'long_text' && styles.answerLong]} placeholder="Enter response" placeholderTextColor={palette.muted} />}</View>;
}

const styles = StyleSheet.create({
  back: { minHeight: 44, justifyContent: 'center' }, backText: { color: palette.signal, fontFamily: fonts.mono, fontSize: 9, fontWeight: '800', letterSpacing: 1.1 },
  type: { color: palette.amber, fontFamily: fonts.mono, fontSize: 10, fontWeight: '800', letterSpacing: 1.2, textTransform: 'uppercase' }, client: { color: palette.paperBright, fontFamily: fonts.display, fontSize: 34, lineHeight: 36, fontWeight: '900', textTransform: 'uppercase' }, address: { color: palette.muted, fontSize: 15, lineHeight: 22 },
  metaGrid: { gap: 13 }, metaItem: { gap: 4 }, metaValue: { color: palette.paper, fontSize: 14, lineHeight: 19 },
  panelTitle: { color: palette.paperBright, fontFamily: fonts.display, fontSize: 22, fontWeight: '800', textTransform: 'uppercase' }, description: { color: palette.muted, fontSize: 14, lineHeight: 20 },
  item: { minHeight: 54, flexDirection: 'row', borderTopWidth: 1, borderColor: palette.line, paddingTop: 12 }, itemQty: { width: 38, color: palette.signal, fontFamily: fonts.mono, fontWeight: '800' }, itemBody: { flex: 1 }, itemName: { color: palette.paperBright, fontWeight: '700' }, itemNotes: { color: palette.muted, fontSize: 12, marginTop: 3 },
  warning: { borderWidth: 1, borderColor: palette.amber, padding: spacing.md, gap: 5 }, warningTitle: { color: palette.amber, fontFamily: fonts.display, fontSize: 20, fontWeight: '800', textTransform: 'uppercase' }, warningCopy: { color: palette.muted, fontSize: 13, lineHeight: 19 },
  question: { gap: 9, borderTopWidth: 1, borderColor: palette.line, paddingTop: 14 }, questionLabel: { color: palette.paper, fontSize: 14, fontWeight: '700', lineHeight: 20 }, answer: { minHeight: 50, borderWidth: 1, borderColor: palette.line, backgroundColor: palette.console, color: palette.paperBright, padding: 13, fontSize: 15 }, answerLong: { minHeight: 105, textAlignVertical: 'top' },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 }, option: { minHeight: 44, borderWidth: 1, borderColor: palette.line, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center' }, optionSelected: { backgroundColor: palette.signal, borderColor: palette.signal }, optionText: { color: palette.paper, fontFamily: fonts.mono, fontSize: 10, fontWeight: '800', textTransform: 'uppercase' }, optionTextSelected: { color: palette.console },
  error: { color: '#EF8E87', fontSize: 13, lineHeight: 19 },
});
