import { forwardRef, useMemo, useState } from 'react';
import { PanResponder, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { fonts, palette } from '@/constants/theme';

export type SignaturePadHandle = View;

export const SignaturePad = forwardRef<View, { onChange: (hasSignature: boolean) => void }>(function SignaturePad({ onChange }, ref) {
  const [paths, setPaths] = useState<string[]>([]);
  const [current, setCurrent] = useState('');
  const responder = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderGrant: (event) => {
      const path = `M ${event.nativeEvent.locationX} ${event.nativeEvent.locationY}`;
      setCurrent(path);
      onChange(true);
    },
    onPanResponderMove: (event) => setCurrent((path) => `${path} L ${event.nativeEvent.locationX} ${event.nativeEvent.locationY}`),
    onPanResponderRelease: () => {
      setCurrent((path) => { if (path) setPaths((items) => [...items, path]); return ''; });
    },
  }), [onChange]);

  const clear = () => { setPaths([]); setCurrent(''); onChange(false); };
  return <View><View ref={ref} collapsable={false} style={styles.pad} {...responder.panHandlers}><Svg style={StyleSheet.absoluteFill}>{paths.map((path, index) => <Path key={`${index}-${path.length}`} d={path} stroke={palette.ink} strokeWidth={3} fill="none" strokeLinecap="round" strokeLinejoin="round" />)}{current ? <Path d={current} stroke={palette.ink} strokeWidth={3} fill="none" strokeLinecap="round" strokeLinejoin="round" /> : null}</Svg><Text style={styles.hint}>CLIENT SIGNATURE</Text></View><Text accessibilityRole="button" onPress={clear} style={styles.clear}>CLEAR SIGNATURE</Text></View>;
});

const styles = StyleSheet.create({
  pad: { height: 170, backgroundColor: palette.paperBright, borderWidth: 1, borderColor: palette.line, overflow: 'hidden' },
  hint: { position: 'absolute', left: 12, bottom: 10, color: '#9B9587', fontFamily: fonts.mono, fontSize: 9, letterSpacing: 1.2 },
  clear: { alignSelf: 'flex-end', color: palette.signal, fontFamily: fonts.mono, fontSize: 10, fontWeight: '800', letterSpacing: 1, paddingVertical: 12 },
});
