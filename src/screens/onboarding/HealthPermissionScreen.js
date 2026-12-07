import { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInDown, FadeIn } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import PressableScale from '../../components/PressableScale';
import Button from '../../components/Button';
import Card from '../../components/Card';
import { Colors, Spacing, Radius, Shadow } from '../../theme';
import {
  HEALTHKIT_AVAILABLE,
  requestHealthKitPermission,
  setHealthPermissionStatus,
} from '../../services/healthService';

const HEALTH_FEATURES = [
  { icon: 'footsteps-outline', label: 'Step count',      desc: 'How active you were before eating' },
  { icon: 'heart-outline',     label: 'Heart rate',      desc: 'Your physiological state at mealtime' },
  { icon: 'moon-outline',      label: 'Sleep last night',desc: 'How rest affects your eating choices' },
  { icon: 'flame-outline',     label: 'Active calories', desc: 'Energy expenditure context' },
];

// Maps timeout / error codes to human-readable hints
function errorHint(reason) {
  if (!reason) return null;
  if (reason === 'timeout') {
    return "The Health permission sheet didn't respond in time.\n\nOn a simulator this is expected — HealthKit is only fully supported on a real iPhone. On a real device, open the Health app, go to Settings → Privacy → Health → Snackster and grant access, then try again.";
  }
  if (reason === 'unavailable') {
    return 'Apple HealthKit is not available on this device. You can enter health values manually each time you log a meal.';
  }
  const msg = typeof reason === 'string' ? reason : JSON.stringify(reason);
  if (msg.includes('not available') || msg.includes('isHealthKitAvailable')) {
    return 'HealthKit is not available on this device (iOS Simulator or older device). Use manual entry instead.';
  }
  return `HealthKit error: ${msg}\n\nTap "Use manual entry" to continue.`;
}

