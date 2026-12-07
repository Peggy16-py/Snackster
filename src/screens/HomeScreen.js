import {useState, useCallback, useEffect} from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
} from 'react-native';
import {SafeAreaView, useSafeAreaInsets} from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeInDown } from 'react-native-reanimated';
import PressableScale from '../components/PressableScale';
import Card from '../components/Card';
import { Colors, Spacing, Radius, Shadow } from '../theme';
import { getProfile, getEvents, getStreak, KEYS } from '../storage/storage';
import {requestNotificationPermission, scheduleDailyNotifiations} from "../services/notificationService";
import AsyncStorage from "@react-native-async-storage/async-storage";

const EVENT_TYPE_ICONS = {
  meal: '🍽',
  snack: '🍎',
  drink: '☕',
  nothing: '✨',
};

const MOOD_EMOJIS = {
  happy: '😊',
  relaxed: '😌',
  hungry: '😋',
  sad: '😔',
  bored: '😒',
  stressed: '😫',
  tired: '🥱',
  irritated: '😤',
  afraid: '😰',
  guilty: '🫣',
  lonely: '🥺',
  other: '😵‍💫'
};

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

function HungerDots({ value, max = 10 }) {
  return (
    <View style={styles.hungerDots}>
      {Array.from({ length: 5 }).map((_, i) => (
        <View
          key={i}
          style={[
            styles.hungerDot,
            i < Math.round((value / max) * 5) && styles.hungerDotFilled,
          ]}
        />
      ))}
    </View>
  );
}

function EventCard({ event, onPress }) {
  const time = new Date(event.timestamp);
  const timeStr = time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const needsFeedback = event.event_type !== 'nothing' && !event.satisfaction;

  return (
    <PressableScale onPress={onPress} style={[styles.eventCard, needsFeedback && styles.eventCardPending]}>
      <View style={styles.eventLeft}>
        <View style={[styles.eventIconBadge, needsFeedback && styles.eventIconBadgePending]}>
          <Text style={styles.eventIcon}>{EVENT_TYPE_ICONS[event.event_type] || '🍽'}</Text>
        </View>
        <View style={styles.eventInfo}>
          <Text style={styles.eventTime}>{timeStr}</Text>
          <Text style={styles.eventDesc} numberOfLines={1}>
            {event.food_description || event.event_type}
          </Text>
          {needsFeedback && (
            <View style={styles.pendingBadge}>
              <Ionicons name="time-outline" size={11} color="#B45309" />
              <Text style={styles.pendingBadgeText}>Feedback needed</Text>
            </View>
          )}
        </View>
      </View>
      <View style={styles.eventRight}>
        {needsFeedback ? (
          <View style={styles.addFeedbackBtn}>
            <Ionicons name="add" size={14} color={Colors.primary} />
            <Text style={styles.addFeedbackText}>Add</Text>
          </View>
        ) : (
          <Text style={styles.eventMood}>{MOOD_EMOJIS[event.mood] || '😐'}</Text>
        )}
        <View style={styles.hungerRow}>
          <HungerDots value={event.hunger_before || 0} />
          {event.event_type === "nothing" || <>
            <Ionicons name="arrow-forward" size={10} color={Colors.textTertiary} />
            <HungerDots value={event.hunger_after || 0} />
          </>}
        </View>
      </View>
    </PressableScale>
  );
}

