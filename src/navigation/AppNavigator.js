import { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { NavigationContainer, useNavigationContainerRef } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import * as Notifications from 'expo-notifications';
import Animated, { FadeInUp, FadeOutUp } from 'react-native-reanimated';
import { Colors, Spacing, Radius, Shadow } from '../theme';

import SplashScreen from '../screens/SplashScreen';
import OnboardingContainer from '../screens/onboarding/OnboardingContainer';
import HealthPermissionScreen from '../screens/onboarding/HealthPermissionScreen';
import HomeScreen from '../screens/HomeScreen';
import HistoryScreen from '../screens/HistoryScreen';
import InsightsScreen from '../screens/InsightsScreen';
import ProfileScreen from '../screens/ProfileScreen';
import LogEventFlow from '../screens/log/LogEventFlow';
import PostMealCheckin from '../screens/log/PostMealCheckin';

const Stack = createStackNavigator();
const Tab = createBottomTabNavigator();

function TabIcon({ name, focused, color }) {
  return (
    <View style={[styles.tabIconWrap, focused && styles.tabIconWrapActive]}>
      <Ionicons name={name} size={22} color={color} />
    </View>
  );
}

function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: styles.tabBar,
        tabBarActiveTintColor: Colors.primary,
        tabBarInactiveTintColor: Colors.textTertiary,
        tabBarLabelStyle: styles.tabLabel,
        tabBarItemStyle: styles.tabItem,
      }}
    >
      <Tab.Screen
        name="Home"
        component={HomeScreen}
        options={{
          tabBarLabel: 'Home',
          tabBarIcon: ({ focused, color }) => (
            <TabIcon name={focused ? 'home' : 'home-outline'} focused={focused} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="History"
        component={HistoryScreen}
        options={{
          tabBarLabel: 'History',
          tabBarIcon: ({ focused, color }) => (
            <TabIcon name={focused ? 'calendar' : 'calendar-outline'} focused={focused} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Insights"
        component={InsightsScreen}
        options={{
          tabBarLabel: 'Insights',
          tabBarIcon: ({ focused, color }) => (
            <TabIcon name={focused ? 'bar-chart' : 'bar-chart-outline'} focused={focused} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{
          tabBarLabel: 'Profile',
          tabBarIcon: ({ focused, color }) => (
            <TabIcon name={focused ? 'person' : 'person-outline'} focused={focused} color={color} />
          ),
        }}
      />
    </Tab.Navigator>
  );
}

function navigateToCheckin(navigationRef, eventId, attempt = 0) {
  if (!eventId) return;
  if (navigationRef.isReady()) {
    navigationRef.navigate('PostMealCheckin', { eventId });
  } else if (attempt < 20) {
    // Nav not ready yet — retry up to 2 seconds
    setTimeout(() => navigateToCheckin(navigationRef, eventId, attempt + 1), 100);
  }
}

export default function AppNavigator() {
  const navigationRef = useNavigationContainerRef();
  const notifResponseListener = useRef(null);
  const notifForegroundListener = useRef(null);
  const [banner, setBanner] = useState(null); // { title, body, eventId }
  const bannerTimer = useRef(null);
  const handledNotifId = useRef(null);
  const pendingColdLaunchEventId = useRef(null);

  function handleCheckinNavigation(response) {
    if (!response) return;
    const notifId = response.notification.request.identifier;
    if (handledNotifId.current === notifId) return;
    handledNotifId.current = notifId;
    const { eventId } = response.notification.request.content.data ?? {};
    navigateToCheckin(navigationRef, eventId);
  }

  useEffect(() => {
    // Background tap — app was suspended, now foregrounded by tap
    notifResponseListener.current = Notifications.addNotificationResponseReceivedListener(handleCheckinNavigation);

    // Handle foreground notification — show in-app banner only for follow-up notifications
    notifForegroundListener.current = Notifications.addNotificationReceivedListener((notification) => {
      const { title, body, data } = notification.request.content;
      const eventId = data?.eventId;
      if (!eventId) return; // daily reminders have no eventId — system banner is sufficient
      setBanner({ title, body, eventId });
      clearTimeout(bannerTimer.current);
      bannerTimer.current = setTimeout(() => setBanner(null), 5000);
    });

    return () => {
      notifResponseListener.current?.remove();
      notifForegroundListener.current?.remove();
      clearTimeout(bannerTimer.current);
    };
  }, []);

  return (
    <NavigationContainer
      ref={navigationRef}
      onReady={() => {
        // Store the eventId — don't navigate yet, wait for Main to load
        Notifications.getLastNotificationResponseAsync().then((response) => {
          if (!response) return;
          const notifId = response.notification.request.identifier;
          if (handledNotifId.current === notifId) return;
          handledNotifId.current = notifId;
          const { eventId } = response.notification.request.content.data ?? {};
          if (eventId) pendingColdLaunchEventId.current = eventId;
        });
      }}
      onStateChange={(state) => {
        // Once Splash finishes and Main is the active screen, open the sheet
        const activeRoute = state?.routes?.[state.index];
        if (activeRoute?.name === 'Main' && pendingColdLaunchEventId.current) {
          const eventId = pendingColdLaunchEventId.current;
          pendingColdLaunchEventId.current = null;
          navigateToCheckin(navigationRef, eventId);
        }
      }}
    >
      <Stack.Navigator
        screenOptions={{ headerShown: false, animationEnabled: true }}
        initialRouteName="Splash"
      >
        <Stack.Screen name="Splash" component={SplashScreen} />
        <Stack.Screen
          name="Onboarding"
          component={OnboardingContainer}
          options={{ gestureEnabled: false }}
        />
        <Stack.Screen
          name="HealthPermission"
          component={HealthPermissionScreen}
          options={{ gestureEnabled: false }}
        />
        <Stack.Screen
          name="Main"
          component={MainTabs}
          options={{ gestureEnabled: false }}
        />
        <Stack.Screen
          name="LogEvent"
          component={LogEventFlow}
          options={{ presentation: 'modal', gestureEnabled: true }}
        />
        <Stack.Screen
          name="PostMealCheckin"
          component={PostMealCheckin}
          options={{ presentation: 'modal', gestureEnabled: true }}
        />
      </Stack.Navigator>

      {banner && (
        <Animated.View
          entering={FadeInUp.duration(300)}
          exiting={FadeOutUp.duration(250)}
          style={styles.banner}
        >
          <Ionicons name="notifications" size={18} color={Colors.primary} style={{ marginTop: 2 }} />
          <View style={{ flex: 1 }}>
            <Text style={styles.bannerTitle}>{banner.title}</Text>
            <Text style={styles.bannerBody} numberOfLines={1}>{banner.body}</Text>
          </View>
          <Pressable
            onPress={() => {
              setBanner(null);
              navigateToCheckin(navigationRef, banner.eventId);
            }}
            style={styles.bannerAction}
          >
            <Text style={styles.bannerActionText}>Open</Text>
          </Pressable>
        </Animated.View>
      )}
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: '#FFFFFF',
    borderTopColor: '#E8E8E4',
    borderTopWidth: 1,
    height: 88,
    paddingBottom: 20,
    paddingTop: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.06,
    shadowRadius: 16,
    elevation: 10,
  },
  tabLabel: {
    fontFamily: 'DMSans_500Medium',
    fontSize: 11,
    marginTop: 2,
  },
  tabItem: { gap: 2 },
  tabIconWrap: {
    width: 40,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
  },
  tabIconWrapActive: { backgroundColor: Colors.primaryPale },

  banner: {
    position: 'absolute',
    top: 56,
    left: Spacing.lg,
    right: Spacing.lg,
    backgroundColor: '#fff',
    borderRadius: Radius.xl,
    padding: Spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    ...Shadow.strong,
    borderLeftWidth: 3,
    borderLeftColor: Colors.primary,
  },
  bannerTitle: {
    fontFamily: 'DMSans_600SemiBold',
    fontSize: 13,
    color: Colors.textPrimary,
  },
  bannerBody: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 1,
  },
  bannerAction: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: Colors.primaryPale,
    borderRadius: Radius.full,
  },
  bannerActionText: {
    fontFamily: 'DMSans_600SemiBold',
    fontSize: 12,
    color: Colors.primary,
  },
});
