import React, { useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, Dimensions,
} from 'react-native';
import {SafeAreaView, useSafeAreaInsets} from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { BarChart, PieChart } from 'react-native-chart-kit';
import Animated, { FadeInDown } from 'react-native-reanimated';
import Card from '../components/Card';
import { Colors, Spacing, Radius } from '../theme';
import { getEvents } from '../storage/storage';

const { width } = Dimensions.get('window');
const CHART_WIDTH = width - Spacing.xl * 2 - 32;

const CHART_CONFIG = {
  backgroundColor: Colors.surface,
  backgroundGradientFrom: Colors.surface,
  backgroundGradientTo: Colors.surface,
  decimalPlaces: 1,
  color: (opacity = 1) => `rgba(45, 106, 79, ${opacity})`,
  labelColor: (opacity = 1) => `rgba(107, 107, 107, ${opacity})`,
  style: { borderRadius: Radius.lg },
  propsForDots: { r: '5', strokeWidth: '2', stroke: Colors.primary },
  barPercentage: 0.6,
};

const MOOD_COLORS = {
  happy: '#52B788',
  relaxed: '#74C69D',
  hungry: '#F4A261',
  sad: '#6B8CAE',
  bored: '#C4A882',
  stressed: '#FF8C69',
  tired: '#B5B5C3',
  irritated: '#E76F51',
  afraid: '#A8DADC',
  guilty: '#9B72CF',
  lonely: '#AEBDCA',
  other: '#CCC',
};

function EmptyState({ message }) {
  return (
    <View style={styles.emptyState}>
      <Text style={styles.emptyEmoji}>📊</Text>
      <Text style={styles.emptyTitle}>Not enough data yet</Text>
      <Text style={styles.emptyText}>{message}</Text>
    </View>
  );
}

function SectionCard({ title, subtitle, children, delay = 0 }) {
  return (
    <Animated.View entering={FadeInDown.delay(delay).duration(400)}>
      <Card style={styles.sectionCard}>
        <Text style={styles.cardTitle}>{title}</Text>
        {subtitle ? <Text style={styles.cardSubtitle}>{subtitle}</Text> : null}
        {children}
      </Card>
    </Animated.View>
  );
}

