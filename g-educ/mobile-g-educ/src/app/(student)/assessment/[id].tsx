import { useCallback, useState } from 'react';
import { StyleSheet, Text, View, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, router } from 'expo-router';
import { Screen } from '../../../components/ui/Screen';
import { Panel } from '../../../components/ui/Panel';
import { Button } from '../../../components/ui/Button';
import { EmptyState, ErrorState, LoadingState } from '../../../components/ui/Feedback';
import { studentService } from '../../../services/student.service';
import { useRemoteData } from '../../../hooks/useRemoteData';
import { colors } from '../../../theme/colors';

const MASCOT_QUIZ = require('../../../../assets/quizPage.webp');
const MASCOT_EXERCISE = require('../../../../assets/expoPage.webp');
const PDF_STEPS = [
  'Lis l’énoncé PDF.',
  'Traite l’exercice dans ton cahier.',
  'Ouvre la correction quand tu as terminé.',
];

export default function AssessmentDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const load = useCallback(() => studentService.assessment(id), [id]);
  const { data, loading, error, reload } = useRemoteData(load, [id]);
  const [correctionLoading, setCorrectionLoading] = useState(false);
  const [correctionError, setCorrectionError] = useState('');

  const duration = data?.durationSeconds ? Math.ceil(data.durationSeconds / 60) : data?.durationMinutes;
  const pdfExercise = data?.kind === 'EXERCICE' && data.exerciseFormat === 'PDF';
  const isExercise = data?.kind === 'EXERCICE';

  async function showCorrection() {
    setCorrectionLoading(true);
    setCorrectionError('');
    try {
      const correction = await studentService.exerciseCorrection(id);
      router.push({
        pathname: '/(student)/pdf/[id]',
        params: { id: `${id}-correction`, url: correction.downloadUrl, title: correction.name },
      });
    } catch (reason) {
      setCorrectionError(reason instanceof Error ? reason.message : 'La correction ne peut pas être ouverte.');
    } finally {
      setCorrectionLoading(false);
    }
  }

  const stats: { icon: keyof typeof Ionicons.glyphMap; value: string; label: string }[] = data
    ? [
        { icon: 'help-circle-outline', value: String(data.questions?.length ?? 0), label: 'Questions' },
        { icon: 'time-outline', value: duration ? `${duration} min` : 'Libre', label: 'Durée' },
        ...(data.passingPercent != null
          ? [{ icon: 'trophy-outline' as const, value: `${data.passingPercent} %`, label: 'Réussite' }]
          : []),
      ]
    : [];

  return (
    <Screen back title={data?.title ?? 'Évaluation'} subtitle={data?.chapter?.title ?? 'Prépare-toi, puis lance le quiz.'}>
      {loading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : !data ? (
        <EmptyState title="Introuvable" body="Cette évaluation n’est plus disponible." />
      ) : (
        <>
          {/* ---------- Bandeau ---------- */}
        <View style={[styles.hero, isExercise && styles.heroExercise]}>
          <View style={isExercise && styles.heroText}>
            <View style={styles.heroPill}>
              <Ionicons
                name={isExercise ? (pdfExercise ? 'document-text-outline' : 'create-outline') : 'bulb-outline'}
                size={14}
                color="#fff"
              />
              <Text style={styles.heroPillText}>{isExercise ? 'Exercice' : 'Quiz'}</Text>
            </View>
            <Text style={styles.title}>{data.title}</Text>
            <Text style={styles.copy}>
              {isExercise
                ? 'Lis l’énoncé et rédige ta réponse.'
                : 'Prends le temps de lire chaque question. Tes réponses seront corrigées après l’envoi.'}
            </Text>
          </View>

          {isExercise && (
            <Image
              source={MASCOT_EXERCISE}
              style={styles.mascotExercise}
              resizeMode="contain"
              pointerEvents="none"
              accessibilityElementsHidden
              importantForAccessibility="no"
            />
          )}
        </View>

          {/* ---------- Chiffres clés ---------- */}
          {!pdfExercise && (
            <View style={styles.stats}>
              {stats.map((stat) => (
                <Panel key={stat.label} style={styles.stat}>
                  <View style={styles.statIcon}>
                    <Ionicons name={stat.icon} size={17} color={colors.ink} />
                  </View>
                  <Text style={styles.value}>{stat.value}</Text>
                  <Text style={styles.label}>{stat.label}</Text>
                </Panel>
              ))}
            </View>
          )}

          {/* ---------- Consignes ---------- */}
          {!!data.instructions && (
            <Panel style={styles.block}>
              <View style={styles.blockHead}>
                <Ionicons name="information-circle-outline" size={18} color={colors.ink} />
                <Text style={styles.instructionTitle}>Consignes</Text>
              </View>
              <Text style={styles.instructions}>{data.instructions}</Text>
            </Panel>
          )}

          {pdfExercise ? (
            <>
              {/* ---------- Étapes (exercice PDF) ---------- */}
              <Panel style={styles.block}>
                <View style={styles.blockHead}>
                  <Ionicons name="journal-outline" size={18} color={colors.ink} />
                  <Text style={styles.instructionTitle}>Exercice dans ton cahier</Text>
                </View>
                <View style={styles.steps}>
                  {PDF_STEPS.map((step, index) => (
                    <View key={step} style={styles.step}>
                      <View style={styles.stepNumber}>
                        <Text style={styles.stepNumberText}>{index + 1}</Text>
                      </View>
                      <Text style={styles.stepText}>{step}</Text>
                    </View>
                  ))}
                </View>
              </Panel>

              <Button
                disabled={!data.exercisePdf?.downloadUrl}
                onPress={() =>
                  data.exercisePdf &&
                  router.push({
                    pathname: '/(student)/pdf/[id]',
                    params: { id: `${id}-exercise`, url: data.exercisePdf.downloadUrl, title: data.exercisePdf.name },
                  })
                }
                style={styles.primary}
              >
                Lire l’énoncé PDF
              </Button>
              <Button loading={correctionLoading} onPress={showCorrection} style={styles.secondary}>
                Voir la correction maintenant
              </Button>

              {!!correctionError && (
                <View style={styles.errorRow}>
                  <Ionicons name="alert-circle-outline" size={16} color={colors.danger} />
                  <Text style={styles.error}>{correctionError}</Text>
                </View>
              )}
            </>
          ) : (
            <Button
              onPress={() => router.push({ pathname: '/(student)/assessment/[id]/attempt', params: { id } })}
              style={styles.primary}
            >
              {isExercise ? 'Commencer l’exercice' : 'Commencer le quiz'}
            </Button>
          )}

                  {!isExercise && (
          <View style={styles.mascotArea} pointerEvents="none">
            <View style={styles.mascotGroup}>
              <View style={styles.bubble}>
                <Text style={styles.bubbleText}>Prêt ?{'\n'}C’est parti !</Text>
                <View style={styles.bubbleTail} />
              </View>
              <Image
                source={MASCOT_QUIZ}
                style={styles.mascotQuiz}
                resizeMode="contain"
                accessibilityElementsHidden
                importantForAccessibility="no"
              />
            </View>
          </View>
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
    padding: 22,
    borderRadius: 26,
    marginBottom: 14,
  },
    /* Bandeau exercice + mascotte */
  heroExercise: { minHeight: 150, justifyContent: 'center' },
  heroText: { paddingRight: 110 }, // laisse la place à la mascotte
  mascotExercise: {
    position: 'absolute',
    right: 12,
    bottom: 12,
    width: 115,
    height: 115,
  },

  /* Mascotte du quiz */
  mascotArea: { alignItems: 'center', marginTop: 24, marginBottom: 12 },
  mascotGroup: { width: 300, height: 290 },
  mascotQuiz: {
    position: 'absolute',
    left: 10,
    bottom: 0,
    width: 270,
    height: 260,
  },
  bubble: {
    position: 'absolute',
    right: 0,
    top: 0,
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    backgroundColor: '#fff',
    borderWidth: 1.5,
    borderColor: '#E6E6E2',
  },
  bubbleText: { fontSize: 14, lineHeight: 19, color: colors.ink, textAlign: 'center' },
  bubbleTail: {
    position: 'absolute',
    left: 20,
    bottom: -7,
    width: 12,
    height: 12,
    backgroundColor: '#fff',
    borderRightWidth: 1.5,
    borderBottomWidth: 1.5,
    borderColor: '#E6E6E2',
    transform: [{ rotate: '75deg' }],
  },
  heroPill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
  heroPillText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  title: { color: '#fff', fontSize: 24, lineHeight: 28, letterSpacing: -0.7, fontWeight: '800', marginTop: 18 },
  copy: { color: '#C1C1C1', fontSize: 13, lineHeight: 19, marginTop: 10 },

  /* Chiffres clés */
  stats: { flexDirection: 'row', gap: 10, marginBottom: 14 },
  stat: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
    paddingVertical: 16,
    gap: 2,
  },
  statIcon: {
    width: 34,
    height: 34,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.soft,
    marginBottom: 8,
  },
  value: { color: colors.ink, fontSize: 18, fontWeight: '800', letterSpacing: -0.4 },
  label: { color: colors.textSecondary, fontSize: 11.5, fontWeight: '600' },

  /* Blocs de texte */
  block: { marginBottom: 14 },
  blockHead: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 },
  instructionTitle: { color: colors.ink, fontSize: 15, fontWeight: '700' },
  instructions: { color: colors.textSecondary, fontSize: 13, lineHeight: 20 },

  /* Étapes */
  steps: { gap: 12 },
  step: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  stepNumber: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.ink,
  },
  stepNumberText: { color: '#fff', fontSize: 12, fontWeight: '800' },
  stepText: { flex: 1, color: colors.ink, fontSize: 13, lineHeight: 19 },

  /* Actions */
  primary: { marginTop: 4 },
  secondary: { marginTop: 10 },
  errorRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 12 },
  error: { flex: 1, color: colors.danger, fontSize: 12.5, lineHeight: 18 },
});