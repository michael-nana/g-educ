import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useRemoteData } from '../../hooks/useRemoteData';
import { studentService } from '../../services/student.service';
import { colors } from '../../theme/colors';
import { LoadingState } from '../../components/ui/Feedback';

const MASCOT = require('../../../assets/flammes.webp');

/* ---------- Dates (en UTC, comme l'ancienne version) ---------- */
const DAY = 86_400_000;
const WEEKDAYS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10);

function getPeriod(now: Date) {
  const year = now.getUTCFullYear();
  const month = now.getUTCMonth();
  const today = now.getUTCDate();

  const todayMs = Date.UTC(year, month, today);
  const monthStartMs = Date.UTC(year, month, 1);
  const weekdayIndex = (new Date(todayMs).getUTCDay() + 6) % 7; // 0 = lundi
  const weekStartMs = todayMs - weekdayIndex * DAY;

  return {
    // on remonte jusqu'au lundi pour que la semaine en cours soit toujours complète
    from: iso(Math.min(monthStartMs, weekStartMs)),
    to: iso(todayMs),
    year,
    month,
    today,
    todayMs,
    weekStartMs,
    daysInMonth: new Date(Date.UTC(year, month + 1, 0)).getUTCDate(),
    firstWeekday: (new Date(monthStartMs).getUTCDay() + 6) % 7,
  };
}

const capitalize = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const plural = (n: number, one: string, many: string) => (n > 1 ? many : one);

/* ---------- Personnalisation : message + paliers ---------- */
const MILESTONES = [3, 7, 14, 30, 60, 100, 200, 365];

function mood(n: number, todayDone: boolean) {
  if (n === 0) return 'Allume ta flamme aujourd’hui';
  if (n === 1) return 'Ta flamme vient de naître';
  if (n < 7) return todayDone ? 'Tu prends le rythme' : 'Ne la laisse pas s’éteindre';
  if (n < 14) return 'Une semaine de feu';
  if (n < 30) return 'Plus rien ne t’arrête';
  return 'Tu es en feu, continue';
}

function milestone(n: number) {
  const next = MILESTONES.find((m) => m > n) ?? n + 100;
  const prev = [...MILESTONES].reverse().find((m) => m <= n) ?? 0;
  return { next, prev, ratio: Math.min(1, (n - prev) / (next - prev)) };
}

/* ---------- Petits composants à effets ---------- */

/** Apparition douce (fondu + légère montée), une seule fois */
function Reveal({ delay = 0, children }: { delay?: number; children: React.ReactNode }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(v, {
      toValue: 1,
      duration: 520,
      delay,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [v, delay]);
  return (
    <Animated.View
      style={{
        opacity: v,
        transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [18, 0] }) }],
      }}
    >
      {children}
    </Animated.View>
  );
}

/** Braise qui monte autour de la mascotte */
function Ember({ left, size, delay, duration, sway }: { left: number; size: number; delay: number; duration: number; sway: number }) {
  const p = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(p, { toValue: 1, duration, easing: Easing.out(Easing.quad), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [p, delay, duration]);
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        top: 190,
        left: `${left}%`,
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: colors.accent,
        opacity: p.interpolate({ inputRange: [0, 0.15, 0.7, 1], outputRange: [0, 0.9, 0.45, 0] }),
        transform: [
          { translateY: p.interpolate({ inputRange: [0, 1], outputRange: [0, -190] }) },
          { translateX: p.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, sway, -sway / 2] }) },
          { scale: p.interpolate({ inputRange: [0, 1], outputRange: [1, 0.3] }) },
        ],
      }}
    />
  );
}

const EMBERS = [
  { left: 28, size: 5, delay: 0, duration: 2800, sway: 12 },
  { left: 38, size: 3, delay: 700, duration: 2400, sway: -10 },
  { left: 46, size: 6, delay: 1300, duration: 3000, sway: 8 },
  { left: 54, size: 4, delay: 300, duration: 2600, sway: -14 },
  { left: 62, size: 5, delay: 1000, duration: 2900, sway: 10 },
  { left: 70, size: 3, delay: 1800, duration: 2500, sway: -8 },
  { left: 34, size: 4, delay: 2100, duration: 2700, sway: 9 },
  { left: 58, size: 3, delay: 2400, duration: 2300, sway: -12 },
];

