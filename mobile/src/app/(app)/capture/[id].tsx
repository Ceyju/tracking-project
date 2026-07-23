import { useRef, useState } from 'react';
import { ActivityIndicator, Platform, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Crypto from 'expo-crypto';
import { File } from 'expo-file-system';
import { captureRef } from 'react-native-view-shot';
import type { View as ViewType } from 'react-native';
import { ActionButton, BrandHeader, Field, Panel, Screen, StatusPill } from '@/components/ui';
import { SignaturePad } from '@/components/signature-pad';
import { fonts, palette, spacing } from '@/constants/theme';
import { ApiError, mobileApi } from '@/lib/api';
import { getInstallationId } from '@/lib/device';
import { currentCoordinates } from '@/lib/tracking';
import { nextDeviceSequence } from '@/lib/storage';

type SealedCapture = { photoUri: string; signatureUri: string; capturedAt: string; captureUuid: string };

async function browserBlob(uri: string, fallbackType: string): Promise<Blob> {
  const response = await fetch(uri);
  if (!response.ok) throw new Error('The sealed capture could not be read from browser storage.');
  const blob = await response.blob();
  return blob.type ? blob : blob.slice(0, blob.size, fallbackType);
}

export default function CaptureScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const assignmentId = Number(id);
  const camera = useRef<CameraView>(null);
  const signature = useRef<ViewType>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const [recipient, setRecipient] = useState('');
  const [hasSignature, setHasSignature] = useState(false);
  const [signatureUri, setSignatureUri] = useState('');
  const [stage, setStage] = useState<'consent' | 'camera' | 'sealed' | 'done'>('consent');
  const [sealed, setSealed] = useState<SealedCapture | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const openCamera = async () => {
    setError('');
    if (!hasSignature || !recipient.trim()) { setError('Recipient name and client signature are required.'); return; }
    const status = permission?.granted ? permission : await requestPermission();
    if (!status.granted) { setError('Camera permission is required for final evidence.'); return; }
    try {
      const uri = await captureRef(signature, { format: 'png', quality: 1, result: 'tmpfile' });
      setSignatureUri(uri); setStage('camera');
    } catch { setError('The signature could not be sealed. Please sign again.'); }
  };

  const takeFinalPhoto = async () => {
    if (!camera.current || busy) return;
    setBusy(true); setError('');
    try {
      const photo = await camera.current.takePictureAsync({ quality: 0.82, skipProcessing: false });
      if (!photo?.uri) throw new Error('The camera did not return a capture.');
      const packet = { photoUri: photo.uri, signatureUri, capturedAt: new Date().toISOString(), captureUuid: Crypto.randomUUID() };
      setSealed(packet); setStage('sealed');
      await upload(packet);
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : 'Final capture failed.');
      if (!sealed) setStage('camera');
    } finally { setBusy(false); }
  };

  const upload = async (packet: SealedCapture) => {
    setBusy(true); setStage('sealed'); setError('');
    try {
      const photoBlob = Platform.OS === 'web' ? await browserBlob(packet.photoUri, 'image/jpeg') : null;
      const signatureBlob = Platform.OS === 'web' ? await browserBlob(packet.signatureUri, 'image/png') : null;
      const bytes = photoBlob ? await photoBlob.arrayBuffer() : await new File(packet.photoUri).arrayBuffer();
      const digest = await Crypto.digest(Crypto.CryptoDigestAlgorithm.SHA256, bytes);
      const sha256 = Array.from(new Uint8Array(digest)).map((value) => value.toString(16).padStart(2, '0')).join('');
      const position = await currentCoordinates();
      const form = new FormData();
      if (photoBlob && signatureBlob) {
        form.append('photo', photoBlob, `${packet.captureUuid}.jpg`);
        form.append('signature', signatureBlob, `${packet.captureUuid}-signature.png`);
      } else {
        form.append('photo', { uri: packet.photoUri, name: `${packet.captureUuid}.jpg`, type: 'image/jpeg' } as unknown as Blob);
        form.append('signature', { uri: packet.signatureUri, name: `${packet.captureUuid}-signature.png`, type: 'image/png' } as unknown as Blob);
      }
      form.append('recipient_name', recipient.trim());
      form.append('capture_uuid', packet.captureUuid);
      form.append('sha256', sha256);
      form.append('captured_at', packet.capturedAt);
      form.append('client_signed_at', packet.capturedAt);
      form.append('installation_id', await getInstallationId());
      form.append('event_uuid', Crypto.randomUUID());
      form.append('device_sequence', String(await nextDeviceSequence()));
      form.append('latitude', String(position.latitude));
      form.append('longitude', String(position.longitude));
      const result = await mobileApi.uploadEvidence(assignmentId, form);
      setStage('done');
      setTimeout(() => router.replace(result.next_assignment_id ? { pathname: '/(app)/assignment/[id]', params: { id: String(result.next_assignment_id) } } : '/(app)'), 900);
    } catch (exception) {
      const message = exception instanceof ApiError || exception instanceof Error ? exception.message : 'Upload interrupted.';
      setError(`${message} The sealed capture is retained for retry.`);
    } finally { setBusy(false); }
  };

  if (stage === 'camera') return <View style={styles.cameraScreen}><CameraView ref={camera} style={StyleSheet.absoluteFill} facing="back" mode="picture" /><View style={styles.cameraShade}><View style={styles.cameraTop}><StatusPill tone="failure">No review / final capture</StatusPill><Text style={styles.cameraHelp}>Frame the client evidence clearly. Pressing capture immediately seals and submits the photo.</Text></View><View style={styles.cameraBottom}>{error ? <Text style={styles.cameraError}>{error}</Text> : null}<ActionButton label="Capture final evidence" tone="danger" onPress={takeFinalPhoto} busy={busy} /></View></View></View>;

  if (stage === 'sealed' || stage === 'done') return <Screen><BrandHeader code="FIELD/04" title="Evidence sealed" right={<StatusPill tone={stage === 'done' ? 'success' : 'amber'}>{stage === 'done' ? 'Finalized' : 'Uploading'}</StatusPill>} /><Panel><View style={styles.sealMark}><Text style={styles.sealIcon}>{stage === 'done' ? '✓' : '◆'}</Text></View><Text style={styles.sealTitle}>{stage === 'done' ? 'Client visit complete.' : 'Final capture locked.'}</Text><Text style={styles.sealCopy}>{stage === 'done' ? 'Time and evidence are recorded. Loading the next queued client now.' : 'This image cannot be reviewed or replaced. It is being securely transferred to dispatch.'}</Text>{busy ? <ActivityIndicator color={palette.signal} size="large" /> : null}{error ? <><Text style={styles.error}>{error}</Text><ActionButton label="Retry sealed upload" onPress={() => sealed && upload(sealed)} /></> : null}</Panel></Screen>;

  return <Screen><BrandHeader code="FIELD/03" title="Client evidence" right={<StatusPill tone="amber">Timer running</StatusPill>} /><Panel><Text style={styles.title}>Confirm before camera</Text><Text style={styles.copy}>Have the client sign first. The next screen has no preview, gallery import, review, or retake step.</Text><Field label="Recipient / interviewee name" value={recipient} onChangeText={setRecipient} autoCapitalize="words" /><Text style={styles.label}>CLIENT SIGNATURE *</Text><SignaturePad ref={signature} onChange={setHasSignature} />{error ? <Text style={styles.error}>{error}</Text> : null}<ActionButton label="Continue to final camera" onPress={openCamera} disabled={!recipient.trim() || !hasSignature} /></Panel><ActionButton label="Cancel and return to brief" tone="paper" onPress={() => router.replace({ pathname: '/(app)/assignment/[id]', params: { id: String(assignmentId) } })} /></Screen>;
}

