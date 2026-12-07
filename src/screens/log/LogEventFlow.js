import React, {useState, useEffect, useRef} from 'react';
import {
  View, Text, StyleSheet, ScrollView, TextInput,
  KeyboardAvoidingView, Platform, ActivityIndicator, Keyboard,
} from 'react-native';
import { Picker } from '@react-native-picker/picker';
import Animated, {
  useSharedValue, useAnimatedStyle, withSpring,
  SlideInRight, SlideOutLeft, FadeIn,
} from 'react-native-reanimated';
import Slider from '@react-native-community/slider';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import StepIndicator from '../../components/StepIndicator';
import PressableScale from '../../components/PressableScale';
import Button from '../../components/Button';
import Card from '../../components/Card';
import { Colors, Spacing, Radius, Shadow } from '../../theme';
import { saveEvent } from '../../storage/storage';
import { scheduleFollowUpNotification, cancelNotification } from '../../services/notificationService';
import {
  HEALTHKIT_AVAILABLE,
  getHealthPermissionStatus,
  fetchHealthSnapshot,
  getManualHealthData,
  saveManualHealthData,
} from '../../services/healthService';

function generateId() {
  const rand = Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 10);
  return Date.now().toString(36) + '-' + rand;
}

const EVENT_TYPES = [
  { id: 'meal', emoji: '🍽', label: 'Main Meal' },
  { id: 'snack', emoji: '🍎', label: 'Snack' },
  { id: 'drink', emoji: '☕', label: 'Drink' },
  { id: 'nothing', emoji: '✨', label: 'Nothing' },
];

function Step1({ data, onChange, onAutoAdvance }) {
  const timerRef = React.useRef(null);
  React.useEffect(() => () => clearTimeout(timerRef.current), []);

  const select = (id) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onChange({ event_type: id });
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => onAutoAdvance(id), 300);
  };
  return (
    <View style={styles.stepContent}>
      <Text style={styles.stepTitle}>What are you having?</Text>
      <View style={styles.typeGrid}>
        {EVENT_TYPES.map((t) => (
          <PressableScale
            key={t.id}
            onPress={() => select(t.id)}
            style={[styles.typeCard, data.event_type === t.id && styles.typeCardSelected]}
          >
            <Text style={styles.typeEmoji}>{t.emoji}</Text>
            <Text style={[styles.typeLabel, data.event_type === t.id && styles.typeLabelSelected]}>
              {t.label}
            </Text>
          </PressableScale>
        ))}
      </View>
    </View>
  );
}

const HUNGER_EMOJIS = ['😌', '🙂', '😐', '😑', '😶', '🤔', '😟', '😣', '😩', '🤤'];

function Step3({ data, onChange, title, subtitle }) {
  const [val, setVal] = useState(data.hunger_before ?? 5);

  const update = (v) => {
    const rounded = Math.round(v);
    setVal(rounded);
    onChange({ hunger_before: rounded });
  };

  return (
    <View style={styles.stepContent}>
      <Text style={styles.stepTitle}>{title}</Text>
      <Text style={styles.stepSubtitle}>{subtitle}</Text>

      <View style={styles.hungerCenter}>
        <Text style={styles.hungerEmoji}>{HUNGER_EMOJIS[val - 1] ?? '😐'}</Text>
        <Text style={styles.hungerValue}>{val}</Text>
        <Text style={styles.hungerLabel}>out of 10</Text>
      </View>

      <View style={styles.sliderWrap}>
        <Slider
          style={styles.slider}
          minimumValue={1}
          maximumValue={10}
          step={1}
          value={val}
          onValueChange={update}
          onSlidingComplete={() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)}
          minimumTrackTintColor={Colors.primary}
          maximumTrackTintColor={Colors.border}
          thumbTintColor={Colors.primary}
        />
        <View style={styles.sliderLabels}>
          <Text style={styles.sliderLabel}>Not at all</Text>
          <Text style={styles.sliderLabel}>Starving</Text>
        </View>
      </View>
    </View>
  );
}

function TogglePill({ label, value, onChange }) {
  return (
    <PressableScale
      onPress={() => onChange(!value)}
      style={[styles.togglePill, value && styles.togglePillOn]}
    >
      <Text style={[styles.togglePillText, value && styles.togglePillTextOn]}>{label}</Text>
      <View style={[styles.toggleDot, value && styles.toggleDotOn]} />
    </PressableScale>
  );
}

