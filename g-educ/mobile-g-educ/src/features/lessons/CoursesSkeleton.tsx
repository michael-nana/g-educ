import { useEffect, useRef, type ReactNode } from 'react';
import { Animated, Easing, StyleSheet, View, type DimensionValue, type StyleProp, type ViewStyle } from 'react-native';

import { colors } from '../../theme/colors';

function Bone({ w, h, r = 8, style }: { w: DimensionValue; h: number; r?: number; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ width: w, height: h, borderRadius: r, backgroundColor: colors.soft }, style]} />;
}

function Pulse({ children }: { children: ReactNode }) {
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
      {children}
    </Animated.View>
  );
}

/** Liste des matières (onglets « Toutes » et « En cours »). */
export function CoursesSkeleton({ rows = 7 }: { rows?: number }) {
  return (
    <Pulse>
      {Array.from({ length: rows }, (_, i) => (
        <View key={i} style={[s.row, i < rows - 1 && s.rowLine]}>
          <Bone w={50} h={50} r={15} />
          <View style={s.copy}>
            <Bone w="55%" h={15} />
            <Bone w="90%" h={11} style={{ marginTop: 6 }} />
          </View>
          <Bone w={32} h={32} r={16} />
        </View>
      ))}
    </Pulse>
  );
}

/** Liste des téléchargements (onglet « Hors-ligne »). */
export function OfflineSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <Pulse>
      <View style={s.offlineList}>
        {Array.from({ length: rows }, (_, i) => (
          <View key={i} style={s.offlineRow}>
            <Bone w={42} h={42} r={13} />
            <View style={s.copy}>
              <Bone w="70%" h={15} />
              <Bone w="45%" h={11} style={{ marginTop: 6 }} />
            </View>
            <Bone w={23} h={23} r={12} />
            <Bone w={20} h={20} r={6} style={{ marginHorizontal: 8 }} />
          </View>
        ))}
      </View>
    </Pulse>
  );
}

export default CoursesSkeleton;

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14 },
  rowLine: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  copy: { flex: 1 },
  offlineList: { gap: 9 },
  offlineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    padding: 12,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
});