/** Anneau qui pulse pour marquer « aujourd’hui » */
function PulseRing({ radius, color = '#fff' }: { radius: number; color?: string }) {
  const p = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(p, { toValue: 1, duration: 1500, easing: Easing.out(Easing.quad), useNativeDriver: true }),
    );
    loop.start();
    return () => loop.stop();
  }, [p]);
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        borderRadius: radius,
        borderWidth: 2,
        borderColor: color,
        opacity: p.interpolate({ inputRange: [0, 1], outputRange: [0.9, 0] }),
        transform: [{ scale: p.interpolate({ inputRange: [0, 1], outputRange: [1, 1.5] }) }],
      }}
    />
  );
}

/** Pastille du jour dans le calendrier mensuel (entrée en cascade) */
type Cell = { day: number; active: boolean; future: boolean; today: boolean } | null;

function MonthCell({ cell, index }: { cell: Cell; index: number }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.spring(v, { toValue: 1, delay: 250 + index * 14, friction: 6, tension: 120, useNativeDriver: true }).start();
  }, [v, index]);

  if (!cell) return <View style={[s.square, s.squareBlank]} />;

  return (
    <Animated.View
      style={[
        s.square,
        cell.active ? s.squareOn : cell.future ? s.squareFuture : s.squareOff,
        { opacity: v, transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }) }] },
      ]}
    >
      <Text style={[s.squareText, cell.active && s.squareTextOn, cell.future && s.squareTextFuture]}>{cell.day}</Text>
      {cell.today && <PulseRing radius={7} color={cell.active ? '#fff' : colors.accent} />}
    </Animated.View>
  );
}

