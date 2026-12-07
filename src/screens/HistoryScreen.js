import { useState, useCallback, useRef } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  SectionList, Alert,
} from 'react-native';
import {SafeAreaView, useSafeAreaInsets} from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Colors, Spacing, Radius, Shadow } from '../theme';
import { getEvents, deleteEvent } from '../storage/storage';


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

function CalendarStrip({ events }) {
  const today = new Date();
  const days = Array.from({ length: 14 }, (_, i) => {
    const d = new Date(today);
    d.setDate(today.getDate() - (13 - i));
    return d;
  });

  const eventDays = new Set(
    events.map((e) => new Date(e.timestamp).toDateString())
  );

  const scrollRef = useRef(null);

  return (
    <ScrollView
      ref={scrollRef}
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.calStrip}
      onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: false })}
    >
      {days.map((d, i) => {
        const isToday = d.toDateString() === today.toDateString();
        const hasEvent = eventDays.has(d.toDateString());
        return (
          <View key={i} style={styles.calDay}>
            <Text style={styles.calDayLabel}>
              {d.toLocaleDateString('en-US', { weekday: 'narrow' })}
            </Text>
            <View style={[styles.calDateCircle, isToday && styles.calDateCircleToday]}>
              <Text style={[styles.calDate, isToday && styles.calDateToday]}>
                {d.getDate()}
              </Text>
            </View>
            <View style={[styles.calDot, hasEvent && styles.calDotFilled]} />
          </View>
        );
      })}
    </ScrollView>
  );
}

function EventDetailCard({ event, onDelete, onAddFeedback }) {
  const time = new Date(event.timestamp);
  const timeStr = time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const hungerBefore = event.hunger_before ?? 0;
  const hungerAfter = event.hunger_after ?? 0;
  const needsFeedback = event.event_type !== 'nothing' && !event.satisfaction;

  const handleDelete = () => {
    Alert.alert(
      'Delete event',
      'Remove this entry from your history?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => onDelete(event.id) },
      ]
    );
  };

  return (
    <TouchableOpacity
      style={[styles.eventCard, needsFeedback && styles.eventCardPending]}
      onPress={needsFeedback ? onAddFeedback : undefined}
      activeOpacity={needsFeedback ? 0.7 : 1}
    >
      <View style={styles.eventHeader}>
        <View style={[styles.eventIconBadge, needsFeedback && styles.eventIconBadgePending]}>
          <Text style={styles.eventIcon}>{EVENT_TYPE_ICONS[event.event_type] || '🍽'}</Text>
        </View>
        <View style={styles.eventMeta}>
          <Text style={styles.eventTime}>{timeStr}</Text>
          <Text style={styles.eventType}>
            {event.event_type ? event.event_type.charAt(0).toUpperCase() + event.event_type.slice(1) : 'Event'}
          </Text>
          {needsFeedback && (
            <View style={styles.pendingBadge}>
              <Ionicons name="time-outline" size={11} color="#B45309" />
              <Text style={styles.pendingBadgeText}>Tap to add feedback</Text>
            </View>
          )}
        </View>
        {needsFeedback ? (
          <View style={styles.addFeedbackBtn}>
            <Ionicons name="add" size={14} color={Colors.primary} />
            <Text style={styles.addFeedbackText}>Add</Text>
          </View>
        ) : (
          <Text style={styles.moodEmoji}>{MOOD_EMOJIS[event.mood] || ''}</Text>
        )}
        <TouchableOpacity onPress={handleDelete} style={styles.deleteBtn} hitSlop={8}>
          <Ionicons name="trash-outline" size={18} color={Colors.textTertiary} />
        </TouchableOpacity>
      </View>

      {event.food_description ? (
        <Text style={styles.foodDesc} numberOfLines={2}>{event.food_description}</Text>
      ) : null}

      <View style={styles.eventFooter}>
        <View style={styles.hungerRow}>
          <Text style={styles.hungerText}>Hunger: {hungerBefore}</Text>
          {event.event_type === "nothing" || <>
            <Ionicons name="arrow-forward" size={12} color={Colors.textTertiary} style={{ marginHorizontal: 6 }} />
            <Text style={styles.hungerText}>{hungerAfter || '—'}</Text>
          </>}
        </View>
        {event.location ? (
          <View style={styles.tag}>
            <Text style={styles.tagText}>{event.location}</Text>
          </View>
        ) : null}
      </View>
    </TouchableOpacity>
  );
}

function groupByDate(events) {
  const groups = {};
  for (const e of events) {
    const key = new Date(e.timestamp).toDateString();
    if (!groups[key]) groups[key] = [];
    groups[key].push(e);
  }
  return Object.entries(groups).map(([date, data]) => ({
    title: date,
    data,
  }));
}

function formatSectionTitle(dateStr) {
  const d = new Date(dateStr);
  const today = new Date().toDateString();
  const yesterday = new Date(Date.now() - 86400000).toDateString();
  if (dateStr === today) return 'Today';
  if (dateStr === yesterday) return 'Yesterday';
  return d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
}

