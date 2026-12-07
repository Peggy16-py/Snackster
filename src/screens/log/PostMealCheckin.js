import { useState, useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TextInput, KeyboardAvoidingView, Platform,
} from 'react-native';
import Animated, {
  useSharedValue, useAnimatedStyle, withSpring, FadeInDown,
} from 'react-native-reanimated';
import Slider from '@react-native-community/slider';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import PressableScale from '../../components/PressableScale';
import Button from '../../components/Button';
import Card from '../../components/Card';
import { Colors, Spacing, Radius, Shadow } from '../../theme';
import { updateEvent, saveEMA } from '../../storage/storage';
import AsyncStorage from '@react-native-async-storage/async-storage';
import TimeInput from "../../components/TimeInput";

const SLEEP_ASKED_KEY = 'snackster_sleep_asked';

const SATISFACTION = [
  { id: 'very_satisfied', emoji: '😋', label: 'Very satisfied' },
  { id: 'satisfied', emoji: '😊', label: 'Satisfied' },
  { id: 'neutral', emoji: '😐', label: 'Neutral' },
  { id: 'unsatisfied', emoji: '😕', label: 'Unsatisfied' },
  { id: 'overate', emoji: '😵', label: 'Overate' },
];

export default function PostMealCheckin({ route, navigation }) {
  const { eventId } = route?.params ?? {};

  const [hungerAfter, setHungerAfter] = useState(route?.params?.hunger || 3);
  const [satisfaction, setSatisfaction] = useState(route?.params?.satisfaction || null);
  const [notes, setNotes] = useState(route?.params?.notes || '');
  const [askSleep, setAskSleep] = useState(false);
  const [saved, setSaved] = useState(false);
  const navTimerRef = useRef(null);
  const [bedTime, setBedTime] = useState(route?.params?.sleepTimes?.[0] || '');
  const [wakeTime, setWakeTime] = useState(route?.params?.sleepTimes?.[1] || '');

  useEffect(() => {
    return () => clearTimeout(navTimerRef.current);
  }, []);

  useEffect(() => {
    AsyncStorage.getItem(SLEEP_ASKED_KEY).then((lastAskedDate) => {
      const today = new Date().toDateString();
      if (lastAskedDate !== today) setAskSleep(true);
    });
  }, []);

  const [saving, setSaving] = useState(false);
  const [attemptedSave, setAttemptedSave] = useState(false);

  const persistCheckin = async () => {
    if (eventId) {
      try {
        await updateEvent(eventId, {
          hunger_after: hungerAfter,
          satisfaction,
          post_meal_notes: notes,
          sleep: [bedTime, wakeTime]
        });
      } catch (e) { console.warn('[Snackster] updateEvent failed:', e?.message); }
    }

    try {
      await saveEMA({
        id: Date.now().toString(36) + Math.random().toString(36).slice(2, 8),
        timestamp: new Date().toISOString(),
        event_id: eventId,
        type: 'post_meal',
        hunger_after: hungerAfter,
        satisfaction,
        notes,
        sleep: [bedTime, wakeTime]
      });
    } catch (e) { console.warn('[Snackster] saveEMA failed:', e?.message); }

    try {
      if (askSleep) {
        await AsyncStorage.setItem(SLEEP_ASKED_KEY, new Date().toDateString());
      }
    } catch (e) { console.warn('[Snackster] sleep persist failed:', e?.message); }
  };

  const handleSave = async () => {
    if (saving) return;
    const sleepFilled = bedTime?.trim() && wakeTime?.trim();
    if (!satisfaction || (askSleep && !sleepFilled)) {
      setAttemptedSave(true);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }
    setSaving(true);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    await persistCheckin();
    setSaved(true);
    navTimerRef.current = setTimeout(() => navigation.goBack(), 1400);
  };

  const handleSkip = () => {
    if (saving) return;
    setSaving(true);
    // Save partial data in the background — don't block navigation
    if (satisfaction || notes || bedTime || wakeTime || hungerAfter !== 3) {
      persistCheckin().catch(() => {});
    }
    navigation.goBack();
  };

  const scale = useSharedValue(saved ? 0 : 1);
  useEffect(() => {
    if (saved) scale.value = withSpring(1.1, { damping: 8 });
  }, [saved]);
  const savedStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  if (saved) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.savedState}>
          <Animated.View style={[styles.savedCircle, savedStyle]}>
            <Ionicons name="checkmark" size={44} color={Colors.primary} />
          </Animated.View>
          <Text style={styles.savedTitle}>Check-in saved!</Text>
          <Text style={styles.savedSubtitle}>Thanks for the follow-up 🙌</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <LinearGradient colors={['#E8F5EF', '#FAFAF8']} style={styles.headerGrad}>
        <View style={styles.header}>
          <View style={styles.headerTop}>
            <View style={styles.headerBadge}>
              <Ionicons name="time-outline" size={16} color={Colors.primary} />
              <Text style={styles.headerBadgeText}>20-min follow-up</Text>
            </View>
            <PressableScale onPress={handleSkip} style={styles.closeBtn}>
              <Ionicons name="close" size={20} color={Colors.textSecondary} />
            </PressableScale>
          </View>
          <Text style={styles.headerTitle}>How did that go?</Text>
        </View>
      </LinearGradient>

      <KeyboardAvoidingView
          style={{ flex: 1}}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          keyboardVerticalOffset={ 70 }
      >
          <ScrollView
              contentContainerStyle={styles.scroll}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
          >

            {/* Hunger after */}
            <Animated.View entering={FadeInDown.delay(80).duration(350)}>
              <Card style={styles.section}>
                <Text style={styles.sectionLabel}>Hunger after eating</Text>
                <View style={styles.sliderCenter}>
                  <Text style={styles.sliderValue}>{hungerAfter}</Text>
                  <Text style={styles.sliderUnit}>/ 10</Text>
                </View>
                <Slider
                  style={styles.slider}
                  minimumValue={0}
                  maximumValue={10}
                  step={1}
                  value={hungerAfter}
                  onValueChange={(v) => { setHungerAfter(v); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}
                  minimumTrackTintColor={Colors.primary}
                  maximumTrackTintColor={Colors.border}
                  thumbTintColor={Colors.primary}
                />
                <View style={styles.sliderLabels}>
                  <Text style={styles.sliderLabel}>Stuffed</Text>
                  <Text style={styles.sliderLabel}>Still hungry</Text>
                </View>
              </Card>
            </Animated.View>

            {/* Satisfaction */}
            <Animated.View entering={FadeInDown.delay(160).duration(350)}>
              <Card style={[styles.section, attemptedSave && !satisfaction && styles.sectionError]}>
                <View style={styles.sectionLabelRow}>
                  <Text style={styles.sectionLabel}>How satisfied were you?</Text>
                  {attemptedSave && !satisfaction && (
                    <Text style={styles.sectionRequired}>Required</Text>
                  )}
                </View>
                <View style={styles.satisfactionRow}>
                  {SATISFACTION.map((s) => (
                    <PressableScale
                      key={s.id}
                      onPress={() => { setSatisfaction(s.id); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}
                      style={[styles.satItem, satisfaction === s.id && styles.satItemSelected]}
                    >
                      <Text style={styles.satEmoji}>{s.emoji}</Text>
                      <Text style={[styles.satLabel, satisfaction === s.id && styles.satLabelSelected]}>
                        {s.label}
                      </Text>
                    </PressableScale>
                  ))}
                </View>
              </Card>
            </Animated.View>

            {/* Sleep hours — asked once per day */}
            {(askSleep || bedTime || wakeTime) && (
              <Animated.View entering={FadeInDown.delay(240).duration(350)}>
                <Card style={[styles.section, attemptedSave && askSleep && !(bedTime?.trim() && wakeTime?.trim()) && styles.sectionError]}>
                  <View style={styles.sleepHeader}>
                    <Ionicons name="moon-outline" size={20} color={Colors.primary} />
                    <View style={styles.sectionLabelRow}>
                      <Text style={styles.sectionLabel}>When did you sleep last night?</Text>
                      {attemptedSave && askSleep && !(bedTime?.trim() && wakeTime?.trim()) && (
                        <Text style={styles.sectionRequired}>Required</Text>
                      )}
                    </View>
                  </View>
                  <Text style={styles.sleepNote}>
                    We ask this once daily to help understand how sleep affects eating patterns.
                  </Text>

                  {/* Bedtime row */}
                  <Text style={styles.sleepTimeLabel}>Went to bed at</Text>
                  <TimeInput initialTime={bedTime} setTime={setBedTime} error={attemptedSave && !bedTime?.trim()} label="Select bed time" defaultTime="11:00 PM" />

                  {/* Wake time row */}
                  <Text style={styles.sleepTimeLabel}>Woke up at</Text>
                  <TimeInput initialTime={wakeTime} setTime={setWakeTime} error={attemptedSave && !wakeTime?.trim()} label="Select wake time" defaultTime="08:00 AM" />
                </Card>
              </Animated.View>
            )}

            {/* Notes */}
            <Animated.View entering={FadeInDown.delay(320).duration(350)}>
              <Card style={styles.section}>
                <Text style={styles.sectionLabel}>Any notes? (optional)</Text>
                <TextInput
                  style={styles.notesInput}
                  placeholder="Anything you want to add"
                  placeholderTextColor={Colors.textTertiary}
                  value={notes}
                  onChangeText={setNotes}
                />
              </Card>
            </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
      <Button
        title="Save check-in"
        onPress={handleSave}
        style={styles.saveBtn}
      />
      <PressableScale onPress={handleSkip} style={styles.skipBtn}>
        <Text style={styles.skipText}>Skip for now</Text>
      </PressableScale>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  headerGrad: { paddingBottom: 16 },
  header: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.xl,
    gap: 8,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    backgroundColor: Colors.primaryPale,
    borderRadius: Radius.full,
    paddingVertical: 5,
    paddingHorizontal: 12,
  },
  headerBadgeText: {
    fontFamily: 'DMSans_600SemiBold',
    fontSize: 12,
    color: Colors.primary,
  },
  headerTitle: {
    fontFamily: 'DMSerifDisplay_400Regular',
    fontSize: 26,
    color: Colors.textPrimary,
  },

  scroll: { padding: Spacing.xl, gap: 14, paddingBottom: 40, flexGrow: 1 },
  section: { gap: 12 },
  sectionLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionLabel: {
    fontFamily: 'DMSans_600SemiBold',
    fontSize: 15,
    color: Colors.textPrimary,
  },
  sectionRequired: {
    fontFamily: 'DMSans_500Medium',
    fontSize: 12,
    color: Colors.accent,
    backgroundColor: '#FFF1EE',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
    overflow: 'hidden',
  },
  sectionError: {
    borderWidth: 1.5,
    borderColor: Colors.accent,
  },

  sliderCenter: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'center', gap: 4 },
  sliderValue: {
    fontFamily: 'DMSerifDisplay_400Regular',
    fontSize: 40,
    color: Colors.primary,
  },
  sliderUnit: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 14,
    color: Colors.textTertiary,
  },
  slider: { width: '100%', height: 44 },
  sliderLabels: { flexDirection: 'row', justifyContent: 'space-between' },
  sliderLabel: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 12,
    color: Colors.textTertiary,
  },

  satisfactionRow: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  satItem: {
    flex: 1,
    minWidth: 56,
    alignItems: 'center',
    paddingVertical: 10,
    borderRadius: Radius.lg,
    backgroundColor: Colors.surfaceAlt,
    gap: 4,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  satItemSelected: {
    backgroundColor: Colors.primaryPale,
    borderColor: Colors.primary,
  },
  satEmoji: { fontSize: 22 },
  satLabel: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 10,
    color: Colors.textTertiary,
    textAlign: 'center',
  },
  satLabelSelected: { color: Colors.primary },

  sleepHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  sleepNote: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 12,
    color: Colors.textTertiary,
    lineHeight: 18,
  },
  sleepInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  sleepInput: {
    flex: 1,
    backgroundColor: Colors.surfaceAlt,
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    borderColor: Colors.border,
    paddingHorizontal: Spacing.lg,
    paddingVertical: 12,
    fontFamily: 'DMSans_400Regular',
    fontSize: 18,
    color: Colors.textPrimary,
    position: "relative"
  },
  sleepUnit: {
    fontFamily: 'DMSans_500Medium',
    fontSize: 14,
    color: Colors.textSecondary,
  },

  notesInput: {
    backgroundColor: Colors.surfaceAlt,
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    borderColor: Colors.border,
    padding: Spacing.lg,
    fontFamily: 'DMSans_400Regular',
    fontSize: 14,
    color: Colors.textPrimary,
    textAlignVertical: 'top',
  },

  saveBtn: { marginHorizontal: Spacing.xl, marginTop: Spacing.sm },
  skipBtn: { alignSelf: 'center', paddingVertical: Spacing.sm },
  skipText: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 13,
    color: Colors.textTertiary,
  },

  // Saved state
  savedState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  savedCircle: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: Colors.primaryPale,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadow.medium,
    shadowColor: Colors.primary,
  },
  savedTitle: {
    fontFamily: 'DMSerifDisplay_400Regular',
    fontSize: 24,
    color: Colors.textPrimary,
  },
  savedSubtitle: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 15,
    color: Colors.textSecondary,
  },
  sleepTimeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sleepTimeLabel: {
    fontFamily: 'DMSans_600SemiBold',
    fontSize: 13,
    color: Colors.textSecondary,
    textTransform: 'uppercase',
    marginTop: 12,
    letterSpacing: 0.8,
  },
  timeInputGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  periodToggle: {
    backgroundColor: Colors.primaryPale,
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    alignSelf: "stretch",
    alignItems: "center",
    justifyContent: "center",
    position: "absolute",
    right: Spacing.sm,
    top: Spacing.sm,
    bottom: Spacing.sm,
  },
  periodText: {
    color: Colors.primary,
    fontWeight: '600',
    fontSize: 14,
  },
});