function Step2({ data, onChange }) {
  const [showCraving, setShowCraving] = useState(data.craving === true);

  const handleCravingToggle = (v) => {
    onChange({ craving: v });
    setShowCraving(v);
  };

  const isEmpty = !data.food_description?.trim();

  return (
    <View style={styles.stepContent}>
      <View style={styles.stepTitleRow}>
        <Text style={styles.stepTitle}>What did you eat?</Text>
        <Text style={styles.requiredBadge}>Required</Text>
      </View>

      <TextInput
        style={[styles.bigInput, isEmpty && styles.bigInputRequired]}
        placeholder="Describe what you ate…"
        placeholderTextColor={Colors.textTertiary}
        multiline
        numberOfLines={3}
        value={data.food_description}
        onChangeText={(t) => onChange({ food_description: t })}
        autoFocus
      />

      <Text style={styles.label}>Estimated Calories</Text>
      <Text style={styles.inputHelper}>Just a rough guess is fine!</Text>
      <TextInput
        style={[styles.input, data.calories_estimated !== null && data.calories_estimated < 1 && styles.inputError]}
        placeholder="The average meal is around 600 calories"
        placeholderTextColor={Colors.textTertiary}
        keyboardType="numeric"
        value={data.calories_estimated_raw ?? data.calories_estimated?.toString() ?? ''}
        onChangeText={(t) => {
          const n = parseFloat(t);
          onChange({
            calories_estimated_raw: t,
            calories_estimated: t === '' ? null : isNaN(n) ? null : n,
          });
        }}
      />
      {data.calories_estimated !== null && data.calories_estimated < 1 && (
        <Text style={styles.inputErrorText}>Calories must be greater than 1</Text>
      )}

      <View style={styles.toggleRow}>
        <TogglePill
          label="📋 Planned meal?"
          value={data.was_planned}
          onChange={(v) => onChange({ was_planned: v })}
        />
        <TogglePill
          label="✨ Had a craving?"
          value={data.craving}
          onChange={handleCravingToggle}
        />
      </View>

      {showCraving && (
        <Animated.View entering={FadeIn.duration(250)}>
          <TextInput
            style={styles.input}
            placeholder="What were you craving?"
            placeholderTextColor={Colors.textTertiary}
            value={data.craving_text}
            onChangeText={(t) => onChange({ craving_text: t })}
          />
        </Animated.View>
      )}
    </View>
  );
}

const MOODS = [
  { id: 'happy', emoji: '😊', label: 'Happy' },
  { id: 'relaxed', emoji: '😌', label: 'Relaxed' },
  { id: 'hungry', emoji: '😋', label: 'Just Hungry' },
  { id: 'sad', emoji: '😔', label: 'Sad' },
  { id: 'bored', emoji: '😒', label: 'Bored' },
  { id: 'stressed', emoji: '😫', label: 'Stressed' },
  { id: 'tired', emoji: '🥱', label: 'Tired' },
  { id: 'irritated', emoji: '😤', label: 'Irritated' },
  { id: 'afraid', emoji: '😰', label: 'Afraid' },
  { id: 'guilty', emoji: '🫣', label: 'Guilty' },
  { id: 'lonely', emoji: '🥺', label: 'Lonely' },
  { id: 'other', emoji: '😵‍💫', label: 'Other' },
];

const ACTIVITIES = [
  'Nothing',
  'Resting',
  'Working',
  'Socializing',
  'Exercising',
  'Traveling',
  'Chores/Errands',
  'TV',
  'Social media',
  'Reading',
  'Gaming',
];

const LOCATIONS = ['Home', 'Work / school', 'Restaurant / café', 'Friend\'s place', 'Gym', 'Car / transit', 'Outdoors'];

function ChipRowMulti({ options, selected, onSelect, label, allowOther, otherValue, onOtherChange, required }) {
  const [showOther, setShowOther] = React.useState(!!otherValue);
  return (
    <View style={styles.section}>
      <View style={styles.labelRow}>
        <Text style={styles.label}>{label}</Text>
        {required && !selected && <RequiredBadge />}
      </View>
      <View showsHorizontalScrollIndicator={false} style={styles.chipRow}>
        {options.map((o) => (
              <PressableScale
                key={o}
                onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); onSelect(o); }}
                style={[styles.chip, selected === o && styles.chipSelected]}
              >
                <Text style={[styles.chipText, selected === o && styles.chipTextSelected]}>{o}</Text>
              </PressableScale>
        ))}
        {allowOther && (
          <PressableScale
            onPress={() => { setShowOther(!showOther); onSelect('other'); }}
            style={[styles.chip, showOther && styles.chipSelected]}
          >
            <Text style={[styles.chipText, showOther && styles.chipTextSelected]}>+ Other</Text>
          </PressableScale>
        )}
      </View>
      {allowOther && showOther && (
        <Animated.View entering={FadeIn.duration(200)}>
          <TextInput
            style={styles.input}
            placeholder="Describe the activity…"
            placeholderTextColor={Colors.textTertiary}
            value={otherValue || ''}
            onChangeText={onOtherChange}
          />
        </Animated.View>
      )}
    </View>
  );
}