export default function HistoryScreen({ navigation }) {
  const [events, setEvents] = useState([]);
  const insets = useSafeAreaInsets();

  useFocusEffect(
    useCallback(() => {
      getEvents().then(setEvents);
    }, [])
  );

  const handleDelete = async (id) => {
    await deleteEvent(id);
    setEvents((prev) => prev.filter((e) => e.id !== id));
  };

  const sections = groupByDate(events);

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <LinearGradient colors={['#E8F5EF', '#FAFAF8']} style={[styles.headerGrad, {paddingTop: insets.top}]}>
        <View style={styles.header}>
          <Text style={styles.title}>History</Text>
          <Text style={styles.subtitle}>{events.length} events logged</Text>
        </View>
        <CalendarStrip events={events} />
      </LinearGradient>

      {events.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyEmoji}>📖</Text>
          <Text style={styles.emptyTitle}>Nothing logged yet</Text>
          <Text style={styles.emptyText}>
            Your eating history will appear here once you start logging events.
          </Text>
        </View>
      ) : (
        <SectionList
          sections={sections}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          renderSectionHeader={({ section }) => (
            <Text style={styles.sectionHeader}>
              {formatSectionTitle(section.title)}
            </Text>
          )}
          renderItem={({ item, index }) => (
            <Animated.View entering={FadeInDown.delay(index * 40).duration(300)}>
              <EventDetailCard
                event={item}
                onDelete={handleDelete}
                onAddFeedback={() => navigation.navigate('PostMealCheckin', {
                  eventId: item.id,
                  eventType: item.event_type,
                  hunger: item.hunger_after,
                  satisfaction: item.satisfaction,
                  notes: item.post_meal_notes,
                  sleepTimes: item.sleep,
                })}
              />
            </Animated.View>
          )}
          showsVerticalScrollIndicator={false}
          stickySectionHeadersEnabled={false}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  headerGrad: { paddingBottom: 16 },
  header: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.xl,
    paddingBottom: 8,
  },
  title: {
    fontFamily: 'DMSerifDisplay_400Regular',
    fontSize: 30,
    color: Colors.textPrimary,
  },
  subtitle: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: 2,
  },

  calStrip: {
    paddingHorizontal: Spacing.xl,
    gap: 8,
    paddingBottom: 4,
  },
  calDay: { alignItems: 'center', gap: 4, width: 36 },
  calDayLabel: {
    fontFamily: 'DMSans_500Medium',
    fontSize: 11,
    color: Colors.textTertiary,
  },
  calDateCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  calDateCircleToday: { backgroundColor: Colors.primary },
  calDate: {
    fontFamily: 'DMSans_500Medium',
    fontSize: 14,
    color: Colors.textSecondary,
  },
  calDateToday: { color: Colors.white },
  calDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: 'transparent',
  },
  calDotFilled: { backgroundColor: Colors.accent },

  list: { padding: Spacing.xl, gap: 8, paddingBottom: 100 },
  sectionHeader: {
    fontFamily: 'DMSans_700Bold',
    fontSize: 15,
    color: Colors.textSecondary,
    marginTop: 16,
    marginBottom: 8,
  },

  eventCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.xl,
    padding: Spacing.lg,
    gap: 10,
    ...Shadow.soft,
  },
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
    marginTop: 2,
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
    marginRight: 8,
  },
  addFeedbackText: {
    fontFamily: 'DMSans_600SemiBold',
    fontSize: 11,
    color: Colors.primary,
  },
  eventHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  deleteBtn: { padding: 4 },
  eventIconBadge: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  eventIcon: { fontSize: 22 },
  eventMeta: { flex: 1 },
  eventTime: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 12,
    color: Colors.textTertiary,
  },
  eventType: {
    fontFamily: 'DMSans_600SemiBold',
    fontSize: 14,
    color: Colors.textPrimary,
  },
  moodEmoji: { fontSize: 22 },
  foodDesc: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 14,
    color: Colors.textSecondary,
    lineHeight: 20,
  },
  eventFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  hungerRow: { flexDirection: 'row', alignItems: 'center' },
  hungerText: {
    fontFamily: 'DMSans_500Medium',
    fontSize: 12,
    color: Colors.textTertiary,
  },
  tag: {
    backgroundColor: Colors.primaryPale,
    borderRadius: Radius.full,
    paddingVertical: 4,
    paddingHorizontal: 10,
  },
  tagText: {
    fontFamily: 'DMSans_500Medium',
    fontSize: 11,
    color: Colors.primary,
  },

  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xxl,
    gap: 12,
  },
  emptyEmoji: { fontSize: 52, marginBottom: 4 },
  emptyTitle: {
    fontFamily: 'DMSans_700Bold',
    fontSize: 18,
    color: Colors.textPrimary,
  },
  emptyText: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 14,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 21,
  },
});
