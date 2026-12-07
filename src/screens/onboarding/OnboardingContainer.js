import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TextInput,
  KeyboardAvoidingView, Platform,
} from 'react-native';
import Animated, {
  useSharedValue, useAnimatedStyle, withSpring,
  SlideInRight, SlideOutLeft,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import {SafeAreaView, useSafeAreaInsets} from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import StepIndicator from '../../components/StepIndicator';
import Button from '../../components/Button';
import PressableScale from '../../components/PressableScale';
import { Colors, Spacing, Radius, Shadow } from '../../theme';
import { saveProfile, setOnboardingDone } from '../../storage/storage';
import {
  getPushToken,
  requestNotificationPermission,
} from '../../services/notificationService';

// ─── STEP 1: Basic Info ───────────────────────────────────────────────────────
const OCCUPATIONS = ['Student', 'Professional', 'Unemployed', 'Retired', 'Other'];
const GENDERS = [
  { id: 'male', label: 'Male', emoji: '👨' },
  { id: 'female', label: 'Female', emoji: '👩' },
  { id: 'nonbinary', label: 'Non-binary', emoji: '🧑' },
  { id: 'prefer_not', label: 'Prefer not to say', emoji: '🤐' },
];

function Step1({ data, onChange }) {
  const increment = () => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); onChange({ age: Math.min(99, data.age + 1) }); };
  const decrement = () => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); onChange({ age: Math.max(1, data.age - 1) }); };

  return (
    <View style={styles.stepContent}>
      <Text style={styles.stepTitle}>Tell us about yourself</Text>
      <Text style={styles.stepSubtitle}>This helps personalize your experience</Text>

      <View style={styles.section}>
        <Text style={styles.label}>Age</Text>
        <View style={styles.stepper}>
          <PressableScale onPress={decrement} style={styles.stepperBtn}>
            <Text style={styles.stepperBtnText}>−</Text>
          </PressableScale>
          <TextInput
              style={styles.stepperValue}
              value={data.age > 0 ? data.age.toString() : ''}
              onChangeText={(t) => {
                const n = parseInt(t);
                if (!isNaN(n)) onChange({ age: Math.min(99, Math.max(1, n)) });
              }}
              keyboardType="number-pad"
          />
          <PressableScale onPress={increment} style={styles.stepperBtn}>
            <Text style={styles.stepperBtnText}>+</Text>
          </PressableScale>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.label}>Gender</Text>
        <View style={styles.genderGrid}>
          {GENDERS.map((g) => (
            <PressableScale
              key={g.id}
              onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); onChange({ gender: g.id }); }}
              style={[styles.genderCard, data.gender === g.id && styles.genderCardSelected]}
            >
              <Text style={styles.genderEmoji}>{g.emoji}</Text>
              <Text style={[styles.genderLabel, data.gender === g.id && styles.genderLabelSelected]}>{g.label}</Text>
            </PressableScale>
          ))}
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.label}>Occupation</Text>
        <ScrollView showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
          {OCCUPATIONS.map((o) => (
            <PressableScale
              key={o}
              onPress={() => onChange({ occupation: o })}
              style={[styles.chip, data.occupation === o && styles.chipSelected]}
            >
              <Text style={[styles.chipText, data.occupation === o && styles.chipTextSelected]}>{o}</Text>
            </PressableScale>
          ))}
        </ScrollView>
      </View>
    </View>
  );
}

// ─── STEP 2: Dietary Habits ───────────────────────────────────────────────────
const DIETS = ['Omnivore', 'Vegetarian', 'Vegan', 'Keto', 'Gluten-free', 'No restrictions'];

function Step2({ data, onChange }) {
  const toggle = (d) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const current = data.diets || [];
    onChange({ diets: current.includes(d) ? current.filter(x => x !== d) : [...current, d] });
  };
  return (
    <View style={styles.stepContent}>
      <Text style={styles.stepTitle}>What best describes your diet?</Text>
      <Text style={styles.stepSubtitle}>Select all that apply</Text>
      <View style={styles.pillGrid}>
        {DIETS.map((d) => {
          const selected = (data.diets || []).includes(d);
          return (
            <PressableScale key={d} onPress={() => toggle(d)} style={[styles.pill, selected && styles.pillSelected]}>
              <Text style={[styles.pillText, selected && styles.pillTextSelected]}>{d}</Text>
            </PressableScale>
          );
        })}
      </View>
    </View>
  );
}

