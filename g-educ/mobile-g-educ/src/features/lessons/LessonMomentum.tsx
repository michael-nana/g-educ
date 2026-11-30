import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { colors } from '../../theme/colors';

const STEPS = [25, 50, 75];

function message(p: number) {
  if (p >= 100) return 'Bravo, leçon maîtrisée 🎉';
  if (p >= 75) return 'Dernière ligne droite 🔥';
  if (p >= 50) return 'Tu es à mi-chemin 💪';
  if (p >= 25) return 'Super départ, continue !';
  return 'Lance-toi, 5 minutes suffisent ✨';
}

export function LessonMomentum({ percent, xp = 10 }: { percent: number; xp?: number }) {
  const anim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(anim, { toValue: Math.min(percent, 100), duration: 700, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
  }, [percent, anim]);
  const width = anim.interpolate({ inputRange: [0, 100], outputRange: ['0%', '100%'] });
  const earned = percent >= 100;

  return (
    <View style={s.card}>
      <View style={s.top}>
        <Text style={s.label}>TON MOMENTUM</Text>
        <View style={[s.xp, earned && s.xpOn]}>
          <Text style={[s.xpText, earned && { color: '#fff' }]}>{earned ? `+${xp} XP ✓` : `${xp} XP à gagner`}</Text>
        </View>
      </View>
      <Text style={s.msg}>{message(percent)}</Text>
      <View style={s.track}>
        <Animated.View style={[s.fill, { width }]} />
        {STEPS.map((step) => (
          <View key={step} style={[s.dot, { left: `${step}%` }, percent >= step && s.dotOn]} />
        ))}
      </View>
      <Text style={s.pct}>{Math.min(percent, 100)}% consulté</Text>
    </View>
  );
}

export function FocusTimer({ minutes = 25 }: { minutes?: number }) {
  const [left, setLeft] = useState(minutes * 60);
  const [running, setRunning] = useState(false);
  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => setLeft((v) => v - 1), 1000);
    return () => clearInterval(t);
  }, [running]);
  useEffect(() => {
    if (left <= 0 && running) {
      setRunning(false);
      setLeft(minutes * 60);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
  }, [left, running, minutes]);
  const mm = String(Math.floor(left / 60)).padStart(2, '0');
  const ss = String(left % 60).padStart(2, '0');
  return (
    <Pressable onPress={() => setRunning((r) => !r)} style={[s.focus, running && s.focusOn]}>
      <Text style={[s.focusIcon, running && { color: '#fff' }]}>{running ? '⏸' : '◔'}</Text>
      <View style={{ flex: 1 }}>
        <Text style={[s.focusTitle, running && { color: '#fff' }]}>{running ? 'Mode Focus actif' : 'Lancer le mode Focus'}</Text>
        <Text style={[s.focusSub, running && { color: '#ffffffb3' }]}>{running ? 'Reste concentré, tu gères !' : `${minutes} min sans distraction`}</Text>
      </View>
      <Text style={[s.focusTime, running && { color: '#fff' }]}>{mm}:{ss}</Text>
    </Pressable>
  );
}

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