function RequiredBadge() {
  return <Text style={styles.requiredBadge}>Required</Text>;
}

function Step4({ data, onChange, title }) {
  return (
    <View style={styles.stepContent}>
      <Text style={styles.stepTitle}>{title}</Text>

      <View style={styles.section}>
        <View style={styles.labelRow}>
          <Text style={styles.label}>Mood</Text>
          {!data.mood && <RequiredBadge />}
        </View>
        <View style={styles.moodGrid}>
          {MOODS.map((m) => (
            <PressableScale
              key={m.id}
              onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); onChange({ mood: m.id }); }}
              style={[styles.moodItem, data.mood === m.id && styles.moodItemSelected]}
            >
              <Text style={styles.moodEmoji}>{m.emoji}</Text>
              <Text style={[styles.moodLabel, data.mood === m.id && styles.moodLabelSelected]}>
                {m.label}
              </Text>
            </PressableScale>
          ))}
        </View>
        <TextInput
          style={[styles.input, { marginTop: 6 }]}
          placeholder="Anything else about how you feel? (optional)"
          placeholderTextColor={Colors.textTertiary}
          value={data.mood_notes || ''}
          onChangeText={(t) => onChange({ mood_notes: t })}
        />
      </View>

      <ChipRowMulti
        label="Activity"
        options={ACTIVITIES}
        selected={data.activity}
        onSelect={(v) => onChange({ activity: v, activity_other: v === 'other' ? data.activity_other : undefined })}
        allowOther
        otherValue={data.activity_other}
        onOtherChange={(t) => onChange({ activity_other: t })}
        required
      />
      <ChipRowMulti
        label="Location"
        options={LOCATIONS}
        selected={data.location}
        onSelect={(v) => onChange({ location: v, location_other: v === 'other' ? data.location_other : undefined })}
        allowOther
        otherValue={data.location_other}
        onOtherChange={(t) => onChange({ location_other: t })}
      />
    </View>
  );
}

function HealthRow({ icon, label, value, unit, muted }) {
  return (
    <View style={styles.passiveRow}>
      <Ionicons name={icon} size={20} color={muted ? Colors.textTertiary : Colors.primary} />
      <Text style={styles.passiveLabel}>{label}</Text>
      <Text style={[styles.passiveValue, muted && { color: Colors.textTertiary }]}>
        {value != null ? `${value}${unit ? ' ' + unit : ''}` : '—'}
      </Text>
    </View>
  );
}

const MS_DAY = 24 * 60 * 60 * 1000;

function getEventTimeWindow(anchorMs) {
  const anchor = new Date(anchorMs);
  const y = anchor.getFullYear();
  const mo = anchor.getMonth();
  const da = anchor.getDate();
  const now = new Date();
  const dayStart = new Date(y, mo, da, 0, 0, 0, 0);
  const dayEnd = new Date(y, mo, da, 23, 59, 59, 999);
  const past24 = new Date(now.getTime() - MS_DAY);
  const minT = new Date(Math.max(dayStart.getTime(), past24.getTime()));
  const maxT = new Date(Math.min(now.getTime(), dayEnd.getTime()));
  return { minT, maxT };
}

function clampToEventTimeWindow(d, minT, maxT) {
  if (minT.getTime() > maxT.getTime()) {
    return new Date(maxT);
  }
  return new Date(Math.min(maxT.getTime(), Math.max(minT.getTime(), d.getTime())));
}

const HOUR_PICKER_VALUES = Array.from({ length: 24 }, (_, i) => i);
const MINUTE_PICKER_VALUES = Array.from({ length: 12 }, (_, i) => i * 5);