export default function HealthPermissionScreen({ navigation }) {
  const [loading, setLoading]   = useState(false);
  const [status,  setStatus]    = useState(null);   // null | 'granted' | 'denied' | 'manual' | 'error'
  const [errMsg,  setErrMsg]    = useState(null);

  useEffect(() => {
    if (!HEALTHKIT_AVAILABLE) {
      setHealthPermissionStatus('manual').then(() => navigation.replace('Main'));
    }
  }, []);

  const handleRequestHealthKit = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setLoading(true);
    setErrMsg(null);

    const result = await requestHealthKitPermission();   // has built-in 12 s timeout
    setLoading(false);

    if (result.success) {
      await setHealthPermissionStatus('granted');
      setStatus('granted');
      setTimeout(() => navigation.replace('Main'), 1200);
    } else {
      await setHealthPermissionStatus('denied');
      setStatus('error');
      setErrMsg(errorHint(result.reason));
    }
  };

  const handleManual = async () => {
    await setHealthPermissionStatus('manual');
    navigation.replace('Main');
  };

  const handleSkip = async () => {
    await setHealthPermissionStatus('denied');
    navigation.replace('Main');
  };

  // ── Success state ────────────────────────────────────────────────────────────
  if (status === 'granted') {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.centerState}>
          <Animated.View entering={FadeIn.duration(400)} style={styles.successCircle}>
            <Text style={{ fontSize: 44 }}>✓</Text>
          </Animated.View>
          <Text style={styles.successTitle}>Apple Health connected!</Text>
          <Text style={styles.successSub}>
            Steps, heart rate, sleep and active calories will be captured automatically.
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  // ── Waiting state (loading overlay hint) ─────────────────────────────────────
  const waitingForSheet = loading;

  return (
    <SafeAreaView style={styles.safe}>
      <LinearGradient colors={['#E8F5EF', '#FAFAF8']} style={styles.headerGrad} />

      <View style={styles.content}>
        {/* Icon */}
        <Animated.View entering={FadeInDown.delay(100).duration(400)} style={styles.iconWrap}>
          <Text style={styles.bigIcon}>{HEALTHKIT_AVAILABLE ? '❤️' : '📊'}</Text>
        </Animated.View>

        {/* Title */}
        <Animated.View entering={FadeInDown.delay(200).duration(400)}>
          <Text style={styles.title}>
            {HEALTHKIT_AVAILABLE ? 'Connect Apple Health' : 'Track health manually'}
          </Text>
          <Text style={styles.subtitle}>
            {HEALTHKIT_AVAILABLE
              ? 'Snackster reads these values automatically at mealtime — no extra steps for you.'
              : 'You can enter health values manually each time you log an eating event.'}
          </Text>
        </Animated.View>

        {/* Feature list */}
        <Animated.View entering={FadeInDown.delay(300).duration(400)} style={styles.featureList}>
          {HEALTH_FEATURES.map((f, i) => (
            <View key={i} style={styles.featureRow}>
              <View style={styles.featureIcon}>
                <Ionicons name={f.icon} size={20} color={Colors.primary} />
              </View>
              <View style={styles.featureText}>
                <Text style={styles.featureLabel}>{f.label}</Text>
                <Text style={styles.featureDesc}>{f.desc}</Text>
              </View>
            </View>
          ))}
        </Animated.View>

        {/* Waiting hint — shown while permission sheet should be on screen */}
        {waitingForSheet && (
          <Animated.View entering={FadeIn.duration(300)} style={styles.waitingCard}>
            <ActivityIndicator color={Colors.primary} size="small" />
            <Text style={styles.waitingText}>
              Look for the Health permission sheet that appeared on your screen…
            </Text>
          </Animated.View>
        )}

        {/* Error / timeout hint */}
        {status === 'error' && errMsg && (
          <Animated.View entering={FadeIn.duration(300)}>
            <Card style={styles.errorCard} variant="flat">
              <View style={styles.errorHeader}>
                <Ionicons name="information-circle-outline" size={18} color={Colors.warning} />
                <Text style={styles.errorTitle}>Couldn't connect</Text>
              </View>
              <Text style={styles.errorText}>{errMsg}</Text>
            </Card>
          </Animated.View>
        )}

        {/* Actions */}
        <Animated.View entering={FadeInDown.delay(400).duration(400)} style={styles.actions}>
          {HEALTHKIT_AVAILABLE && status !== 'error' && (
            <Button
              title={loading ? 'Waiting for Health permission…' : 'Connect Apple Health'}
              onPress={handleRequestHealthKit}
              disabled={loading}
              style={styles.primaryBtn}
              icon={loading ? <ActivityIndicator color="#fff" size="small" /> : null}
            />
          )}

          {/* After an error, offer retry + manual */}
          {status === 'error' && (
            <Button
              title="Try again"
              onPress={handleRequestHealthKit}
              disabled={loading}
              style={styles.primaryBtn}
            />
          )}

          <PressableScale onPress={handleManual} style={styles.secondaryBtn}>
            <Text style={styles.secondaryBtnText}>
              {status === 'error' ? 'Continue with manual entry' : 'Enter values manually instead'}
            </Text>
          </PressableScale>

          <PressableScale onPress={handleSkip} style={styles.skipBtn}>
            <Text style={styles.skipText}>Skip health data entirely</Text>
          </PressableScale>
        </Animated.View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  headerGrad: { height: 8 },
  content: {
    flex: 1,
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.lg,
    gap: 20,
    paddingBottom: 32,
  },

  iconWrap: { alignItems: 'center' },
  bigIcon: { fontSize: 56 },

  title: {
    fontFamily: 'DMSerifDisplay_400Regular',
    fontSize: 26,
    color: Colors.textPrimary,
    lineHeight: 34,
  },
  subtitle: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 14,
    color: Colors.textSecondary,
    lineHeight: 21,
    marginTop: -8,
  },

  featureList: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.xl,
    padding: Spacing.lg,
    gap: 14,
    ...Shadow.soft,
  },
  featureRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  featureIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: Colors.primaryPale,
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureText: { flex: 1 },
  featureLabel: {
    fontFamily: 'DMSans_600SemiBold',
    fontSize: 14,
    color: Colors.textPrimary,
  },
  featureDesc: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 12,
    color: Colors.textTertiary,
    marginTop: 1,
  },

  // Waiting hint
  waitingCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: Colors.primaryPale,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
  },
  waitingText: {
    flex: 1,
    fontFamily: 'DMSans_400Regular',
    fontSize: 13,
    color: Colors.primary,
    lineHeight: 19,
  },

  // Error card
  errorCard: {
    backgroundColor: '#FFFBF0',
    borderColor: Colors.warning,
    padding: Spacing.lg,
    gap: 8,
  },
  errorHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  errorTitle: {
    fontFamily: 'DMSans_600SemiBold',
    fontSize: 14,
    color: Colors.warning,
  },
  errorText: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 13,
    color: Colors.textSecondary,
    lineHeight: 19,
  },

  // Actions
  actions: { gap: 10, marginTop: 'auto' },
  primaryBtn: { width: '100%' },
  secondaryBtn: { alignSelf: 'center', paddingVertical: 10 },
  secondaryBtnText: {
    fontFamily: 'DMSans_500Medium',
    fontSize: 14,
    color: Colors.primary,
    textDecorationLine: 'underline',
  },
  skipBtn: { alignSelf: 'center', paddingVertical: 6 },
  skipText: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 12,
    color: Colors.textTertiary,
  },

  // Success / center state
  centerState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    padding: Spacing.xl,
  },
  successCircle: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: Colors.primaryPale,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
    ...Shadow.medium,
    shadowColor: Colors.primary,
  },
  successTitle: {
    fontFamily: 'DMSerifDisplay_400Regular',
    fontSize: 24,
    color: Colors.textPrimary,
    textAlign: 'center',
  },
  successSub: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 14,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
  },
});