const styles = StyleSheet.create({
  title: { color: palette.paperBright, fontFamily: fonts.display, fontSize: 27, fontWeight: '900', textTransform: 'uppercase' }, copy: { color: palette.muted, fontSize: 14, lineHeight: 21 }, label: { color: palette.muted, fontFamily: fonts.mono, fontSize: 9, fontWeight: '800', letterSpacing: 1.3 }, error: { color: '#EF8E87', fontSize: 13, lineHeight: 19 },
  cameraScreen: { flex: 1, backgroundColor: '#000' }, cameraShade: { flex: 1, justifyContent: 'space-between', paddingTop: 58, paddingBottom: 34, paddingHorizontal: spacing.md, backgroundColor: 'rgba(0,0,0,.2)' }, cameraTop: { gap: 10 }, cameraHelp: { color: palette.white, backgroundColor: 'rgba(7,25,24,.82)', padding: 13, fontSize: 13, lineHeight: 19 }, cameraBottom: { gap: 10 }, cameraError: { color: palette.white, backgroundColor: palette.failure, padding: 12, fontSize: 13 },
  sealMark: { width: 72, height: 72, alignSelf: 'center', borderWidth: 2, borderColor: palette.signal, alignItems: 'center', justifyContent: 'center' }, sealIcon: { color: palette.signal, fontSize: 31, fontWeight: '900' }, sealTitle: { color: palette.paperBright, fontFamily: fonts.display, fontSize: 30, fontWeight: '900', textAlign: 'center', textTransform: 'uppercase' }, sealCopy: { color: palette.muted, fontSize: 15, lineHeight: 23, textAlign: 'center' },
});