function NativeTimePicker({ currentTimeMs, minT, maxT, y, mo, da, onCommit }) {
  const atSameDay = (h, m) => new Date(y, mo, da, h, m, 0, 0);

  const cur = clampToEventTimeWindow(new Date(currentTimeMs), minT, maxT);
  const displayHour = cur.getHours();
  const displayMinute = cur.getMinutes();

  const onHourChange = (v) => {
    const h = Number(v);
    const candidate = atSameDay(h, displayMinute);
    const clamped = clampToEventTimeWindow(candidate, minT, maxT);
    onCommit(clamped);
  };

  const onMinuteChange = (v) => {
    const m = Number(v);
    const candidate = atSameDay(displayHour, m);
    const clamped = clampToEventTimeWindow(candidate, minT, maxT);
    onCommit(clamped);
  };

  const pickerItemIOS = Platform.OS === 'ios' ? styles.nativePickerItemIOS : undefined;

  return (
    <View style={styles.nativeTimePickerOuter}>
      <View style={styles.nativePickerColumnHeaders}>
        <Text style={styles.nativePickerColumnHeader}>Hour</Text>
        <View style={styles.nativePickerHeaderGap} />
        <Text style={styles.nativePickerColumnHeader}>Minute</Text>
      </View>
      <View style={styles.nativePickerRow}>
        <View style={styles.nativePickerColumn}>
          <Picker
            selectedValue={displayHour}
            onValueChange={onHourChange}
            style={styles.nativePicker}
            itemStyle={pickerItemIOS}
            {...(Platform.OS === 'android' ? { mode: 'dropdown', dropdownIconColor: Colors.primary } : {})}
          >
            {HOUR_PICKER_VALUES.map((h) => (
              <Picker.Item key={`h-${h}`} label={String(h).padStart(2, '0')} value={h} />
            ))}
          </Picker>
        </View>
        <Text style={styles.nativePickerSep}>:</Text>
        <View style={styles.nativePickerColumn}>
          <Picker
            selectedValue={displayMinute}
            onValueChange={onMinuteChange}
            style={styles.nativePicker}
            itemStyle={pickerItemIOS}
            {...(Platform.OS === 'android' ? { mode: 'dropdown', dropdownIconColor: Colors.primary } : {})}
          >
            {MINUTE_PICKER_VALUES.map((m) => (
              <Picker.Item key={`m-${m}`} label={String(m).padStart(2, '0')} value={m} />
            ))}
          </Picker>
        </View>
      </View>
    </View>
  );
}

function ManualHealthForm({ manual, onChange }) {
  const field = (label, key, placeholder, unit) => (
    <View style={styles.manualField}>
      <Text style={styles.manualLabel}>{label}</Text>
      <View style={styles.manualInputRow}>
        <TextInput
          style={styles.manualInput}
          value={manual[key]?.toString() ?? ''}
          onChangeText={(v) => onChange({ ...manual, [key]: v })}
          placeholder={placeholder}
          placeholderTextColor={Colors.textTertiary}
          keyboardType="numeric"
        />
        {unit ? <Text style={styles.manualUnit}>{unit}</Text> : null}
      </View>
    </View>
  );

  return (
    <Animated.View entering={FadeIn.duration(250)} style={styles.manualForm}>
      <Text style={styles.manualFormTitle}>Optionally enter additional health data</Text>
      <View style={styles.manualGrid}>
        {field('Steps today', 'steps', 'e.g. 4500', 'steps')}
        {field('Heart rate', 'heartRate', 'e.g. 72', 'bpm')}
        {field('Sleep last night', 'sleepHours', 'e.g. 7.5', 'hrs')}
        {field('Active calories', 'activeCalories', 'e.g. 320', 'kcal')}
      </View>
    </Animated.View>
  );
}