// ─── STEP 3: Meal Patterns ────────────────────────────────────────────────────
function NumberCardRow({ label, options, value, onChange }) {
  return (
    <View style={styles.section}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.numberCardRow}>
        {options.map((n) => (
          <PressableScale
            key={n}
            onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); onChange(n); }}
            style={[styles.numberCard, value === n && styles.numberCardSelected]}
          >
            <Text style={[styles.numberCardText, value === n && styles.numberCardTextSelected]}>{n}</Text>
          </PressableScale>
        ))}
      </View>
    </View>
  );
}

function Step3({ data, onChange }) {
  return (
    <View style={styles.stepContent}>
      <Text style={styles.stepTitle}>How often do you typically eat?</Text>
      <Text style={styles.stepSubtitle}>On an average day</Text>
      <NumberCardRow
        label="Meals per day"
        options={['0', '1', '2', '3', '4+']}
        value={data.mealsPerDay}
        onChange={(v) => onChange({ mealsPerDay: v })}
      />
      <NumberCardRow
        label="Snacks per day"
        options={['0', '1', '2', '3', '4+']}
        value={data.snacksPerDay}
        onChange={(v) => onChange({ snacksPerDay: v })}
      />
    </View>
  );
}

// ─── STEP 4: Snacking Triggers ────────────────────────────────────────────────
const TRIGGERS = [
  { id: 'stressed', emoji: '😰', label: 'When stressed' },
  { id: 'tired', emoji: '😴', label: 'When tired' },
  { id: 'bored', emoji: '😒', label: 'When bored' },
  { id: 'social', emoji: '🎉', label: 'When socializing' },
  { id: 'tv', emoji: '📺', label: 'While watching TV' },
  { id: 'latenight', emoji: '🌙', label: 'Late at night' },
];

function Step4({ data, onChange }) {
  const toggle = (id) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const cur = data.triggers || [];
    onChange({ triggers: cur.includes(id) ? cur.filter(x => x !== id) : [...cur, id] });
  };
  return (
    <View style={styles.stepContent}>
      <Text style={styles.stepTitle}>When do you tend to snack?</Text>
      <Text style={styles.stepSubtitle}>Select all that apply</Text>
      <View style={styles.triggerGrid}>
        {TRIGGERS.map((t) => {
          const selected = (data.triggers || []).includes(t.id);
          return (
            <PressableScale
              key={t.id}
              onPress={() => toggle(t.id)}
              style={[styles.triggerCard, selected && styles.triggerCardSelected]}
            >
              <Text style={styles.triggerEmoji}>{t.emoji}</Text>
              <Text style={[styles.triggerLabel, selected && styles.triggerLabelSelected]}>{t.label}</Text>
            </PressableScale>
          );
        })}
      </View>
    </View>
  );
}

// ─── STEP 0: Consent ─────────────────────────────────────────────────────────
function Step0({ data, onChange }) {
  const [agreed, setAgreed] = React.useState(data.consentGiven || false);
  const toggle = () => {
    const next = !agreed;
    setAgreed(next);
    onChange({ consentGiven: next });
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };
  return (
    <View style={[styles.scroll, styles.stepContent]}>
      <Text style={styles.stepTitle}>Research consent</Text>
      <Text style={styles.stepSubtitle}>Please read before continuing.</Text>

      <ScrollView style={styles.consentBox}>
        <Text style={styles.consentText}>
          <Text style={styles.consentBold}>Study </Text>{'\n'}
          By using this app, you consent to your anonymized data being collected and used in a research study aimed at
          understanding how mood, hunger, and environmental factors influence eating patterns, particularly snacking.{'\n\n'}
          <Text style={styles.consentBold}>Your rights </Text>{'\n'}
          All data is self-reported, confidential, and can be deleted at any time within the app.{'\n\n'}
          <Text style={styles.consentBold}>What we collect </Text>{'\n'}
          • Demographic data: age, gender, employment status, dietary restrictions{'\n'}
          • Snacking information: meal times, meal contents, calorie estimates{'\n'}
          • Behavioral factors: hunger levels, mood, cravings, sleep time, activity/location tags{'\n\n'}
          <Text style={styles.consentBold}>How it's used </Text>{'\n'}
          Data is stored in a secure, anonymized cloud database for research analysis. Your data is never sold or shared with third parties.{'\n'}
        </Text>
      </ScrollView>

      <PressableScale onPress={toggle} style={styles.consentCheck}>
        <View style={[styles.checkbox, agreed && styles.checkboxChecked]}>
          {agreed && <Text style={styles.checkmark}>✓</Text>}
        </View>
        <Text style={styles.consentCheckText}>
          I agree to the terms and wish to participate in this study.
        </Text>
      </PressableScale>
    </View>
  );
}

