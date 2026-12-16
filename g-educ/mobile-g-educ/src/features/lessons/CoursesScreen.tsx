import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { File } from 'expo-file-system';
import { useCallback, useMemo, useRef, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { CoursesSkeleton, OfflineSkeleton } from './CoursesSkeleton';
import { EmptyState, ErrorState } from '../../components/ui/Feedback';
import { Screen } from '../../components/ui/Screen';
import { useRemoteData } from '../../hooks/useRemoteData';
import { authService } from '../../services/auth.service';
import { studentService } from '../../services/student.service';
import { offlineDownloads, type OfflineDownload } from '../../services/offline-downloads';
import { useAppDialog } from '../../components/ui/AppDialog';
import { useAuth } from '../../state/AuthProvider';
import { colors } from '../../theme/colors';

// TODO: corriger le nom du fichier de la mascotte « hibou avec lunettes et livre »
const MASCOT = require('../../../assets/cours.webp');

type Tab = 'all' | 'active' | 'offline';

const TABS: { value: Tab; label: string; icon?: keyof typeof Ionicons.glyphMap }[] = [
  { value: 'all', label: 'Toutes' },
  { value: 'active', label: 'En cours' },
  { value: 'offline', label: 'Hors-ligne', icon: 'download-outline' },
];

/* ---------- Symbole de la matière ---------- */
function normalize(text: string) {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function iconFor(name: string): keyof typeof Ionicons.glyphMap {
  const n = normalize(name);
  if (n.includes('math')) return 'calculator-outline';
  if (n.includes('phys') || n.includes('chim')) return 'flask-outline';
  if (n.includes('svt') || n.includes('vie') || n.includes('biolog')) return 'leaf-outline';
  if (n.includes('philo')) return 'bulb-outline';
  if (n.includes('fran') || n.includes('lettre')) return 'book-outline';
  if (n.includes('angl') || n.includes('lang')) return 'chatbubbles-outline';
  if (n.includes('hist') || n.includes('geo')) return 'globe-outline';
  return 'school-outline';
}

/* ---------- Barre de progression ---------- */
function ProgressBar({
  percent,
  onDark = false,
  height = 6,
}: {
  percent: number;
  onDark?: boolean;
  height?: number;
}) {
  const value = Math.max(0, Math.min(percent, 100));
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(value) }}
      style={{
        height,
        borderRadius: height / 2,
        overflow: 'hidden',
        backgroundColor: onDark ? 'rgba(255,255,255,0.2)' : colors.soft,
      }}
    >
      <View
        style={{
          width: `${value}%`,
          height: '100%',
          borderRadius: height / 2,
          backgroundColor: onDark ? '#fff' : colors.ink,
        }}
      />
    </View>
  );
}