function Step5({ data, onChange }) {
  const tsMs = new Date(data.timestamp || Date.now()).getTime();
  const { minT, maxT } = getEventTimeWindow(tsMs);
  const current = clampToEventTimeWindow(new Date(tsMs), minT, maxT);
  const timeStr = current.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const dayStr = current.toLocaleDateString('en-US', { weekday: 'long' });

  const anchor = new Date(tsMs);
  const y = anchor.getFullYear();
  const mo = anchor.getMonth();
  const da = anchor.getDate();

  const currentMs = current.getTime();
  const applyInstant = React.useCallback((next) => {
    const clamped = clampToEventTimeWindow(next, minT, maxT);
    if (clamped.getTime() === currentMs) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onChange({
      timestamp: clamped.toISOString(),
      hour_of_day: clamped.getHours(),
      day_of_week: clamped.getDay(),
    });
  }, [currentMs, minT, maxT, onChange]);

  const [loadingHK, setLoadingHK] = useState(HEALTHKIT_AVAILABLE);
  const [hkGranted, setHkGranted] = useState(false);
  const [hkData, setHkData] = useState(null);
  const [manual, setManual] = useState({ steps: '', heartRate: '', sleepHours: '', activeCalories: '' });

  const handleManualChange = async (updated) => {
    setManual(updated);
    await saveManualHealthData(updated);
    onChange({
      step_count: updated.steps ? parseInt(updated.steps) : 0,
      heart_rate: updated.heartRate ? parseInt(updated.heartRate) : null,
      sleep_hours: updated.sleepHours ? parseFloat(updated.sleepHours) : null,
      active_calories: updated.activeCalories ? parseInt(updated.activeCalories) : null,
      health_source: 'manual',
    });
  };

  return (
    <View style={styles.stepContent}>
      <Text style={styles.stepTitle}>Health context</Text>
      <Text style={styles.stepSubtitle}>Captured at the time of entry</Text>

      <Card style={styles.passiveCard} variant="flat">
        <HealthRow icon="time-outline" label="Time" value={timeStr} />
        <NativeTimePicker
          currentTimeMs={current.getTime()}
          minT={minT}
          maxT={maxT}
          y={y}
          mo={mo}
          da={da}
          onCommit={applyInstant}
        />
        <View style={styles.passiveDivider} />
        <HealthRow icon="calendar-outline" label="Day" value={dayStr} />
      </Card>

      <ManualHealthForm manual={manual} onChange={handleManualChange} />
    </View>
  );
}

function Step6({ data, navigation, followUpNotifId }) {
  const scale = useSharedValue(0);
  React.useEffect(() => {
    scale.value = withSpring(1, { damping: 10, stiffness: 100 });
  }, []);
  const checkStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const EVENT_LABELS = { meal: 'Main Meal', snack: 'Snack', drink: 'Drink', nothing: 'Nothing', other: 'Other' };
  const MOOD_LABELS = {
    happy: '😊 Happy', relaxed: '😌 Relaxed', hungry: '😋 Just Hungry',
    sad: '😔 Sad', bored: '😒 Bored', stressed: '😫 Stressed',
    tired: '🥱 Tired', irritated: '😤 Irritated', afraid: '😰 Afraid',
    guilty: '🫣 Guilty', lonely: '🥺 Lonely', other: '😵‍💫 Other',
  };

  return (
    <View style={[styles.stepContent, styles.centerContent]}>
      <Animated.View style={[styles.successCircle, checkStyle]}>
        <Text style={styles.successCheck}>✓</Text>
      </Animated.View>
      <Text style={[styles.stepTitle, { textAlign: 'center' }]}>Logged!</Text>

      <Card style={styles.summaryCard} variant="flat">
        <View style={styles.summaryRow}>
          <Text style={styles.summaryKey}>Type</Text>
          <Text style={styles.summaryVal}>{EVENT_LABELS[data.event_type] || '—'}</Text>
        </View>
        {data.food_description ? (
          <View style={styles.summaryRow}>
            <Text style={styles.summaryKey}>Food</Text>
            <Text style={styles.summaryVal} numberOfLines={2}>{data.food_description}</Text>
          </View>
        ) : null}
        <View style={styles.summaryRow}>
          <Text style={styles.summaryKey}>Hunger before</Text>
          <Text style={styles.summaryVal}>{data.hunger_before ?? '—'} / 10</Text>
        </View>
        {data.mood ? (
          <View style={styles.summaryRow}>
            <Text style={styles.summaryKey}>Mood</Text>
            <Text style={styles.summaryVal}>{MOOD_LABELS[data.mood] || '—'}</Text>
          </View>
        ) : null}
      </Card>

      {data.health_source && (
        <View style={[styles.summaryRow, { marginTop: 0 }]}>
        </View>
      )}
      {data.step_count > 0 && (
        <Card style={[styles.summaryCard, { marginTop: 0 }]} variant="flat">
          <View style={styles.hkBadge}>
            <Ionicons name="heart-circle" size={14} color={Colors.primary} />
            <Text style={styles.hkBadgeText}>
              Health — {data.health_source === 'healthkit' ? 'Apple Health' : 'Manual'}
            </Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryKey}>Steps</Text>
            <Text style={styles.summaryVal}>{data.step_count?.toLocaleString()}</Text>
          </View>
          {data.heart_rate && (
            <View style={styles.summaryRow}>
              <Text style={styles.summaryKey}>Heart rate</Text>
              <Text style={styles.summaryVal}>{data.heart_rate} bpm</Text>
            </View>
          )}
        </Card>
      )}

        {data.event_type !== "nothing" &&
          <PressableScale
            onPress={() => {
              cancelNotification(followUpNotifId?.current);
              navigation?.navigate('PostMealCheckin', { eventId: data.id, eventType: data.event_type });
            }}
            style={styles.followUp}
          >
            <Ionicons name="notifications-outline" size={16} color={Colors.primary} />
            <Text style={styles.followUpText}>Tap to do your 20-min follow-up check-in now, or come back later.</Text>
            <Ionicons name="chevron-forward" size={14} color={Colors.primary} />
          </PressableScale>
        }
    </View>
  );
}

