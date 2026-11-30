import { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View, type DimensionValue, type StyleProp, type ViewStyle } from 'react-native';

import { colors } from '../../theme/colors';

function Bone({ w, h, r = 8, dark, style }: { w: DimensionValue; h: number; r?: number; dark?: boolean; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ width: w, height: h, borderRadius: r, backgroundColor: dark ? '#2E2E2E' : colors.soft }, style]} />;
}

export function HomeSkeleton() {
  const pulse = useRef(new Animated.Value(0.55)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 800, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0.55, duration: 800, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  return (
    <Animated.View style={{ opacity: pulse }} accessibilityLabel="Chargement" accessibilityRole="progressbar">
      {/* Carte « Reprendre » */}
      <View style={s.hero}>
        <View style={s.row}>
          <Bone w={14} h={14} r={7} dark />
          <Bone w={130} h={11} dark />
        </View>
        <View style={{ gap: 9 }}>
          <Bone w="85%" h={22} dark />
          <Bone w="55%" h={22} dark />
        </View>
        <View style={s.heroBottom}>
          <View style={{ flex: 1 }}>
            <Bone w="100%" h={4} r={2} dark />
            <View style={s.heroLabels}>
              <Bone w={50} h={10} dark />
              <Bone w={70} h={10} dark />
            </View>
          </View>
          <View style={s.play} />
        </View>
      </View>

      {/* Aujourd’hui */}
      <View style={s.sectionHead}>
        <Bone w={90} h={15} />
        <Bone w={80} h={11} />
      </View>
      <View style={s.todayRow}>
        {[0, 1].map((i) => (
          <View key={i} style={s.todayCard}>
            <View style={s.row}>
              <Bone w={14} h={14} r={7} dark={false} style={{ backgroundColor: '#E4E4DF' }} />
              <Bone w={60} h={10} style={{ backgroundColor: '#E4E4DF' }} />
            </View>
            <View style={{ gap: 7 }}>
              <Bone w="90%" h={14} style={{ backgroundColor: '#E4E4DF' }} />
              <Bone w="60%" h={14} style={{ backgroundColor: '#E4E4DF' }} />
            </View>
          </View>
        ))}
      </View>

      {/* Mes matières */}
      <View style={s.sectionHead}>
        <Bone w={110} h={15} />
        <Bone w={90} h={11} />
      </View>
      <View style={s.subjects}>
        {[0, 1, 2, 3].map((i) => (
          <View key={i} style={s.subject}>
            <Bone w={42} h={42} r={21} />
            <View style={{ flex: 1 }}>
              <Bone w="75%" h={13} />
              <Bone w="95%" h={10} style={{ marginTop: 6 }} />
              <Bone w="100%" h={3} r={2} style={{ marginTop: 8 }} />
            </View>
          </View>
        ))}
      </View>
    </Animated.View>
  );
}

export default HomeSkeleton;

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  hero: {
    minHeight: 200,
    padding: 20,
    marginBottom: 28,
    borderRadius: 26,
    backgroundColor: colors.ink,
    justifyContent: 'space-between',
    gap: 16,
  },
  heroBottom: { flexDirection: 'row', alignItems: 'flex-end', gap: 16 },
  heroLabels: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 },
  play: { width: 52, height: 52, borderRadius: 26, backgroundColor: '#2E2E2E' },
  sectionHead: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 12 },
  todayRow: { flexDirection: 'row', gap: 10, marginBottom: 28 },
  todayCard: { flex: 1, minHeight: 104, padding: 14, borderRadius: 18, backgroundColor: '#F3F3EF', justifyContent: 'space-between' },
  subjects: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 12 },
  subject: {
    flexGrow: 1,
    flexBasis: '46%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 18,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
});