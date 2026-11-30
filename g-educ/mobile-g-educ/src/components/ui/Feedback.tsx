import { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text, View, type DimensionValue, type ViewStyle } from 'react-native';
import { colors, radius } from '../../theme/colors';

export function SkeletonBlock({ width = '100%', height = 14, radius: blockRadius = 8, tone = 'light', style }: { width?: DimensionValue; height?: number; radius?: number; tone?: 'light' | 'dark'; style?: ViewStyle }) {
  const opacity = useRef(new Animated.Value(0.45)).current;
  useEffect(() => {
    const animation = Animated.loop(Animated.sequence([
      Animated.timing(opacity, { toValue: 0.9, duration: 700, useNativeDriver: true }),
      Animated.timing(opacity, { toValue: 0.45, duration: 700, useNativeDriver: true }),
    ]));
    animation.start();
    return () => animation.stop();
  }, [opacity]);
  return <Animated.View style={[{ width, height, borderRadius: blockRadius, backgroundColor: tone === 'dark' ? '#454545' : '#E6E8E5', opacity }, style]} />;
}

export function LoadingState({ variant = 'default' }: { variant?: 'default' | 'dark' }) {
  const tone = variant === 'dark' ? 'dark' : 'light';
  return <View style={[styles.loading, variant === 'dark' && styles.loadingDark]} accessibilityLabel="Chargement en cours">
    <View style={styles.skeletonHeading}><SkeletonBlock width={42} height={42} radius={14} tone={tone} /><View style={styles.skeletonHeadingLines}><SkeletonBlock width="58%" height={13} tone={tone} /><SkeletonBlock width="82%" height={9} tone={tone} /></View></View>
    {[0, 1, 2].map((item) => <View key={item} style={styles.skeletonRow}><SkeletonBlock width={34} height={34} radius={12} tone={tone} /><View style={styles.skeletonRowLines}><SkeletonBlock width={item === 1 ? '63%' : '78%'} height={10} tone={tone} /><SkeletonBlock width={item === 1 ? '88%' : '56%'} height={8} tone={tone} /></View></View>)}
  </View>;
}
export function EmptyState({ title, body }: { title: string; body: string }) {
  return <View style={styles.empty}><View style={styles.emptyMark}><Text style={styles.emptyMarkText}>G</Text></View><Text style={styles.title}>{title}</Text><Text style={styles.muted}>{body}</Text></View>;
}
export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return <View style={styles.error}><View style={styles.errorMark}><Text style={styles.errorMarkText}>!</Text></View><View style={styles.errorCopy}><Text style={styles.errorTitle}>Impossible de charger</Text><Text style={styles.errorText}>{message}</Text>{onRetry && <Pressable onPress={onRetry} style={styles.retryButton}><Text style={styles.retry}>Réessayer  ↗</Text></Pressable>}</View></View>;
}
const styles = StyleSheet.create({
  loading: { minHeight: 178, justifyContent: 'center', gap: 13, padding: 15, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: radius.lg, marginBottom: 12 },
  loadingDark: { backgroundColor: '#252525', borderColor: '#3A3A3A' },
  skeletonHeading: { flexDirection: 'row', alignItems: 'center', gap: 11, marginBottom: 2 }, skeletonHeadingLines: { flex: 1, gap: 8 }, skeletonRow: { minHeight: 45, flexDirection: 'row', alignItems: 'center', gap: 11 }, skeletonRowLines: { flex: 1, gap: 7 },
  empty: { alignItems: 'center', justifyContent: 'center', paddingVertical: 15, gap: 7 }, emptyMark: { width: 42, height: 42, borderRadius: 15, backgroundColor: colors.soft, alignItems: 'center', justifyContent: 'center', marginBottom: 5 }, emptyMarkText: { color: colors.ink, fontFamily: 'Georgia', fontSize: 20, fontStyle: 'italic' },
  title: { fontSize: 14, fontWeight: '700', color: colors.ink, textAlign: 'center' }, muted: { fontSize: 11, color: colors.textSecondary, textAlign: 'center', lineHeight: 17, maxWidth: 270 },
  error: { flexDirection: 'row', alignItems: 'flex-start', gap: 11, padding: 14, backgroundColor: colors.dangerSoft, borderWidth: 1, borderColor: '#F0D5D2', borderRadius: radius.md, marginBottom: 12 }, errorMark: { height: 27, width: 27, borderRadius: 10, backgroundColor: '#F7DBD8', alignItems: 'center', justifyContent: 'center' }, errorMarkText: { color: colors.danger, fontSize: 14, fontWeight: '800' }, errorCopy: { flex: 1 }, errorTitle: { color: colors.danger, fontWeight: '700', fontSize: 12 }, errorText: { color: '#873D38', fontSize: 11, lineHeight: 16, marginTop: 4 }, retryButton: { alignSelf: 'flex-start', marginTop: 8 }, retry: { fontSize: 11, color: colors.ink, fontWeight: '700' },
});