export default function HomeScreen({ navigation }) {
  const [profile, setProfile] = useState(null);
  const [events, setEvents] = useState([]);
  const [streak, setStreak] = useState(0);
  const [showStreak, setShowStreak] = useState(true);
  const insets = useSafeAreaInsets();

  useFocusEffect(
    useCallback(() => {
      (async () => {
        const [p, e, s] = await Promise.all([getProfile(), getEvents(), getStreak()]);
        setProfile(p);
        setEvents(e);
        setStreak(s);

        const reminders_scheduled = await AsyncStorage.getItem(KEYS.REMINDERS_SCHEDULED);
        if (!reminders_scheduled) {
          await scheduleDailyNotifiations();
        }
      })();
    }, [])
  );

  const todayStr = new Date().toDateString();
  const todayEvents = events.filter(e => new Date(e.timestamp).toDateString() === todayStr);
  const mealsToday = todayEvents.filter(e => e.event_type === 'meal').length;
  const snacksToday = todayEvents.filter(e => e.event_type === 'snack').length;
  const avgHunger = todayEvents.length
    ? Math.round(todayEvents.reduce((a, e) => a + (e.hunger_before || 0), 0) / todayEvents.length)
    : 0;

  const dateStr = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        {/* Header */}
        <LinearGradient colors={['#E8F5EF', '#FAFAF8']} style={[styles.headerGrad, {paddingTop: insets.top}]}>
          <View style={styles.header}>
            <View>
              <Text style={styles.greeting}>
                {getGreeting()}
              </Text>
              <Text style={styles.date}>{dateStr}</Text>
            </View>
            <TouchableOpacity onPress={() => navigation.navigate('Profile')} style={styles.avatarBtn}>
              <View style={styles.avatar}>
                <Ionicons name="person" size={20} color={Colors.primary} />
              </View>
            </TouchableOpacity>
          </View>
        </LinearGradient>

        <View style={styles.body}>
          {/* Summary Card */}
          <Animated.View entering={FadeInDown.delay(100).duration(400)}>
            <Card style={styles.summaryCard} variant="elevated">
              <Text style={styles.summaryTitle}>Today's Overview</Text>
              <View style={styles.summaryRow}>
                <View style={styles.summaryItem}>
                  <Text style={styles.summaryValue}>{mealsToday}</Text>
                  <Text style={styles.summaryLabel}>Meals</Text>
                </View>
                <View style={styles.summaryDivider} />
                <View style={styles.summaryItem}>
                  <Text style={styles.summaryValue}>{snacksToday}</Text>
                  <Text style={styles.summaryLabel}>Snacks</Text>
                </View>
                <View style={styles.summaryDivider} />
                <View style={styles.summaryItem}>
                  <Text style={styles.summaryValue}>{avgHunger || '—'}</Text>
                  <Text style={styles.summaryLabel}>Avg Hunger</Text>
                </View>
              </View>
            </Card>
          </Animated.View>

          {/* Log CTA */}
          <Animated.View entering={FadeInDown.delay(180).duration(400)}>
            <PressableScale
              onPress={() => navigation.navigate('LogEvent')}
              style={styles.logBtn}
            >
              <LinearGradient
                colors={[Colors.accent, '#FF6B47']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.logBtnGrad}
              >
                <Ionicons name="add-circle" size={24} color={Colors.white} />
                <Text style={styles.logBtnText}>Log Eating Event</Text>
              </LinearGradient>
            </PressableScale>
          </Animated.View>

          {/* Recent Events */}
          <Animated.View entering={FadeInDown.delay(260).duration(400)}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Recent Events</Text>
              {events.length > 3 && (
                <TouchableOpacity onPress={() => navigation.navigate('History')}>
                  <Text style={styles.seeAll}>See all</Text>
                </TouchableOpacity>
              )}
            </View>

            {events.slice(0, 5).length === 0 ? (
              <Card style={styles.emptyCard} variant="flat">
                <Text style={styles.emptyEmoji}>🌱</Text>
                <Text style={styles.emptyTitle}>No events yet</Text>
                <Text style={styles.emptyText}>
                  Tap "Log Eating Event" to start tracking your eating habits.
                </Text>
              </Card>
            ) : (
              <View style={styles.eventList}>
                {events.slice(0, 5).map((event) => (
                  <EventCard
                      key={event.id}
                      event={event}
                      onPress={() => event.event_type === "nothing" || navigation?.navigate('PostMealCheckin', {
                        eventId: event.id,
                        eventType: event.event_type,
                        hunger: event.hunger_after,
                        satisfaction: event.satisfaction,
                        notes: event.post_meal_notes,
                        sleepTimes: event.sleep
                      })} />
                ))}
              </View>
            )}
          </Animated.View>
        </View>
      </ScrollView>

      {/* Streak Banner */}
      {showStreak && streak > 0 && (
        <TouchableOpacity onPress={() => setShowStreak(false)} style={styles.streakBanner}>
          <Text style={styles.streakText}>🔥 {streak}-day streak! Keep it up!</Text>
        </TouchableOpacity>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  scroll: { paddingBottom: 100 },

  headerGrad: { paddingBottom: 24 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.xl,
  },
  greeting: {
    fontFamily: 'DMSerifDisplay_400Regular',
    fontSize: 24,
    color: Colors.textPrimary,
    marginBottom: 4,
  },
  date: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 13,
    color: Colors.textSecondary,
  },
  avatarBtn: {},
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: Colors.primaryPale,
    alignItems: 'center',
    justifyContent: 'center',
  },

  body: { paddingHorizontal: Spacing.xl, gap: 20, paddingTop: 4 },

  summaryCard: { padding: Spacing.xl },
  summaryTitle: {
    fontFamily: 'DMSans_600SemiBold',
    fontSize: 13,
    color: Colors.textTertiary,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 16,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  summaryItem: { alignItems: 'center', flex: 1 },
  summaryValue: {
    fontFamily: 'DMSerifDisplay_400Regular',
    fontSize: 32,
    color: Colors.primary,
  },
  summaryLabel: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  summaryDivider: {
    width: 1,
    height: 40,
    backgroundColor: Colors.border,
  },

  logBtn: {
    borderRadius: Radius.xl,
    overflow: 'hidden',
    ...Shadow.medium,
    shadowColor: Colors.accent,
  },
  logBtnGrad: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 18,
    gap: 10,
  },
  logBtnText: {
    fontFamily: 'DMSans_700Bold',
    fontSize: 17,
    color: Colors.white,
  },

  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontFamily: 'DMSans_700Bold',
    fontSize: 17,
    color: Colors.textPrimary,
  },
  seeAll: {
    fontFamily: 'DMSans_500Medium',
    fontSize: 13,
    color: Colors.primary,
  },

  eventList: { gap: 10 },
  eventCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.surface,
    borderRadius: Radius.xl,
    padding: Spacing.lg,
    ...Shadow.soft,
  },
  eventLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  eventIconBadge: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  eventIcon: { fontSize: 22 },
  eventInfo: { flex: 1 },
  eventTime: {
    fontFamily: 'DMSans_500Medium',
    fontSize: 12,
    color: Colors.textTertiary,
  },
  eventDesc: {
    fontFamily: 'DMSans_500Medium',
    fontSize: 14,
    color: Colors.textPrimary,
    marginTop: 2,
  },
  eventRight: { alignItems: 'flex-end', gap: 6 },
  eventMood: { fontSize: 20 },
  hungerRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  hungerDots: { flexDirection: 'row', gap: 3 },
  hungerDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.border,
  },
  hungerDotFilled: { backgroundColor: Colors.primary },

  eventCardPending: {
    borderWidth: 1.5,
    borderColor: '#FCD34D',
  },
  eventIconBadgePending: {
    backgroundColor: '#FEF9C3',
  },
  pendingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    marginTop: 3,
  },
  pendingBadgeText: {
    fontFamily: 'DMSans_500Medium',
    fontSize: 11,
    color: '#B45309',
  },
  addFeedbackBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    backgroundColor: Colors.primaryPale,
    borderRadius: Radius.full,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  addFeedbackText: {
    fontFamily: 'DMSans_600SemiBold',
    fontSize: 11,
    color: Colors.primary,
  },

  emptyCard: {
    alignItems: 'center',
    padding: Spacing.xxl,
    gap: 8,
  },
  emptyEmoji: { fontSize: 40, marginBottom: 4 },
  emptyTitle: {
    fontFamily: 'DMSans_700Bold',
    fontSize: 16,
    color: Colors.textPrimary,
  },
  emptyText: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 14,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
  },

  streakBanner: {
    position: 'absolute',
    bottom: 20,
    alignSelf: 'center',
    backgroundColor: Colors.primary,
    borderRadius: Radius.full,
    paddingVertical: 10,
    paddingHorizontal: 20,
    ...Shadow.medium,
  },
  streakText: {
    fontFamily: 'DMSans_600SemiBold',
    fontSize: 13,
    color: Colors.white,
  },
});