// ─── STEP 5: All Set! ─────────────────────────────────────────────────────────
function Step5() {
  const scale = useSharedValue(0);
  React.useEffect(() => {
    scale.value = withSpring(1, { damping: 12, stiffness: 120 });
  }, []);
  const checkStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));
  return (
    <View style={[styles.stepContent, styles.centerContent]}>
      <Animated.View style={[styles.checkCircle, checkStyle]}>
        <Text style={styles.checkEmoji}>✓</Text>
      </Animated.View>
      <Text style={[styles.stepTitle, { textAlign: 'center' }]}>You're all set!</Text>
      <Text style={[styles.stepSubtitle, { textAlign: 'center' }]}>
        Your profile is ready. Let's start understanding your eating habits together.
      </Text>
    </View>
  );
}

// ─── CONTAINER ────────────────────────────────────────────────────────────────
const TOTAL_STEPS = 6;
const STEP_DEFAULTS = {
  consentGiven: false,
  age: 25,
  gender: '',
  occupation: '',
  diets: [],
  mealsPerDay: '3',
  snacksPerDay: '1',
  triggers: [],
};

export default function OnboardingContainer({ navigation }) {
  const [step, setStep] = useState(0);
  const [data, setData] = useState(STEP_DEFAULTS);
  const insets = useSafeAreaInsets();

  const update = (patch) => setData((d) => ({ ...d, ...patch }));

  const canAdvance = () => {
    if (step === 0) return data.consentGiven === true;
    if (step === 1) {
      return data.gender !== '' && data.occupation !== '';
    }
    if (step === 2) return (data.diets || []).length > 0;
    if (step === 3) return data.mealsPerDay && data.snacksPerDay;
    return true;
  };

  const advance = async () => {
    if (step < TOTAL_STEPS - 1) {
      setStep((s) => s + 1);
      return;
    }
    try {
      await saveProfile(data);
      const pushToken = await getPushToken();
      await saveProfile({
        ...data,
        nickname: (data.nickname || '').trim(),
        pushToken: pushToken,
      });
      await setOnboardingDone();
    } catch (e) {
      console.warn('[Snackster] Onboarding save failed:', e?.message);
      // Retry once before giving up
      try {
        await saveProfile(data);
        const pushToken = await getPushToken();
        await saveProfile({ ...data, nickname: (data.nickname || '').trim(), pushToken: pushToken });
        await setOnboardingDone();
      } catch (e2) {
        console.warn('[Snackster] Onboarding save retry failed:', e2?.message);
        return; // don't advance — user can retry
      }
    }
    try {
      await requestNotificationPermission();
    } catch {}
    navigation.replace('Main');
  };

  const goBack = () => {
    if (step > 0) setStep((s) => s - 1);
    else navigation.goBack();
  };

  const steps = [
    <Step0 data={data} onChange={update} />,
    <Step1 data={data} onChange={update} />,
    <Step2 data={data} onChange={update} />,
    <Step3 data={data} onChange={update} />,
    <Step4 data={data} onChange={update} />,
    <Step5 />,
  ];

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <LinearGradient colors={['#F0F7F4', '#FAFAF8']} style={[styles.header, {paddingTop: insets.top}]}>
        <StepIndicator current={step} total={TOTAL_STEPS} onBack={goBack} />
      </LinearGradient>

      {step ? (
        <KeyboardAvoidingView
            style={{ flex: 1 }}
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <ScrollView
              contentContainerStyle={styles.scroll}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
          >
            <Animated.View key={step} entering={SlideInRight.duration(280)} exiting={SlideOutLeft.duration(280)}>
              {steps[step]}
            </Animated.View>
          </ScrollView>
        </KeyboardAvoidingView>
      ) : steps[0]}

      <View style={styles.footer}>
        <Button
          title={step === TOTAL_STEPS - 1 ? "Let's start tracking" : 'Continue'}
          onPress={advance}
          disabled={!canAdvance()}
          style={styles.footerBtn}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  header: { paddingTop: 4 },
  scroll: { padding: Spacing.xl, paddingBottom: 40 },
  stepContent: { gap: 24, flex: 1 },
  centerContent: { alignItems: 'center', paddingTop: 40 },
  footer: { padding: Spacing.xl, paddingBottom: Spacing.xxl, paddingTop: 0 },
  footerBtn: { width: '100%' },

  stepTitle: {
    fontFamily: 'DMSerifDisplay_400Regular',
    fontSize: 26,
    color: Colors.textPrimary,
    lineHeight: 34,
  },
  stepSubtitle: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 15,
    color: Colors.textSecondary,
    marginTop: -8,
  },

  section: { gap: 10 },
  textInput: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    borderColor: Colors.border,
    paddingHorizontal: Spacing.lg,
    paddingVertical: 14,
    fontFamily: 'DMSans_400Regular',
    fontSize: 16,
    color: Colors.textPrimary,
    minHeight: 52,
  },
  label: {
    fontFamily: 'DMSans_600SemiBold',
    fontSize: 14,
    color: Colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },

  // Stepper
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: Radius.xl,
    ...Shadow.soft,
    alignSelf: 'flex-start',
    overflow: 'hidden',
  },
  stepperBtn: {
    width: 52,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surfaceAlt,
  },
  stepperBtnText: {
    fontSize: 24,
    color: Colors.primary,
    fontFamily: 'DMSans_400Regular',
  },
  stepperValue: {
    width: 64,
    textAlign: 'center',
    fontFamily: 'DMSerifDisplay_400Regular',
    fontSize: 28,
    color: Colors.textPrimary,
  },

  // Chips
  chipRow: {
    gap: 8,
    paddingVertical: 4,
    display: "flex",
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "flex-start",
    width: "100%",
  },
  chip: {
    alignSelf: "flex-start",
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: Radius.full,
    backgroundColor: Colors.surface,
    borderWidth: 1.5,
    borderColor: Colors.border,
  },
  chipSelected: {
    backgroundColor: Colors.primaryPale,
    borderColor: Colors.primary,
  },
  chipText: {
    fontFamily: 'DMSans_500Medium',
    fontSize: 14,
    color: Colors.textSecondary,
  },
  chipTextSelected: { color: Colors.primary },

  // Pills (multi-select grid)
  pillGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  pill: {
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: Radius.full,
    backgroundColor: Colors.surface,
    borderWidth: 1.5,
    borderColor: Colors.border,
    ...Shadow.soft,
  },
  pillSelected: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  pillText: {
    fontFamily: 'DMSans_500Medium',
    fontSize: 14,
    color: Colors.textSecondary,
  },
  pillTextSelected: { color: Colors.white },

  // Number cards
  numberCardRow: { flexDirection: 'row', gap: 10 },
  numberCard: {
    flex: 1,
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    borderColor: Colors.border,
    ...Shadow.soft,
    maxHeight: 64,
  },
  numberCardSelected: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  numberCardText: {
    fontFamily: 'DMSans_700Bold',
    fontSize: 17,
    color: Colors.textSecondary,
  },
  numberCardTextSelected: { color: Colors.white },

  // Trigger cards
  triggerGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  triggerCard: {
    width: '46%',
    flexGrow: 1,
    backgroundColor: Colors.surface,
    borderRadius: Radius.xl,
    borderWidth: 1.5,
    borderColor: Colors.border,
    padding: Spacing.lg,
    alignItems: 'center',
    gap: 8,
    ...Shadow.soft,
  },
  triggerCardSelected: {
    backgroundColor: Colors.primaryPale,
    borderColor: Colors.primary,
  },
  triggerEmoji: { fontSize: 28 },
  triggerLabel: {
    fontFamily: 'DMSans_500Medium',
    fontSize: 13,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  triggerLabelSelected: { color: Colors.primary },

  // Step 5 checkmark
  checkCircle: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: Colors.primaryPale,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  checkEmoji: {
    fontSize: 40,
    color: Colors.primary,
    fontFamily: 'DMSans_700Bold',
  },

  // Consent screen
  consentBox: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.xl,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    flex: 1
  },
  consentText: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 13,
    color: Colors.textSecondary,
    lineHeight: 20,
  },
  consentBold: {
    fontFamily: 'DMSans_700Bold',
    color: Colors.textPrimary,
    textDecorationLine: "underline"
  },
  consentCheck: {
    flexDirection: 'row',
    gap: 14,
    backgroundColor: Colors.surface,
    borderRadius: Radius.xl,
    padding: Spacing.lg,
    borderWidth: 1.5,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadow.soft,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: Colors.border,
    marginTop: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  checkmark: {
    color: Colors.white,
    fontSize: 14,
    fontFamily: 'DMSans_700Bold',
  },
  consentCheckText: {
    flex: 1,
    fontFamily: 'DMSans_500Medium',
    fontSize: 14,
    color: Colors.textPrimary,
    lineHeight: 20,
  },

  // Gender grid
  genderGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  genderCard: {
    width: '46%',
    flexGrow: 1,
    alignItems: 'center',
    paddingVertical: 14,
    borderRadius: Radius.xl,
    backgroundColor: Colors.surface,
    borderWidth: 1.5,
    borderColor: Colors.border,
    gap: 6,
    ...Shadow.soft,
  },
  genderCardSelected: {
    backgroundColor: Colors.primaryPale,
    borderColor: Colors.primary,
  },
  genderEmoji: { fontSize: 24 },
  genderLabel: {
    fontFamily: 'DMSans_500Medium',
    fontSize: 13,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  genderLabelSelected: { color: Colors.primary },
});
