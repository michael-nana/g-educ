import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { authService } from '../../services/auth.service';
import { colors } from '../../theme/colors';

// TODO: corriger le nom du fichier si besoin
const MASCOT = require('../../../assets/signup.webp');
const TOTAL_STEPS = 3;
export default function Register() {
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const canSubmit = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) && !busy;
  async function submit() {
    if (!canSubmit) return;
    setBusy(true); setError('');
    const normalizedEmail = email.trim().toLowerCase();
    try {
      await authService.requestRegistrationOtp(normalizedEmail);
      router.push({ pathname: '/(auth)/verify-otp', params: { email: normalizedEmail } });
    } catch (e) { setError(e instanceof Error ? e.message : 'Code email impossible a envoyer.'); }
    finally { setBusy(false); }
  }
  return <SafeAreaView style={s.safe}><KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={s.flex}>
    <View style={s.top}><Pressable onPress={() => router.canGoBack() ? router.back() : router.replace('/(auth)/login')} accessibilityRole="button" style={s.back}><Ionicons name="arrow-back" size={18} color={colors.ink}/></Pressable><View style={s.progress} accessibilityRole="progressbar" accessibilityLabel={`Step 1 of ${TOTAL_STEPS}`}>{Array.from({length:TOTAL_STEPS},(_,i)=><View key={i} style={[s.segment,i===0&&s.segmentOn]}/>)}</View></View>
    <View style={s.body}><Text style={s.title}>Ton adresse <Text style={s.italic}>email</Text></Text><Text style={s.subtitle}>Elle servira a te connecter et a recevoir tes codes de verification.</Text>
      <View style={[s.field,!!error&&s.fieldError]}><Ionicons name="mail-outline" size={19} color={colors.ink}/><TextInput value={email} onChangeText={v=>{setEmail(v);setError('')}} placeholder="nom@exemple.com" keyboardType="email-address" textContentType="emailAddress" autoComplete="email" autoCapitalize="none" autoCorrect={false} returnKeyType="done" onSubmitEditing={submit} style={s.input} accessibilityLabel="Adresse email"/></View>
      {!!error&&<Text style={s.error} accessibilityRole="alert">{error}</Text>}
      {!!error&&<Text style={s.error} accessibilityRole="alert">{error}</Text>}

<View style={s.mascotArea} pointerEvents="none">
  <View style={s.mascotGroup}>
    <View style={s.bubble}>
      <Text style={s.bubbleText}>Je t’envoie{'\n'}un code <Text style={s.bubbleAccent}>!</Text></Text>
      <View style={s.bubbleTail} />
    </View>
    <Image source={MASCOT} style={s.mascot} resizeMode="contain" accessibilityElementsHidden importantForAccessibility="no" />
  </View>
</View>
    </View>
    <View style={s.footer}><Pressable onPress={submit} disabled={!canSubmit} accessibilityRole="button" accessibilityState={{disabled:!canSubmit,busy}} style={[s.button,!canSubmit&&s.buttonOff]}>{busy?<ActivityIndicator color="#fff"/>:<Text style={s.buttonText}>Recevoir le code par email</Text>}</Pressable></View>
  </KeyboardAvoidingView></SafeAreaView>;
}
const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#fff' },
  flex: { flex: 1, paddingHorizontal: 20 },

  /* Barre du haut */
  top: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingTop: 8 },
  back: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    borderColor: '#E6E6E2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  progress: { flex: 1, flexDirection: 'row', gap: 6 },
  segment: { flex: 1, height: 4, borderRadius: 2, backgroundColor: '#ECECE8' },
  segmentOn: { backgroundColor: colors.ink },

  /* Contenu */
  body: { flex: 1, paddingTop: 36 },
  title: {
    fontSize: 30,
    fontWeight: '700',
    letterSpacing: -1.2,
    lineHeight: 36,
    color: colors.ink,
  },
  italic: { fontFamily: 'Georgia', fontStyle: 'italic', fontWeight: '400' },
  subtitle: {
    fontSize: 13,
    lineHeight: 19,
    color: colors.textSecondary,
    marginTop: 10,
    marginBottom: 28,
  },

  /* Champ email */
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    height: 60,
    paddingHorizontal: 16,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: '#E6E6E2',
    backgroundColor: '#fff',
  },
  fieldError: { borderColor: colors.danger },
  input: { flex: 1, height: '100%', fontSize: 16, color: colors.ink, padding: 0 },
  error: { marginTop: 12, fontSize: 12, lineHeight: 17, color: colors.danger },

  /* Mascotte */
  mascotArea: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  mascotGroup: { width: 290, height: 270 },
  mascot: {
    position: 'absolute',
    left: 0,
    bottom: 0,
    width: 340,
    height: 340,
  },
  bubble: {
    position: 'absolute',
    right: 0,
    top: -100,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 22,
    backgroundColor: '#fff',
    borderWidth: 1.5,
    borderColor: '#E6E6E2',
  },
  bubbleText: { fontSize: 13, lineHeight: 18, color: colors.ink, textAlign: 'center' },
  bubbleAccent: { color: '#FF8A2B', fontWeight: '800' },
  bubbleTail: {
    position: 'absolute',
    left: 16,
    bottom: -7,
    width: 12,
    height: 12,
    backgroundColor: '#fff',
    borderRightWidth: 1.5,
    borderBottomWidth: 1.5,
    borderColor: '#E6E6E2',
    transform: [{ rotate: '75deg' }],
  },

  /* Bouton */
  footer: { paddingTop: 12, paddingBottom: 12 },
  button: {
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonOff: { opacity: 0.35 },
  buttonText: { color: '#fff', fontSize: 15, fontWeight: '700' },
});