const TOTAL_STEPS = 6;

export default function LogEventFlow({ navigation }) {
  const [step, setStep] = useState(0);
  const [data, setData] = useState({
    id: generateId(),
    timestamp: new Date().toISOString(),
    event_type: '',
    hunger_before: 5,
    food_description: '',
    calories_estimated: null,
    was_planned: false,
    craving: false,
    craving_text: '',
    mood: '',
    mood_notes: '',
    activity: '',
    activity_other: '',
    location: '',
    location_other: '',
    // Health context — populated in Step 5
    step_count: 0,
    heart_rate: null,
    sleep_hours: null,
    active_calories: null,
    health_source: null, // 'healthkit' | 'manual' | null
    hour_of_day: new Date().getHours(),
    day_of_week: new Date().getDay(),
    hunger_after: null,
    still_hungry: null,
  });
  const [saved, setSaved] = useState(false);
  const followUpNotifId = React.useRef(null);
  const scrollRef = useRef(null);

  const update = (patch) => setData((d) => ({ ...d, ...patch }));

  const canAdvance = () => {
    if (step === 0) return !!data.event_type;
    if (step === 1) {
      const raw = data.calories_estimated_raw ?? '';
      const caloriesOk = raw === '' || (data.calories_estimated !== null && data.calories_estimated >= 1);
      return data.food_description?.trim().length > 0 && caloriesOk;
    }
    if (step === 3) return !!data.mood && !!data.activity;
    return true;
  };

  const advance = async () => {
    if (step < TOTAL_STEPS - 1) {
      setStep((s) => s + 1);
    } else {
      navigation.replace('Main');
    }
  };

  const handleAutoAdvance = (event_type) => {
    if (step !== 0) return;
    if (event_type === 'nothing') {
      // Clear food-specific fields so a "nothing" event never saves stale meal data
      update({ food_description: '', calories_estimated: null, craving: false, craving_text: '' });
      setStep(2);
    } else {
      setStep(1);
    }
  };

  React.useEffect(() => {
    scrollRef.current?.scrollTo({ y: 0, animated: false });
    if (step === TOTAL_STEPS - 1 && !saved) {
      setSaved(true); // set synchronously so re-entry can't double-save
      (async () => {
        try {
          await saveEvent(data);
        } catch (e) {
          console.warn('[Snackster] saveEvent failed:', e?.message);
        }
        if (data.event_type !== 'nothing') {
          try {
            const id = await scheduleFollowUpNotification(data.id, data.event_type);
            followUpNotifId.current = id;
          } catch {}
        }
      })();
    }
  }, [step]);

  const goBack = () => {
    if (data.event_type === "nothing" && step == 2)
      setStep(0)
    else if (step > 0) setStep((s) => s - 1);
    else navigation.goBack();
  };

  const steps = [
    <Step1 data={data} onChange={update} onAutoAdvance={handleAutoAdvance} />,
    <Step2 data={data} onChange={update} />,
    <Step3
        data={data}
        onChange={update}
        title={`How hungry ${data.event_type === "nothing" ? "are" : "were"} you?`}
        subtitle={data.event_type === "nothing" ? "Right now" : "Before eating"}
    />,
    <Step4 data={data} onChange={update} title={data.event_type === "nothing" ? "Right now, you are..." : "Before eating, you were..."} />,
    <Step5 data={data} onChange={update} />,
    <Step6 data={data} navigation={navigation} followUpNotifId={followUpNotifId} />,
  ];

  const isLastStep = step === TOTAL_STEPS - 1;

  return (
    <SafeAreaView style={styles.safe} edges={["bottom"]}>
      <LinearGradient colors={['#E8F5EF', '#FAFAF8']} style={styles.gradHeader}>
        <StepIndicator current={step} total={TOTAL_STEPS} onBack={goBack} />
      </LinearGradient>

      <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior='height'
          keyboardVerticalOffset={ 140 }
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
          nestedScrollEnabled
          ref={scrollRef}
        >
          <Animated.View
              key={step}
              entering={SlideInRight.duration(260)}
              exiting={SlideOutLeft.duration(260)}
              style={{ flex: 1 }}
          >
            {steps[step]}
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>

      {step !== 0 && (
        <View style={styles.footer}>
          <Button
            title={isLastStep ? 'Back to Home' : 'Continue'}
            onPress={advance}
            disabled={!canAdvance()}
            style={styles.footerBtn}
          />
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  gradHeader: { paddingTop: 4 },
  scroll: { padding: Spacing.xl, paddingBottom: 40 },
  stepContent: { gap: 20 },
  centerContent: { alignItems: 'center', paddingTop: 32 },
  footer: { padding: Spacing.xl, paddingVertical: Spacing.sm },
  footerBtn: { width: '100%' },

  stepTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  requiredBadge: {
    fontFamily: 'DMSans_500Medium',
    fontSize: 12,
    color: Colors.accent,
    backgroundColor: '#FFF1EE',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
    overflow: 'hidden',
  },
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
    marginTop: -10,
  },

  // Type grid
  typeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 },
  typeCard: {
    width: '46%',
    flexGrow: 1,
    backgroundColor: Colors.surface,
    borderRadius: Radius.xl,
    borderWidth: 1.5,
    borderColor: Colors.border,
    paddingVertical: 28,
    alignItems: 'center',
    gap: 10,
    ...Shadow.soft,
  },
  typeCardSelected: {
    backgroundColor: Colors.primaryPale,
    borderColor: Colors.primary,
    ...Shadow.medium,
  },
  typeEmoji: { fontSize: 36 },
  typeLabel: {
    fontFamily: 'DMSans_600SemiBold',
    fontSize: 14,
    color: Colors.textSecondary,
  },
  typeLabelSelected: { color: Colors.primary },

  // Hunger slider
  hungerCenter: { alignItems: 'center', gap: 4 },
  hungerEmoji: { fontSize: 64 },
  hungerValue: {
    fontFamily: 'DMSerifDisplay_400Regular',
    fontSize: 52,
    color: Colors.primary,
    lineHeight: 60,
  },
  hungerLabel: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 14,
    color: Colors.textTertiary,
  },
  sliderWrap: { gap: 6 },
  slider: { width: '100%', height: 44 },
  sliderLabels: { flexDirection: 'row', justifyContent: 'space-between' },
  sliderLabel: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 12,
    color: Colors.textTertiary,
  },

  // Food inputs
  bigInputRequired: {
    borderColor: Colors.accent,
    borderWidth: 1.5,
  },
  bigInput: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    borderColor: Colors.border,
    padding: Spacing.lg,
    fontFamily: 'DMSans_400Regular',
    fontSize: 16,
    color: Colors.textPrimary,
    minHeight: 90,
    textAlignVertical: 'top',
  },
  input: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    borderColor: Colors.border,
    padding: Spacing.lg,
    fontFamily: 'DMSans_400Regular',
    fontSize: 15,
    color: Colors.textPrimary,
    height: 52,
  },
  inputError: {
    borderColor: '#E07A5F',
  },
  inputErrorText: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 12,
    color: '#E07A5F',
    marginTop: 4,
  },
  inputHelper: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 12,
    color: Colors.textTertiary,
    marginTop: -12,
  },
  toggleRow: { flexDirection: 'row', gap: 12, flexWrap: 'wrap' },
  togglePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: Radius.full,
    backgroundColor: Colors.surface,
    borderWidth: 1.5,
    borderColor: Colors.border,
    ...Shadow.soft,
  },
  togglePillOn: {
    backgroundColor: Colors.primaryPale,
    borderColor: Colors.primary,
  },
  togglePillText: {
    fontFamily: 'DMSans_500Medium',
    fontSize: 14,
    color: Colors.textSecondary,
  },
  togglePillTextOn: { color: Colors.primary },
  toggleDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.border,
  },
  toggleDotOn: { backgroundColor: Colors.primary },

  // Mood grid
  section: { gap: 10 },
  label: {
    fontFamily: 'DMSans_600SemiBold',
    fontSize: 13,
    color: Colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  moodGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  moodItem: {
    width: '22%',
    flexGrow: 1,
    alignItems: 'center',
    paddingVertical: 12,
    borderRadius: Radius.lg,
    backgroundColor: Colors.surface,
    borderWidth: 2,
    borderColor: 'transparent',
    gap: 4,
    ...Shadow.soft,
  },
  moodItemSelected: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryPale,
  },
  moodEmoji: { fontSize: 26 },
  moodLabel: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 11,
    color: Colors.textSecondary,
  },
  moodLabelSelected: { color: Colors.primary },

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
  chipSelected: { backgroundColor: Colors.primaryPale, borderColor: Colors.primary },
  chipText: { fontFamily: 'DMSans_500Medium', fontSize: 14, color: Colors.textSecondary },
  chipTextSelected: { color: Colors.primary },

  // Passive context
  passiveCard: { padding: Spacing.lg, gap: 0 },
  passiveRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    gap: 12,
  },
  passiveDivider: { height: 1, backgroundColor: Colors.border },
  passiveLabel: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 14,
    color: Colors.textTertiary,
    flex: 1,
  },
  passiveValue: {
    fontFamily: 'DMSans_500Medium',
    fontSize: 14,
    color: Colors.textSecondary,
  },
  passiveNote: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 12,
    color: Colors.textTertiary,
    textAlign: 'center',
  },
  nativeTimePickerOuter: {
    paddingTop: 4,
    paddingBottom: 2,
  },
  nativePickerColumnHeaders: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  nativePickerColumnHeader: {
    flex: 1,
    fontFamily: 'DMSans_500Medium',
    fontSize: 11,
    color: Colors.textTertiary,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    textAlign: 'center',
  },
  nativePickerHeaderGap: { width: 28 },
  nativePickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceAlt,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
    ...Platform.select({
      ios: { paddingVertical: 4 },
      default: {},
    }),
  },
  nativePickerColumn: {
    flex: 1,
    minWidth: 0,
  },
  nativePicker: {
    width: '100%',
    ...Platform.select({
      ios: { height: 216 },
      default: {
        minHeight: 48,
        color: Colors.textPrimary,
      },
    }),
  },
  nativePickerItemIOS: {
    color: Colors.textPrimary,
    fontSize: 22,
    fontFamily: 'DMSerifDisplay_400Regular',
  },
  nativePickerSep: {
    fontFamily: 'DMSerifDisplay_400Regular',
    fontSize: 22,
    color: Colors.textSecondary,
    paddingHorizontal: 2,
    ...Platform.select({
      ios: { marginBottom: 8 },
      default: {},
    }),
  },

  // Done step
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
  successCheck: {
    fontSize: 42,
    color: Colors.primary,
  },
  summaryCard: { width: '100%', padding: Spacing.lg, gap: 0 },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  summaryKey: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 14,
    color: Colors.textTertiary,
    flex: 1,
  },
  summaryVal: {
    fontFamily: 'DMSans_500Medium',
    fontSize: 14,
    color: Colors.textPrimary,
    flex: 2,
    textAlign: 'right',
  },
  followUp: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.primaryPale,
    borderRadius: Radius.lg,
    paddingVertical: 12,
    paddingHorizontal: 16,
    width: '100%',
  },
  followUpText: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 13,
    color: Colors.primary,
    flex: 1,
  },

  // HealthKit styles
  hkLoading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 16,
    justifyContent: 'center',
  },
  hkLoadingText: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 14,
    color: Colors.textSecondary,
  },
  hkBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  hkBadgeText: {
    fontFamily: 'DMSans_600SemiBold',
    fontSize: 12,
    color: Colors.primary,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  hkUnavailable: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.surfaceAlt,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
  },
  hkUnavailableText: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 13,
    color: Colors.textTertiary,
    flex: 1,
  },
  overrideBtn: {
    alignSelf: 'flex-end',
    marginTop: 6,
  },
  overrideBtnText: {
    fontFamily: 'DMSans_500Medium',
    fontSize: 13,
    color: Colors.primary,
    textDecorationLine: 'underline',
  },

  // Manual form
  manualForm: {
    gap: 14,
    backgroundColor: Colors.surface,
    borderRadius: Radius.xl,
    padding: Spacing.xl,
    borderWidth: 1.5,
    borderColor: Colors.border,
    ...Shadow.soft,
  },
  manualFormTitle: {
    fontFamily: 'DMSans_600SemiBold',
    fontSize: 14,
    color: Colors.textSecondary,
    marginBottom: 4,
  },
  manualGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  manualField: {
    width: '46%',
    flexGrow: 1,
    gap: 6,
  },
  manualLabel: {
    fontFamily: 'DMSans_500Medium',
    fontSize: 12,
    color: Colors.textSecondary,
  },
  manualInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceAlt,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 10,
    height: 42,
  },
  manualInput: {
    flex: 1,
    fontFamily: 'DMSans_400Regular',
    fontSize: 15,
    color: Colors.textPrimary,
  },
  manualUnit: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 12,
    color: Colors.textTertiary,
    marginLeft: 4,
  },
});
