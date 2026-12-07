import { useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, Alert, TouchableOpacity,
} from 'react-native';
import {SafeAreaView, useSafeAreaInsets} from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeInDown } from 'react-native-reanimated';
import PressableScale from '../components/PressableScale';
import Card from '../components/Card';
import Button from '../components/Button';
import { Colors, Spacing, Radius, Shadow } from '../theme';
import { getProfile, getEvents, clearAllData } from '../storage/storage';

const DIET_EMOJIS = {
  Omnivore: '🥩', Vegetarian: '🥦', Vegan: '🌱', Keto: '🥑',
  'Gluten-free': '🌾', 'No restrictions': '✨',
};

const TRIGGER_LABELS = {
  stressed: '😰 When stressed',
  tired: '😴 When tired',
  bored: '😒 When bored',
  social: '🎉 When socializing',
  tv: '📺 While watching TV',
  latenight: '🌙 Late at night',
};

function InfoRow({ icon, label, value }) {
  return (
    <View style={styles.infoRow}>
      <View style={styles.infoIcon}>
        <Ionicons name={icon} size={18} color={Colors.primary} />
      </View>
      <View style={styles.infoContent}>
        <Text style={styles.infoLabel}>{label}</Text>
        <Text style={styles.infoValue}>{value || '—'}</Text>
      </View>
    </View>
  );
}

function TagRow({ items }) {
  if (!items || items.length === 0) return <Text style={styles.noTags}>Not specified</Text>;
  return (
    <View style={styles.tagRow}>
      {items.map((item, i) => (
        <View key={i} style={styles.tag}>
          <Text style={styles.tagText}>{item}</Text>
        </View>
      ))}
    </View>
  );
}