export default function InsightsScreen() {
  const [events, setEvents] = useState([]);
  const insets = useSafeAreaInsets();

  useFocusEffect(
    useCallback(() => {
      getEvents().then(events => setEvents(events.filter(ev => ev.event_type !== "nothing")));
    }, [])
  );

  const hasEnough = events.length >= 3;

  const dayLabels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const dayHunger = Array(7).fill(null).map((_, d) => {
    const dayEvents = events.filter((e) => e.day_of_week === d && e.hunger_before != null);
    return dayEvents.length
      ? dayEvents.reduce((s, e) => s + e.hunger_before, 0) / dayEvents.length
      : 0;
  });

  const barData = {
    labels: dayLabels,
    datasets: [{ data: dayHunger.map((v) => parseFloat(v.toFixed(1))) }],
  };

  const moodCounts = {};
  for (const e of events) {
    if (e.mood) moodCounts[e.mood] = (moodCounts[e.mood] || 0) + 1;
  }
  const MOOD_LABELS = {
    happy: 'Happy', relaxed: 'Relaxed', hungry: 'Just Hungry',
    sad: 'Sad', bored: 'Bored', stressed: 'Stressed',
    tired: 'Tired', irritated: 'Irritated', afraid: 'Afraid',
    guilty: 'Guilty', lonely: 'Lonely', other: 'Other',
  };
  const pieData = Object.entries(moodCounts).map(([mood, count]) => ({
    name: MOOD_LABELS[mood] || mood,
    population: count,
    color: MOOD_COLORS[mood] || '#ccc',
    legendFontColor: Colors.textSecondary,
    legendFontSize: 12,
    legendFontFamily: 'DMSans_400Regular',
  }));

  const hourCounts = Array(24).fill(0);
  for (const e of events) {
    if (e.event_type === 'snack' && e.hour_of_day != null) {
      hourCounts[e.hour_of_day]++;
    }
  }
  const topHours = hourCounts
    .map((c, h) => ({ h, c }))
    .filter((x) => x.c > 0)
    .sort((a, b) => b.c - a.c)
    .slice(0, 5);

  function fmtHour(h) {
    const ampm = h < 12 ? 'AM' : 'PM';
    const disp = h % 12 || 12;
    return `${disp}${ampm}`;
  }

  const totalEvents = events.length;
  const avgHunger = totalEvents
    ? (events.reduce((s, e) => s + (e.hunger_before || 0), 0) / totalEvents).toFixed(1)
    : 0;
  const moodMode = Object.entries(moodCounts).sort((a, b) => b[1] - a[1])[0]?.[0];

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        <LinearGradient colors={['#E8F5EF', '#FAFAF8']} style={[styles.headerGrad, {paddingTop: insets.top}]}>
          <View style={styles.header}>
            <Text style={styles.title}>Insights</Text>
            <Text style={styles.subtitle}>Patterns from your eating data</Text>
          </View>
        </LinearGradient>

        <View style={styles.body}>
          <Animated.View entering={FadeInDown.delay(80).duration(350)}>
            <View style={styles.statsRow}>
              <View style={styles.statCard}>
                <Text style={styles.statValue}>{totalEvents}</Text>
                <Text style={styles.statLabel}>Events</Text>
              </View>
              <View style={styles.statCard}>
                <Text style={styles.statValue}>{avgHunger}</Text>
                <Text style={styles.statLabel}>Avg Hunger</Text>
              </View>
              <View style={styles.statCard}>
                <Text style={styles.statValue}>
                  {moodMode ? ({
                  happy: '😊', relaxed: '😌', hungry: '😋', sad: '😔', bored: '😒',
                  stressed: '😫', tired: '🥱', irritated: '😤', afraid: '😰',
                  guilty: '🫣', lonely: '🥺', other: '😵‍💫',
                })[moodMode] ?? '😐' : '—'}
                </Text>
                <Text style={styles.statLabel}>Top Mood</Text>
              </View>
            </View>
          </Animated.View>

          <SectionCard
            title="Avg Hunger by Day"
            subtitle="How hungry you typically are before eating"
            delay={160}
          >
            {hasEnough ? (
              <BarChart
                data={barData}
                width={CHART_WIDTH}
                height={180}
                chartConfig={CHART_CONFIG}
                style={styles.chart}
                showValuesOnTopOfBars
                fromZero
                withInnerLines={false}
                yAxisSuffix=""
              />
            ) : (
              <EmptyState message="Log at least 3 eating events to see this chart." />
            )}
          </SectionCard>

          <SectionCard title="Mood Distribution" subtitle="How you've been feeling when eating" delay={240}>
            {pieData.length > 0 ? (
              <PieChart
                data={pieData}
                width={CHART_WIDTH}
                height={180}
                chartConfig={CHART_CONFIG}
                accessor="population"
                backgroundColor="transparent"
                paddingLeft="10"
                style={styles.chart}
                hasLegend
              />
            ) : (
              <EmptyState message="Log events with mood data to see this chart." />
            )}
          </SectionCard>

          <SectionCard title="Top Snacking Times" subtitle="When you reach for a snack most often" delay={320}>
            {topHours.length > 0 ? (
              <View style={styles.heatmapList}>
                {topHours.map(({ h, c }, i) => (
                  <View key={h} style={styles.heatRow}>
                    <Text style={styles.heatHour}>{fmtHour(h)}</Text>
                    <View style={styles.heatBarWrap}>
                      <View
                        style={[
                          styles.heatBar,
                          {
                            width: `${(c / topHours[0].c) * 100}%`,
                            opacity: 1 - i * 0.15,
                          },
                        ]}
                      />
                    </View>
                    <Text style={styles.heatCount}>{c}x</Text>
                  </View>
                ))}
              </View>
            ) : (
              <EmptyState message="Log snack events to discover your snacking patterns." />
            )}
          </SectionCard>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  scroll: { paddingBottom: 100 },
  headerGrad: { paddingBottom: 20 },
  header: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.xl,
    paddingBottom: 4,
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

  body: { padding: Spacing.xl, gap: 16 },

  statsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  statCard: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: Radius.xl,
    padding: Spacing.lg,
    alignItems: 'center',
    gap: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 3,
  },
  statValue: {
    fontFamily: 'DMSerifDisplay_400Regular',
    fontSize: 28,
    color: Colors.primary,
  },
  statLabel: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 11,
    color: Colors.textTertiary,
    textAlign: 'center',
  },

  sectionCard: { gap: 12 },
  cardTitle: {
    fontFamily: 'DMSans_700Bold',
    fontSize: 16,
    color: Colors.textPrimary,
  },
  cardSubtitle: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: -4,
  },
  chart: { borderRadius: Radius.lg, marginTop: 4 },

  heatmapList: { gap: 10 },
  heatRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  heatHour: {
    fontFamily: 'DMSans_500Medium',
    fontSize: 13,
    color: Colors.textSecondary,
    width: 40,
  },
  heatBarWrap: {
    flex: 1,
    height: 16,
    backgroundColor: Colors.surfaceAlt,
    borderRadius: Radius.full,
    overflow: 'hidden',
  },
  heatBar: {
    height: '100%',
    backgroundColor: Colors.primary,
    borderRadius: Radius.full,
  },
  heatCount: {
    fontFamily: 'DMSans_500Medium',
    fontSize: 13,
    color: Colors.textTertiary,
    width: 24,
    textAlign: 'right',
  },

  emptyState: { alignItems: 'center', gap: 8, paddingVertical: 24 },
  emptyEmoji: { fontSize: 32 },
  emptyTitle: {
    fontFamily: 'DMSans_600SemiBold',
    fontSize: 15,
    color: Colors.textPrimary,
  },
  emptyText: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 13,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 19,
  },
});