/* ---------- Écran ---------- */
export default function CoursesScreen() {
  const { showDialog } = useAppDialog();
  const { user } = useAuth();
  const [search, setSearch] = useState('');
  const [tab, setTab] = useState<Tab>('all');
  const hasFocused = useRef(false);
  const [offlineItems, setOfflineItems] = useState<OfflineDownload[]>([]);
  const [offlineLoading, setOfflineLoading] = useState(false);
  const [offlineError, setOfflineError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const [progressOverview, classes] = await Promise.all([
      studentService.progressOverview(),
      authService.classes(),
    ]);
    return { progressOverview, classes };
  }, []);

  const { data, loading, error, reload } = useRemoteData(
    load,
    [],
    user?.id ? `student-${user.id}-courses` : undefined,
  );
  const schoolClass = data?.classes.find((item) => item.id === user?.classId);
  const subjects = data?.progressOverview.subjects ?? [];

  const reloadOffline = useCallback(async () => {
    setOfflineLoading(true);
    setOfflineError(null);
    try {
      setOfflineItems(await offlineDownloads.list());
    } catch {
      setOfflineError('Impossible de lire les téléchargements enregistrés sur cet appareil.');
    } finally {
      setOfflineLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      if (tab === 'offline') {
        void reloadOffline();
      } else if (hasFocused.current) {
        void reload();
      } else {
        hasFocused.current = true;
      }
    }, [reload, reloadOffline, tab]),
  );

  async function deleteOfflineItem(item: OfflineDownload) {
    showDialog('Supprimer le téléchargement ?', item.title, [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Supprimer',
        style: 'destructive',
        onPress: () => {
          void offlineDownloads
            .remove(item.key)
            .then(() => setOfflineItems((current) => current.filter((entry) => entry.key !== item.key)));
        },
      },
    ]);
  }

  async function openOfflineItem(item: OfflineDownload) {
    if (item.kind === 'PDF') {
      try {
        const file = new File(item.uri);
        if (!(await File.canPreview(file))) {
          throw new Error('Aucun lecteur PDF compatible n’est disponible sur cet appareil.');
        }
        await File.preview(file, { title: item.title, mimeType: 'application/pdf' });
      } catch (err) {
        showDialog(
          'Ouverture impossible',
          err instanceof Error ? err.message : 'Impossible d’ouvrir ce PDF téléchargé.',
        );
      }
    } else {
      router.push({
        pathname: '/(student)/offline/[id]',
        params: { id: item.key, title: item.title, uri: item.uri },
      });
    }
  }

  /* Progression globale, calculée sur toutes les matières */
  const overall = useMemo(() => {
    const total = subjects.reduce((sum, item) => sum + (item.totalLessons ?? 0), 0);
    const done = subjects.reduce((sum, item) => sum + (item.completedLessons ?? 0), 0);
    return { total, done, percent: total ? Math.round((done / total) * 100) : 0 };
  }, [subjects]);

  const activeCount = useMemo(
    () => subjects.filter((item) => item.progressPercent > 0 && item.progressPercent < 100).length,
    [subjects],
  );

  const visible = useMemo(
    () =>
      subjects.filter((item) => {
        const matchesSearch = item.subject.name
          .toLocaleLowerCase('fr')
          .includes(search.trim().toLocaleLowerCase('fr'));
        const matchesTab = tab !== 'active' || (item.progressPercent > 0 && item.progressPercent < 100);
        return matchesSearch && matchesTab;
      }),
    [subjects, search, tab],
  );

  const showSummary = tab !== 'offline' && !loading && !error && subjects.length > 0 && !search;

  return (
    <Screen>
      {/* ---------- En-tête ---------- */}
      <View style={s.header}>
        <View style={s.headerCopy}>
          <Text style={s.title}>Cours</Text>
          <Text style={s.subtitle}>
            {subjects.length
              ? `${subjects.length} matière${subjects.length === 1 ? '' : 's'} cette année`
              : 'Tes matières et tes leçons'}
          </Text>
        </View>
        <View style={s.classBadge}>
          <Ionicons name="people-outline" size={14} color="#fff" />
          <Text style={s.classLabel} numberOfLines={1}>
            {schoolClass?.label ?? 'Ma classe'}
          </Text>
        </View>
      </View>

      {/* ---------- Résumé global + mascotte ---------- */}
      {showSummary && (
        <View style={s.summary}>
          <View style={s.summaryTop}>
            <View>
              <Text style={s.summaryPercent}>{overall.percent} %</Text>
              <Text style={s.summaryLabel}>de ton programme terminé</Text>
            </View>
          </View>
          <ProgressBar percent={overall.percent} onDark height={8} />
          <Text style={s.summaryFoot}>
            {overall.done} leçon{overall.done > 1 ? 's' : ''} terminée{overall.done > 1 ? 's' : ''} sur {overall.total}
          </Text>

          {/* Mascotte à droite, dans la carte */}
          <Image
            source={MASCOT}
            style={s.mascot}
            resizeMode="contain"
            pointerEvents="none"
            accessibilityElementsHidden
            importantForAccessibility="no"
          />
        </View>
      )}

      {/* ---------- Recherche ---------- */}
      <View style={s.search}>
        <Ionicons name="search-outline" size={18} color={colors.textSecondary} />
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Chercher une matière"
          placeholderTextColor={colors.muted}
          selectionColor={colors.ink}
          returnKeyType="search"
          style={s.searchInput}
        />
        {!!search && (
          <Pressable onPress={() => setSearch('')} accessibilityLabel="Effacer la recherche" hitSlop={8}>
            <Ionicons name="close-circle" size={18} color={colors.textSecondary} />
          </Pressable>
        )}
      </View>

      {/* ---------- Filtres ---------- */}
      <View style={s.chips} accessibilityRole="tablist">
        {TABS.map(({ value, label, icon }) => {
          const on = tab === value;
          const count =
            value === 'all' ? subjects.length : value === 'active' ? activeCount : offlineItems.length;
          return (
            <Pressable
              key={value}
              onPress={() => setTab(value)}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              style={[s.chip, on && s.chipOn]}
            >
              {icon && <Ionicons name={icon} size={15} color={on ? '#fff' : colors.ink} />}
              <Text style={[s.chipText, on && s.chipTextOn]}>{label}</Text>
              {count > 0 && (
                <View style={[s.chipCount, on && s.chipCountOn]}>
                  <Text style={[s.chipCountText, on && s.chipCountTextOn]}>{count}</Text>
                </View>
              )}
            </Pressable>
          );
        })}
      </View>

      {/* ---------- Liste ---------- */}
      {tab === 'offline' ? (
        offlineLoading ? (
          <OfflineSkeleton />
        ) : offlineError ? (
          <ErrorState message={offlineError} onRetry={() => void reloadOffline()} />
        ) : offlineItems.length ? (
          <View style={s.list}>
            {offlineItems.map((item) => (
              <View key={item.key} style={s.card}>
                <Pressable
                  onPress={() => openOfflineItem(item)}
                  accessibilityRole="button"
                  style={({ pressed }) => [s.cardMain, pressed && s.pressed]}
                >
                  <View style={s.iconTile}>
                    <Ionicons
                      name={item.kind === 'PDF' ? 'document-text-outline' : 'videocam-outline'}
                      size={21}
                      color="#fff"
                    />
                  </View>
                  <View style={s.copy}>
                    <Text numberOfLines={2} style={s.name}>
                      {item.title}
                    </Text>
                    <View style={s.tags}>
                      <View style={s.tag}>
                        <Text style={s.tagText}>{item.kind === 'PDF' ? 'PDF' : 'Vidéo'}</Text>
                      </View>
                      <Text style={s.meta}>
                        {item.sizeBytes
                          ? `${Math.max(1, Math.round(item.sizeBytes / 1024 / 1024))} Mo`
                          : 'Enregistré sur cet appareil'}
                      </Text>
                    </View>
                  </View>
                  <Ionicons
                    name={item.kind === 'PDF' ? 'open-outline' : 'play-circle-outline'}
                    size={23}
                    color={colors.ink}
                  />
                </Pressable>
                <Pressable
                  onPress={() => void deleteOfflineItem(item)}
                  accessibilityRole="button"
                  accessibilityLabel={`Supprimer ${item.title} des téléchargements`}
                  hitSlop={8}
                  style={s.deleteOffline}
                >
                  <Ionicons name="trash-outline" size={18} color={colors.textSecondary} />
                </Pressable>
              </View>
            ))}
          </View>
        ) : (
          <EmptyState
            title="Aucun cours téléchargé"
            body="Télécharge un PDF ou une vidéo depuis une leçon. Tu la retrouveras ici sans connexion."
          />
        )
      ) : loading ? (
        <CoursesSkeleton />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : visible.length ? (
        <View style={s.list}>
          {visible.map((item) => {
            const lessonCount = item.totalLessons;
            const completed = item.completedLessons;
            const progress = item.progressPercent;
            const chapterCount = item.totalChapters;
            const done = progress >= 100;

            return (
              <Pressable
                key={item.classSubjectId}
                onPress={() =>
                  router.push({
                    pathname: '/(student)/subject/[id]',
                    params: { id: item.classSubjectId, name: item.subject.name },
                  })
                }
                accessibilityRole="button"
                style={({ pressed }) => [s.card, s.subjectCard, pressed && s.pressed]}
              >
                <View style={s.subjectTop}>
                  <View style={s.iconTile}>
                    <Ionicons name={iconFor(item.subject.name)} size={23} color="#fff" />
                  </View>

                  <View style={s.copy}>
                    <Text style={s.name} numberOfLines={1}>
                      {item.subject.name}
                    </Text>
                    <Text style={s.meta}>
                      {chapterCount
                        ? `${chapterCount} chapitre${chapterCount === 1 ? '' : 's'}, ${lessonCount} leçon${lessonCount === 1 ? '' : 's'}`
                        : 'Aucun chapitre disponible'}
                    </Text>
                  </View>

                  {done ? (
                    <View style={s.doneBadge}>
                      <Ionicons name="checkmark" size={14} color="#fff" />
                    </View>
                  ) : (
                    <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />
                  )}
                </View>

                {!!chapterCount && (
                  <View style={s.progressBlock}>
                    <ProgressBar percent={progress} />
                    <View style={s.progressMeta}>
                      <Text style={s.progressText}>
                        {completed}/{lessonCount} leçons terminées
                      </Text>
                      <Text style={s.progressPercent}>{progress} %</Text>
                    </View>
                  </View>
                )}
              </Pressable>
            );
          })}
        </View>
      ) : (
        <EmptyState
          title={
            search
              ? 'Aucune matière trouvée'
              : tab === 'active'
                ? 'Aucune matière en cours'
                : 'Aucune matière disponible'
          }
          body={
            search
              ? 'Essaie un autre nom de matière.'
              : 'Les matières de ta classe apparaîtront ici dès que leur programme sera publié.'
          }
        />
      )}
    </Screen>
  );
}

