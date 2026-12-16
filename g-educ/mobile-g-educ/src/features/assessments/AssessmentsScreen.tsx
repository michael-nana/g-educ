import { useCallback, useMemo, useRef, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { Screen } from '../../components/ui/Screen';
import { Panel } from '../../components/ui/Panel';
import { EmptyState, ErrorState, LoadingState } from '../../components/ui/Feedback';
import { useRemoteData } from '../../hooks/useRemoteData';
import { studentService } from '../../services/student.service';
import { colors, radius } from '../../theme/colors';

const MASCOT = require('../../../assets/quiz.webp');

type KindFilter = 'TOUS' | 'EXERCICE' | 'QUIZ';

const FILTERS: { value: KindFilter; label: string }[] = [
  { value: 'TOUS', label: 'Tous' },
  { value: 'EXERCICE', label: 'Exercices' },
  { value: 'QUIZ', label: 'Quiz' },
];

function formatDate(value: string) {
  return new Date(value).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
}

export default function AssessmentsScreen() {
  const [kindFilter, setKindFilter] = useState<KindFilter>('TOUS');

  const load = useCallback(async () => {
    const [assessments, attempts] = await Promise.all([
      studentService.assessments(),
      studentService.attempts(),
    ]);
    return { assessments, attempts };
  }, []);

  const { data, loading, error, reload } = useRemoteData(load, []);

  const hasFocused = useRef(false);
  useFocusEffect(
    useCallback(() => {
      if (hasFocused.current) void reload();
      else hasFocused.current = true;
    }, [reload]),
  );

  const completedIds = useMemo(
    () => new Set(data?.attempts.map((attempt) => attempt.assessmentId) ?? []),
    [data?.attempts],
  );

  const todo = useMemo(
    () => data?.assessments.filter((item) => !completedIds.has(item.id)) ?? [],
    [data?.assessments, completedIds],
  );

  const available = useMemo(
    () => todo.filter((item) => kindFilter === 'TOUS' || item.kind === kindFilter),
    [todo, kindFilter],
  );

  const counts: Record<KindFilter, number> = {
    TOUS: todo.length,
    EXERCICE: todo.filter((item) => item.kind === 'EXERCICE').length,
    QUIZ: todo.filter((item) => item.kind === 'QUIZ').length,
  };

  const doneCount = data?.attempts.length ?? 0;

  return (
    <Screen title="Challenge" subtitle="Choisis un exercice ou un quiz et relève le défi.">
      {/* ---------- Bandeau ---------- */}
      <View style={styles.hero}>
        <Image source={MASCOT} style={styles.mascot} resizeMode="contain" />

        <View style={styles.heroTop}>
          <View style={styles.heroPill}>
            <Text style={styles.heroGlyph}>✳</Text>
            <Text style={styles.heroPillText}>À toi de jouer</Text>
          </View>
        </View>

        <View style={styles.heroCopy}>
          <Text style={styles.heroTitle}>Chaque réponse{'\n'}te fait progresser.</Text>
          <Text style={styles.heroSub}>Prends le temps de montrer ce que tu as appris.</Text>
        </View>

        <View style={styles.heroStats}>
          <View style={styles.heroStat}>
            <Text style={styles.heroStatValue}>{loading ? '–' : todo.length}</Text>
            <Text style={styles.heroStatLabel}>à faire</Text>
          </View>
          <View style={styles.heroDivider} />
          <View style={styles.heroStat}>
            <Text style={styles.heroStatValue}>{loading ? '–' : doneCount}</Text>
            <Text style={styles.heroStatLabel}>terminé{doneCount > 1 ? 's' : ''}</Text>
          </View>
        </View>
      </View>

      {/* ---------- À faire ---------- */}
      <View style={styles.sectionHead}>
        <Text style={styles.sectionTitle}>À faire</Text>
        <Text style={styles.small}>
          {loading ? '…' : `${available.length} disponible${available.length > 1 ? 's' : ''}`}
        </Text>
      </View>

      <View style={styles.filters} accessibilityRole="tablist">
        {FILTERS.map(({ value, label }) => {
          const on = kindFilter === value;
          return (
            <Pressable
              key={value}
              onPress={() => setKindFilter(value)}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              style={[styles.filter, on && styles.filterActive]}
            >
              <Text style={[styles.filterText, on && styles.filterTextActive]}>{label}</Text>
              {!loading && counts[value] > 0 && (
                <View style={[styles.filterCount, on && styles.filterCountActive]}>
                  <Text style={[styles.filterCountText, on && styles.filterCountTextActive]}>
                    {counts[value]}
                  </Text>
                </View>
              )}
            </Pressable>
          );
        })}
      </View>

      {loading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : (
        <>
          {available.length ? (
            available.map((assessment, index) => {
              const isQuiz = assessment.kind === 'QUIZ';
              const first = index === 0;
              const icon: keyof typeof Ionicons.glyphMap = isQuiz
                ? 'bulb-outline'
                : assessment.exerciseFormat === 'PDF'
                  ? 'document-text-outline'
                  : 'create-outline';
              const format = isQuiz
                ? 'Choix de réponses'
                : assessment.exerciseFormat === 'PDF'
                  ? 'Énoncé PDF'
                  : 'Réponse rédigée';

              return (
                <Pressable
                  key={assessment.id}
                  onPress={() =>
                    router.push({ pathname: '/(student)/assessment/[id]', params: { id: assessment.id } })
                  }
                  accessibilityRole="button"
                  style={({ pressed }) => [styles.assessmentCard, pressed && styles.pressed]}
                >
                  <View style={[styles.assessmentMark, first && styles.assessmentMarkActive]}>
                    <Ionicons name={icon} size={22} color={first ? '#fff' : colors.ink} />
                  </View>

                  <View style={styles.assessmentCopy}>
                    <Text numberOfLines={2} style={styles.assessmentTitle}>
                      {assessment.title}
                    </Text>
                    <View style={styles.tags}>
                      <View style={styles.tag}>
                        <Text style={styles.tagText}>{isQuiz ? 'Quiz' : 'Exercice'}</Text>
                      </View>
                      <Text style={styles.assessmentMeta}>{format}</Text>
                      {!!assessment.durationSeconds && (
                        <View style={styles.duration}>
                          <Ionicons name="time-outline" size={12} color={colors.textSecondary} />
                          <Text style={styles.assessmentMeta}>
                            {Math.max(1, Math.round(assessment.durationSeconds / 60))} min
                          </Text>
                        </View>
                      )}
                    </View>
                  </View>

                  <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />
                </Pressable>
              );
            })
          ) : (
            <Panel>
              <EmptyState
                title="Rien à faire pour le moment"
                body={
                  kindFilter === 'TOUS'
                    ? 'Les exercices et quiz publiés apparaîtront ici.'
                    : `Aucun ${kindFilter === 'EXERCICE' ? 'exercice' : 'quiz'} disponible pour le moment.`
                }
              />
            </Panel>
          )}

          {/* ---------- Terminés ---------- */}
          <View style={[styles.sectionHead, styles.sectionSpaced]}>
            <Text style={styles.sectionTitle}>Terminés</Text>
            <Text style={styles.small}>Quiz et exercices envoyés</Text>
          </View>

          {data?.attempts.length ? (
            data.attempts.slice(0, 5).map((attempt) => {
              const good = attempt.maxScore > 0 && attempt.score / attempt.maxScore >= 0.5;
              return (
                <Pressable
                  key={attempt.id}
                  onPress={() =>
                    router.push({ pathname: '/(student)/attempts/[id]', params: { id: attempt.id } })
                  }
                  accessibilityRole="button"
                  style={({ pressed }) => [styles.resultCard, pressed && styles.pressed]}
                >
                  <View style={[styles.resultIcon, !good && styles.resultIconNeutral]}>
                    <Ionicons
                      name="checkmark"
                      size={18}
                      color={good ? colors.success : colors.textSecondary}
                    />
                  </View>

                  <View style={styles.resultCopy}>
                    <Text numberOfLines={1} style={styles.assessmentTitle}>
                      {attempt.assessment.title}
                    </Text>
                    <Text style={styles.assessmentMeta}>Envoyé le {formatDate(attempt.submittedAt)}</Text>
                  </View>

                  <View style={styles.scoreBox}>
                    <Text style={styles.score}>
                      {attempt.score}
                      <Text style={styles.maxScore}>/{attempt.maxScore}</Text>
                    </Text>
                  </View>
                </Pressable>
              );
            })
          ) : (
            <Panel>
              <Text style={styles.emptyHistory}>Tes résultats apparaîtront ici après une évaluation.</Text>
            </Panel>
          )}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  /* Bandeau */
  hero: {
    backgroundColor: colors.ink,
    borderRadius: 26,
    padding: 20,
    minHeight: 260,
    justifyContent: 'space-between',
    gap: 16,
    overflow: 'hidden',
    marginBottom: 24,
  },
  mascot: {
    position: 'absolute',
    top: 4,
    right: -14,
    width: 150,
    height: 150,
  },
  heroTop: { flexDirection: 'row', alignItems: 'center' },
  heroPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  heroGlyph: { color: colors.accent, fontSize: 15 },
  heroPillText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  heroCopy: { paddingRight: 20 },
  heroTitle: { color: '#fff', fontSize: 27, lineHeight: 31, letterSpacing: -0.8, fontWeight: '800' },
  heroSub: { color: '#B8B8B8', fontSize: 12.5, lineHeight: 18, marginTop: 8 },
  heroStats: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  heroStat: { flex: 1, alignItems: 'center' },
  heroStatValue: { color: '#fff', fontSize: 22, fontWeight: '800', letterSpacing: -0.6 },
  heroStatLabel: { color: '#AFAFAF', fontSize: 11, marginTop: 1 },
  heroDivider: { width: 1, height: 28, backgroundColor: 'rgba(255,255,255,0.18)' },

  /* Sections */
  sectionHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: 12,
  },
  sectionSpaced: { marginTop: 22 },
  sectionTitle: { color: colors.ink, fontSize: 20, fontWeight: '800', letterSpacing: -0.5 },
  small: { color: colors.textSecondary, fontSize: 11.5 },

  /* Filtres */
  filters: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  filter: {
    height: 38,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingLeft: 15,
    paddingRight: 10,
    borderRadius: 19,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  filterActive: { backgroundColor: colors.ink, borderColor: colors.ink },
  filterText: { color: colors.textSecondary, fontSize: 12.5, fontWeight: '700' },
  filterTextActive: { color: '#fff' },
  filterCount: {
    minWidth: 20,
    height: 20,
    paddingHorizontal: 6,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.soft,
  },
  filterCountActive: { backgroundColor: 'rgba(255,255,255,0.2)' },
  filterCountText: { color: colors.ink, fontSize: 11, fontWeight: '700' },
  filterCountTextActive: { color: '#fff' },

  /* Carte à faire */
  assessmentCard: {
    minHeight: 84,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 22,
    padding: 14,
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
  },
  assessmentMark: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: colors.soft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  assessmentMarkActive: { backgroundColor: colors.ink },
  assessmentCopy: { flex: 1 },
  assessmentTitle: { color: colors.ink, fontSize: 15, fontWeight: '700' },
  assessmentMeta: { color: colors.textSecondary, fontSize: 11.5 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginTop: 7 },
  tag: {
    paddingVertical: 2,
    paddingHorizontal: 8,
    borderRadius: 8,
    backgroundColor: colors.soft,
  },
  tagText: { color: colors.ink, fontSize: 11, fontWeight: '700' },
  duration: { flexDirection: 'row', alignItems: 'center', gap: 3 },

  /* Carte terminée */
  resultCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    minHeight: 70,
    paddingHorizontal: 14,
    marginBottom: 9,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
  },
  resultIcon: {
    width: 38,
    height: 38,
    borderRadius: 13,
    backgroundColor: '#EAF1EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  resultIconNeutral: { backgroundColor: colors.soft },
  resultCopy: { flex: 1 },
  scoreBox: {
    paddingVertical: 6,
    paddingHorizontal: 11,
    borderRadius: 12,
    backgroundColor: colors.soft,
  },
  score: { fontSize: 16, color: colors.ink, fontWeight: '800' },
  maxScore: { fontSize: 11, color: colors.textSecondary, fontWeight: '500' },
  emptyHistory: { color: colors.textSecondary, fontSize: 13, textAlign: 'center', lineHeight: 19 },
  pressed: { opacity: 0.8, transform: [{ scale: 0.99 }] },
});