/* ---------- Écran ---------- */
export default function StreakScreen() {
  const { celebrate, from, to } = useLocalSearchParams<{ celebrate?: string; from?: string; to?: string }>();
  const celebration = celebrate === '1';
  const fromValue = Math.max(0, Number(from) || 0);
  const toValue = Math.max(0, Number(to) || 0);

  const animatedCount = useRef(new Animated.Value(0)).current;
  const flameScale = useRef(new Animated.Value(1)).current;
  const pulse = useRef(new Animated.Value(0)).current; // respiration continue
  const numberPop = useRef(new Animated.Value(0.6)).current;
  const progress = useRef(new Animated.Value(0)).current;
  const shimmer = useRef(new Animated.Value(0)).current;
  const [celebrationCount, setCelebrationCount] = useState(0);
  const [barWidth, setBarWidth] = useState(0);

  /* Respiration : la mascotte flotte, le halo bat doucement */
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 1900, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 1900, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  /* Reflet qui traverse la barre de palier */
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(700),
        Animated.timing(shimmer, { toValue: 1, duration: 1500, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [shimmer]);

  /* Célébration : compteur + rebonds de la mascotte */
  useEffect(() => {
    if (!celebration) return;
    animatedCount.setValue(fromValue);
    setCelebrationCount(fromValue);
    const listener = animatedCount.addListener(({ value }) => setCelebrationCount(Math.round(value)));
    const animation = Animated.parallel([
      Animated.timing(animatedCount, { toValue: toValue, duration: 900, useNativeDriver: false }),
      Animated.loop(
        Animated.sequence([
          Animated.timing(flameScale, { toValue: 1.22, duration: 220, useNativeDriver: true }),
          Animated.spring(flameScale, { toValue: 1, useNativeDriver: true, friction: 4 }),
        ]),
        { iterations: 3 },
      ),
    ]);
    animation.start();
    return () => {
      animatedCount.removeListener(listener);
      animation.stop();
      flameScale.setValue(1);
    };
  }, [celebration, fromValue, toValue, animatedCount, flameScale]);

  const load = useCallback(async () => {
    const period = getPeriod(new Date());
    const [streak, activity] = await Promise.all([
      studentService.streak(),
      studentService.activity(period.from, period.to),
    ]);
    return { ...period, streak, activity };
  }, []);

  const { data, loading, error, reload } = useRemoteData(load, []);

  const activeDays = new Set(data?.activity.activeDays ?? []);
  const current = data?.streak.currentStreak ?? 0;
  const displayedCurrent = celebration ? celebrationCount : current;
  const longest = data?.streak.longestStreak ?? 0;
  const goal = milestone(current);

  /* Quand les données arrivent : le chiffre « pop » et la barre se remplit */
  const ready = !!data;
  useEffect(() => {
    if (!ready) return;
    Animated.spring(numberPop, { toValue: 1, friction: 5, tension: 90, useNativeDriver: true }).start();
    Animated.timing(progress, {
      toValue: goal.ratio,
      duration: 1100,
      delay: 400,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [ready, goal.ratio, numberPop, progress]);

  /* Semaine en cours */
  const week = data
    ? Array.from({ length: 7 }, (_, i) => {
        const ms = data.weekStartMs + i * DAY;
        return {
          label: WEEKDAYS[i],
          active: activeDays.has(iso(ms)),
          today: ms === data.todayMs,
          future: ms > data.todayMs,
        };
      })
    : [];
  const todayDone = week.some((d) => d.today && d.active);

  /* Mois en cours */
  const monthKey = data ? `${data.year}-${String(data.month + 1).padStart(2, '0')}` : '';
  const monthDays = data
    ? Array.from({ length: data.daysInMonth }, (_, i) => {
        const day = i + 1;
        return {
          day,
          active: activeDays.has(`${monthKey}-${String(day).padStart(2, '0')}`),
          future: day > data.today,
          today: day === data.today,
        };
      })
    : [];
  const monthActive = monthDays.filter((d) => d.active).length;
  const monthName = data
    ? capitalize(
        new Intl.DateTimeFormat('fr-FR', { month: 'long', timeZone: 'UTC' }).format(
          new Date(Date.UTC(data.year, data.month, 15)),
        ),
      )
    : '';

  /* Lignes de 7 jours alignées sur les jours de la semaine */
  const cells: Cell[] = data ? [...Array.from({ length: data.firstWeekday }, () => null), ...monthDays] : [];
  while (cells.length % 7 !== 0) cells.push(null);
  const rows = Array.from({ length: cells.length / 7 }, (_, r) => cells.slice(r * 7, r * 7 + 7));

  /* Valeurs animées dérivées de la respiration */
  const floatY = pulse.interpolate({ inputRange: [0, 1], outputRange: [0, -9] });
  const breathe = pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.035] });
  const mascotScale = Animated.multiply(flameScale, breathe);
  const glowScale = pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.12] });
  const glowOpacity = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.75, 1] });
  const barFill = progress.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] });
  const shimmerX = shimmer.interpolate({ inputRange: [0, 1], outputRange: [-70, Math.max(barWidth, 70)] });

  return (
    <SafeAreaView style={s.safe}>
      <StatusBar style="light" />

      {/* ---------- Barre du haut ---------- */}
      <View style={s.top}>
        <Pressable
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel="Retour"
          style={({ pressed }) => [s.round, pressed && s.roundPressed]}
        >
          <Ionicons name="arrow-back" size={18} color="#fff" />
        </Pressable>
        <Text style={s.topTitle}>Ma flamme</Text>
        <View style={s.round} />
      </View>

      {loading ? (
        <LoadingState variant="dark" />
      ) : error || !data ? (
        <View style={s.center}>
          <Image source={MASCOT} style={s.mascotSmall} resizeMode="contain" accessible={false} />
          <Text style={s.errorText}>{error ?? 'Aucune activité à afficher.'}</Text>
          <Pressable onPress={reload} accessibilityRole="button" style={s.retry}>
            <Text style={s.retryText}>Réessayer</Text>
          </Pressable>
        </View>
      ) : (
        <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
          {/* ---------- Mascotte + grand chiffre ---------- */}
          <View style={s.hero}>
            <Animated.View
              pointerEvents="none"
              style={[s.glow, { opacity: glowOpacity, transform: [{ scale: glowScale }] }]}
            >
              <View style={[s.glowCircle, s.glow1]} />
              <View style={[s.glowCircle, s.glow2]} />
              <View style={[s.glowCircle, s.glow3]} />
            </Animated.View>

            {EMBERS.map((e, i) => (
              <Ember key={i} {...e} />
            ))}

            <Animated.View style={{ transform: [{ translateY: floatY }, { scale: mascotScale }] }}>
              <Image
                source={MASCOT}
                style={s.mascot}
                resizeMode="contain"
                accessible={false}
                accessibilityIgnoresInvertColors
              />
            </Animated.View>

            <Animated.Text
              style={[s.number, { transform: [{ scale: numberPop }] }]}
              accessibilityLabel={`${displayedCurrent} ${plural(displayedCurrent, 'jour', 'jours')} d’affilée`}
            >
              {displayedCurrent}
            </Animated.Text>
            {celebration && <Text style={s.celebrationLabel}>Série augmentée !</Text>}
            <Text style={s.numberLabel}>{plural(displayedCurrent, 'jour', 'jours')} d’affilée</Text>

            <View style={s.moodPill}>
              <Ionicons name="flame" size={13} color={colors.accent} />
              <Text style={s.moodText}>{mood(current, todayDone)}</Text>
            </View>
            <Text style={s.record}>
              Ton record : {longest} {plural(longest, 'jour', 'jours')}
            </Text>
          </View>

          {/* ---------- Prochain palier ---------- */}
          <Reveal delay={150}>
            <View style={s.goal}>
              <View style={s.goalHead}>
                <Text style={s.goalTitle}>Prochain palier</Text>
                <Text style={s.goalValue}>
                  {current} / {goal.next} jours
                </Text>
              </View>
              <View style={s.track} onLayout={(e) => setBarWidth(e.nativeEvent.layout.width)}>
                <Animated.View style={[s.fill, { width: barFill }]}>
                  <Animated.View style={[s.shine, { transform: [{ translateX: shimmerX }, { skewX: '-20deg' }] }]} />
                </Animated.View>
              </View>
              <Text style={s.goalHint}>
                Encore {goal.next - current} {plural(goal.next - current, 'jour', 'jours')} pour atteindre {goal.next}.
              </Text>
            </View>
          </Reveal>

          {/* ---------- Semaine en cours ---------- */}
          <Reveal delay={300}>
            <View style={s.card}>
              <View style={s.weekRow}>
                {week.map((d, i) => {
                  const linkLeft = d.active && i > 0 && week[i - 1].active;
                  const linkRight = d.active && i < 6 && week[i + 1].active;
                  return (
                    <View key={i} style={s.weekCol}>
                      <Text style={[s.weekLabel, d.today && s.weekLabelToday]}>{d.label}</Text>
                      <View style={s.dayWrap}>
                        {linkLeft && <View style={[s.link, s.linkLeft]} />}
                        {linkRight && <View style={[s.link, s.linkRight]} />}
                        <View
                          style={[
                            s.dayCircle,
                            d.active && s.dayCircleOn,
                            !d.active && (d.today || d.future) && s.dayCircleDashed,
                            !d.active && !d.today && !d.future && s.dayCircleMissed,
                          ]}
                        >
                          {d.active && <Ionicons name="flame" size={17} color="#fff" />}
                          {d.today && <PulseRing radius={18} color={d.active ? '#fff' : colors.accent} />}
                        </View>
                      </View>
                    </View>
                  );
                })}
              </View>

              <Text style={s.hint}>
                {todayDone ? (
                  'Bien joué : ta flamme est allumée aujourd’hui.'
                ) : (
                  <>
                    Une leçon, un exercice ou un quiz aujourd’hui pour passer à{' '}
                    <Text style={s.hintStrong}>{current + 1}</Text>.
                  </>
                )}
              </Text>
            </View>
          </Reveal>

          {/* ---------- Mois ---------- */}
          <Reveal delay={450}>
            <View style={s.monthHead}>
              <Text style={s.monthTitle}>{monthName}</Text>
              <Text style={s.monthCount}>
                {monthActive} {plural(monthActive, 'jour actif', 'jours actifs')}
              </Text>
            </View>
          </Reveal>

          <View style={s.grid}>
            <View style={s.gridRow}>
              {WEEKDAYS.map((w, i) => (
                <Text key={i} style={s.gridWeekday}>
                  {w}
                </Text>
              ))}
            </View>
            {rows.map((row, r) => (
              <View key={r} style={s.gridRow}>
                {row.map((cell, c) => (
                  <MonthCell key={c} cell={cell} index={r * 7 + c} />
                ))}
              </View>
            ))}
          </View>

          <View style={s.legend}>
            <View style={[s.legendDot, { backgroundColor: colors.accent }]} />
            <Text style={s.legendText}>Jour actif</Text>
            <View style={[s.legendDot, { backgroundColor: '#2A2A2A' }]} />
            <Text style={s.legendText}>Jour sans activité</Text>
          </View>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const GLOW = 300;

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.ink },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16, padding: 24 },
  mascotSmall: { width: 110, height: 110, opacity: 0.85 },
  errorText: { color: '#C4C4C4', fontSize: 13, textAlign: 'center' },
  retry: { paddingVertical: 11, paddingHorizontal: 22, borderRadius: 999, backgroundColor: '#fff' },
  retryText: { color: colors.ink, fontSize: 13, fontWeight: '700' },

  top: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  round: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#2E2E2E',
    alignItems: 'center',
    justifyContent: 'center',
  },
  roundPressed: { backgroundColor: '#1A1A1A' },
  topTitle: { fontSize: 12, color: '#A5A5A5' },

  content: { paddingHorizontal: 20, paddingBottom: 40 },

  /* Mascotte + halo */
  hero: { alignItems: 'center', paddingTop: 20, paddingBottom: 24 },
  glow: { position: 'absolute', top: 0, width: GLOW, height: GLOW },
  glowCircle: { position: 'absolute', backgroundColor: colors.accent },
  glow1: { width: 300, height: 300, borderRadius: 150, left: 0, top: 0, opacity: 0.05 },
  glow2: { width: 210, height: 210, borderRadius: 105, left: 45, top: 45, opacity: 0.08 },
  glow3: { width: 120, height: 120, borderRadius: 60, left: 90, top: 90, opacity: 0.16 },
  mascot: { width: 200, height: 200 },
  number: {
    marginTop: -4,
    fontFamily: 'Georgia',
    fontStyle: 'italic',
    fontWeight: '400',
    fontSize: 120,
    lineHeight: 132,
    letterSpacing: -4,
    color: '#fff',
    textShadowColor: colors.accent,
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 26,
  },
  numberLabel: { marginTop: 4, fontSize: 15, fontWeight: '600', color: '#fff' },
  celebrationLabel: { marginTop: -3, marginBottom: 4, fontSize: 12, fontWeight: '800', color: colors.accent },
  moodPill: {
    marginTop: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 7,
    paddingHorizontal: 14,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.accent,
  },
  moodText: { fontFamily: 'Georgia', fontStyle: 'italic', fontSize: 14, color: '#fff' },
  record: { marginTop: 10, fontSize: 12, color: '#8E8E8E' },

  /* Palier */
  goal: { padding: 16, borderRadius: 22, backgroundColor: '#161616', marginBottom: 12 },
  goalHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  goalTitle: { fontSize: 13, fontWeight: '700', color: '#fff' },
  goalValue: { fontSize: 12, fontWeight: '700', color: colors.accent },
  track: { marginTop: 12, height: 12, borderRadius: 6, backgroundColor: '#262626', overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 6, backgroundColor: colors.accent, overflow: 'hidden' },
  shine: { position: 'absolute', top: 0, bottom: 0, width: 34, backgroundColor: '#fff', opacity: 0.35 },
  goalHint: { marginTop: 10, fontSize: 12, color: '#A5A5A5' },

  /* Semaine */
  card: { padding: 16, borderRadius: 22, backgroundColor: '#161616' },
  weekRow: { flexDirection: 'row', justifyContent: 'space-between' },
  weekCol: { alignItems: 'center', gap: 8, flex: 1 },
  weekLabel: { fontSize: 10, fontWeight: '700', color: '#7A7A7A' },
  weekLabelToday: { color: colors.accent },
  dayWrap: { width: '100%', height: 36, alignItems: 'center', justifyContent: 'center' },
  link: { position: 'absolute', top: 15, height: 6, width: '50%', backgroundColor: colors.accent, opacity: 0.45 },
  linkLeft: { left: 0 },
  linkRight: { right: 0 },
  dayCircle: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  dayCircleOn: {
    backgroundColor: colors.accent,
    shadowColor: colors.accent,
    shadowOpacity: 0.7,
    shadowRadius: 9,
    shadowOffset: { width: 0, height: 0 },
    elevation: 6,
  },
  dayCircleMissed: { backgroundColor: '#262626' },
  dayCircleDashed: { borderWidth: 1.5, borderStyle: 'dashed', borderColor: '#4A4A4A' },
  hint: { marginTop: 16, textAlign: 'center', fontSize: 12, lineHeight: 18, color: '#A5A5A5' },
  hintStrong: { color: '#fff', fontWeight: '800' },

  /* Mois */
  monthHead: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginTop: 28,
    marginBottom: 14,
  },
  monthTitle: { fontFamily: 'Georgia', fontStyle: 'italic', fontSize: 22, color: '#fff' },
  monthCount: { fontSize: 11, color: '#8E8E8E' },
  grid: { gap: 6 },
  gridRow: { flexDirection: 'row', gap: 6 },
  gridWeekday: { flex: 1, textAlign: 'center', fontSize: 10, fontWeight: '700', color: '#7A7A7A', marginBottom: 2 },
  square: { flex: 1, aspectRatio: 1, borderRadius: 7, alignItems: 'center', justifyContent: 'center' },
  squareOn: {
    backgroundColor: colors.accent,
    shadowColor: colors.accent,
    shadowOpacity: 0.55,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 0 },
    elevation: 4,
  },
  squareOff: { backgroundColor: '#2A2A2A' },
  squareFuture: { backgroundColor: '#1A1A1A' },
  squareBlank: { backgroundColor: 'transparent' },
  squareText: { fontSize: 10, fontWeight: '700', color: '#7A7A7A' },
  squareTextOn: { color: '#fff' },
  squareTextFuture: { color: '#4A4A4A' },

  legend: { flexDirection: 'row', alignItems: 'center', gap: 7, marginTop: 16 },
  legendDot: { width: 9, height: 9, borderRadius: 5 },
  legendText: { fontSize: 10, color: '#8E8E8E', marginRight: 10 },
});