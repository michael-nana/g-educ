import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { colors } from '../../theme/colors';

const STEPS = [25, 50, 75];







const s = StyleSheet.create({
  card: { backgroundColor: colors.soft, borderRadius: 18, padding: 16, marginBottom: 12 },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  label: { color: colors.textSecondary, fontSize: 9, fontWeight: '800', letterSpacing: 1 },
  xp: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5, borderWidth: 1, borderColor: colors.ink },
  xpOn: { backgroundColor: colors.ink },
  xpText: { color: colors.ink, fontSize: 10, fontWeight: '800' },
  msg: { color: colors.ink, fontSize: 16, fontWeight: '800', marginTop: 10 },
  track: { height: 10, borderRadius: 6, backgroundColor: '#00000014', marginTop: 14, justifyContent: 'center' },
  fill: { position: 'absolute', left: 0, top: 0, bottom: 0, borderRadius: 6, backgroundColor: colors.ink },
  dot: { position: 'absolute', width: 4, height: 4, borderRadius: 2, backgroundColor: colors.textSecondary, marginLeft: -2 },
  dotOn: { backgroundColor: '#fff' },
  pct: { color: colors.ink, fontSize: 11, fontWeight: '700', marginTop: 9 },
  focus: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 16, backgroundColor: colors.soft, marginBottom: 12 },
  focusOn: { backgroundColor: colors.ink },
  focusIcon: { fontSize: 22, color: colors.ink },
  focusTitle: { color: colors.ink, fontSize: 13, fontWeight: '800' },
  focusSub: { color: colors.textSecondary, fontSize: 10, marginTop: 3 },
  focusTime: { color: colors.ink, fontSize: 18, fontWeight: '800', fontVariant: ['tabular-nums'] },
});