export default function ProfileScreen({ navigation }) {
  const [profile, setProfile] = useState(null);
  const [eventCount, setEventCount] = useState(0);
  const insets = useSafeAreaInsets();

  useFocusEffect(
    useCallback(() => {
      (async () => {
        const [p, e] = await Promise.all([getProfile(), getEvents()]);
        setProfile(p);
        setEventCount(e.length);
      })();
    }, [])
  );

  const handleClearData = () => {
    Alert.alert(
      'Clear All Data',
      'This will permanently delete your profile, all logged events, and your streak. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear Everything',
          style: 'destructive',
          onPress: async () => {
            await clearAllData();
            navigation.replace('Splash');
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        <LinearGradient colors={['#E8F5EF', '#FAFAF8']} style={[styles.headerGrad, {paddingTop: insets.top}]}>
          <View style={styles.header}>
            <View style={styles.avatarCircle}>
              <Ionicons name="person" size={36} color={Colors.primary} />
            </View>
            <Text style={styles.title}>
              Your Profile
            </Text>
            <Text style={styles.subtitle}>{eventCount} events logged total</Text>
          </View>
        </LinearGradient>

        <View style={styles.body}>
          <Animated.View entering={FadeInDown.delay(80).duration(350)}>
            <Card style={styles.card}>
              <Text style={styles.sectionTitle}>About You</Text>
              <InfoRow icon="calendar-outline" label="Age" value={profile?.age?.toString()} />
              <View style={styles.divider} />
              <InfoRow icon="briefcase-outline" label="Occupation" value={profile?.occupation} />
            </Card>
          </Animated.View>

          <Animated.View entering={FadeInDown.delay(160).duration(350)}>
            <Card style={styles.card}>
              <Text style={styles.sectionTitle}>Dietary Preferences</Text>
              <TagRow
                items={(profile?.diets || []).map(
                  (d) => `${DIET_EMOJIS[d] || ''} ${d}`
                )}
              />
            </Card>
          </Animated.View>

          <Animated.View entering={FadeInDown.delay(240).duration(350)}>
            <Card style={styles.card}>
              <Text style={styles.sectionTitle}>Meal Patterns</Text>
              <View style={styles.patternRow}>
                <View style={styles.patternItem}>
                  <Text style={styles.patternValue}>{profile?.mealsPerDay || '—'}</Text>
                  <Text style={styles.patternLabel}>Meals/day</Text>
                </View>
                <View style={styles.patternDivider} />
                <View style={styles.patternItem}>
                  <Text style={styles.patternValue}>{profile?.snacksPerDay || '—'}</Text>
                  <Text style={styles.patternLabel}>Snacks/day</Text>
                </View>
              </View>
            </Card>
          </Animated.View>

          <Animated.View entering={FadeInDown.delay(320).duration(350)}>
            <Card style={styles.card}>
              <Text style={styles.sectionTitle}>Snacking Triggers</Text>
              <TagRow
                items={(profile?.triggers || []).map((t) => TRIGGER_LABELS[t] || t)}
              />
            </Card>
          </Animated.View>

          <Animated.View entering={FadeInDown.delay(400).duration(350)}>
            <Card style={styles.card} variant="flat">
              <View style={styles.appRow}>
                <Text style={styles.appLabel}>App Version</Text>
                <Text style={styles.appValue}>1.0.0</Text>
              </View>
            </Card>
          </Animated.View>

          <Animated.View entering={FadeInDown.delay(480).duration(350)}>
            <PressableScale onPress={handleClearData} style={styles.clearBtn}>
              <Ionicons name="trash-outline" size={18} color={Colors.error} />
              <Text style={styles.clearBtnText}>Clear All Data</Text>
            </PressableScale>
          </Animated.View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  scroll: { paddingBottom: 100 },
  headerGrad: { paddingBottom: 24 },
  header: {
    alignItems: 'center',
    paddingTop: Spacing.xl,
    gap: 8,
  },
  avatarCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.primaryPale,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  title: {
    fontFamily: 'DMSerifDisplay_400Regular',
    fontSize: 26,
    color: Colors.textPrimary,
  },
  subtitle: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 13,
    color: Colors.textSecondary,
  },

  body: { padding: Spacing.xl, gap: 14 },
  card: { gap: 12 },
  sectionTitle: {
    fontFamily: 'DMSans_700Bold',
    fontSize: 13,
    color: Colors.textTertiary,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 4,
  },

  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  infoIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.primaryPale,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoContent: { flex: 1 },
  infoLabel: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 12,
    color: Colors.textTertiary,
  },
  infoValue: {
    fontFamily: 'DMSans_600SemiBold',
    fontSize: 15,
    color: Colors.textPrimary,
    marginTop: 2,
  },

  divider: { height: 1, backgroundColor: Colors.border, marginVertical: 4 },

  tagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  tag: {
    backgroundColor: Colors.primaryPale,
    borderRadius: Radius.full,
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  tagText: {
    fontFamily: 'DMSans_500Medium',
    fontSize: 13,
    color: Colors.primary,
  },
  noTags: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 14,
    color: Colors.textTertiary,
  },

  patternRow: { flexDirection: 'row', alignItems: 'center' },
  patternItem: { flex: 1, alignItems: 'center', gap: 4 },
  patternValue: {
    fontFamily: 'DMSerifDisplay_400Regular',
    fontSize: 32,
    color: Colors.primary,
  },
  patternLabel: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 12,
    color: Colors.textSecondary,
  },
  patternDivider: { width: 1, height: 40, backgroundColor: Colors.border },

  appRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
  },
  appLabel: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 14,
    color: Colors.textSecondary,
  },
  appValue: {
    fontFamily: 'DMSans_500Medium',
    fontSize: 13,
    color: Colors.textTertiary,
  },

  clearBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 16,
    borderRadius: Radius.xl,
    borderWidth: 1.5,
    borderColor: Colors.error,
    backgroundColor: '#FFF5F3',
  },
  clearBtnText: {
    fontFamily: 'DMSans_600SemiBold',
    fontSize: 15,
    color: Colors.error,
  },
});