const s = StyleSheet.create({
  /* En-tête */
  header: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 18,
  },
  headerCopy: { flex: 1 },
  title: { fontSize: 34, fontWeight: '800', letterSpacing: -1.4, color: colors.ink },
  subtitle: { fontSize: 13, color: colors.textSecondary, marginTop: 2 },
  classBadge: {
    maxWidth: 160,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 999,
    backgroundColor: colors.ink,
    marginBottom: 4,
  },
  classLabel: { color: '#fff', fontSize: 12, fontWeight: '700', flexShrink: 1 },

  /* Résumé */
  summary: {
    minHeight: 170,
    padding: 20,
    paddingRight: 130, // laisse la place à la mascotte à droite
    borderRadius: 26,
    backgroundColor: colors.ink,
    marginBottom: 16,
    gap: 14,
    justifyContent: 'center',
  },
  summaryTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  summaryPercent: { fontSize: 40, fontWeight: '800', letterSpacing: -1.6, color: '#fff' },
  summaryLabel: { fontSize: 13, color: 'rgba(255,255,255,0.7)', marginTop: 2 },
  summaryFoot: { fontSize: 12, fontWeight: '600', color: 'rgba(255,255,255,0.7)' },

  /* Mascotte (dans la carte) */
  mascot: {
    position: 'absolute',
    right: 0,
    bottom: 10,
    width: 155,
    height: 155,
  },

  /* Recherche */
  search: {
    height: 50,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: '#F3F3EF',
  },
  searchInput: { flex: 1, color: colors.ink, fontSize: 14, paddingVertical: 0 },

  /* Filtres */
  chips: { flexDirection: 'row', gap: 8, marginTop: 14, marginBottom: 16 },
  chip: {
    height: 40,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingLeft: 15,
    paddingRight: 10,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E6E6E2',
    backgroundColor: '#fff',
  },
  chipOn: { backgroundColor: colors.ink, borderColor: colors.ink },
  chipText: { fontSize: 12.5, fontWeight: '600', color: colors.ink },
  chipTextOn: { color: '#fff', fontWeight: '700' },
  chipCount: {
    minWidth: 20,
    height: 20,
    paddingHorizontal: 6,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.soft,
  },
  chipCountOn: { backgroundColor: 'rgba(255,255,255,0.2)' },
  chipCountText: { fontSize: 11, fontWeight: '700', color: colors.ink },
  chipCountTextOn: { color: '#fff' },

  /* Cartes communes */
  list: { gap: 12 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 14,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  pressed: { opacity: 0.75 },
  iconTile: {
    width: 50,
    height: 50,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.ink,
  },
  copy: { flex: 1 },
  name: { fontSize: 16, fontWeight: '700', color: colors.ink },
  meta: { fontSize: 12, color: colors.textSecondary, marginTop: 3 },

  /* Carte matière */
  subjectCard: { flexDirection: 'column', alignItems: 'stretch', gap: 14 },
  subjectTop: { flexDirection: 'row', alignItems: 'center', gap: 13 },
  doneBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.ink,
  },
  progressBlock: { gap: 8 },
  progressMeta: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  progressText: { fontSize: 11.5, color: colors.textSecondary },
  progressPercent: { fontSize: 12, fontWeight: '700', color: colors.ink },

  /* Hors-ligne */
  cardMain: { flex: 1, minHeight: 50, flexDirection: 'row', alignItems: 'center', gap: 13 },
  tags: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 5 },
  tag: {
    paddingVertical: 2,
    paddingHorizontal: 8,
    borderRadius: 8,
    backgroundColor: colors.soft,
  },
  tagText: { fontSize: 11, fontWeight: '700', color: colors.ink },
  deleteOffline: {
    width: 38,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderLeftWidth: StyleSheet.hairlineWidth,
    borderLeftColor: colors.border,
  },
});