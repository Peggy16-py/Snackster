import React, { useEffect } from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withDelay,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import Button from '../components/Button';
import SnacksterLogo from '../components/SnacksterLogo';
import { Colors, Typography, Spacing } from '../theme';
import { isOnboardingDone } from '../storage/storage';

const { width } = Dimensions.get('window');

export default function SplashScreen({ navigation }) {
  const logoY = useSharedValue(30);
  const logoOpacity = useSharedValue(0);
  const taglineOpacity = useSharedValue(0);
  const btnOpacity = useSharedValue(0);
  const btnY = useSharedValue(20);

  useEffect(() => {
    logoOpacity.value = withDelay(200, withTiming(1, { duration: 700 }));
    logoY.value = withDelay(200, withSpring(0, { damping: 18, stiffness: 120 }));
    taglineOpacity.value = withDelay(700, withTiming(1, { duration: 600 }));

    isOnboardingDone().then((done) => {
      if (done) {
        // Skip straight to the app after the logo animation settles.
        // Guard: if a notification cold-launch already reset the stack away from
        // Splash, isFocused() is false and we must not clobber that navigation.
        setTimeout(() => {
          if (navigation.isFocused()) navigation.replace('Main');
        }, 1000);
      } else {
        // First-time user — reveal the Get Started button.
        btnOpacity.value = withDelay(1200, withTiming(1, { duration: 500 }));
        btnY.value = withDelay(1200, withSpring(0, { damping: 18, stiffness: 120 }));
      }
    });
  }, []);

  const logoStyle = useAnimatedStyle(() => ({
    opacity: logoOpacity.value,
    transform: [{ translateY: logoY.value }],
  }));
  const taglineStyle = useAnimatedStyle(() => ({
    opacity: taglineOpacity.value,
  }));
  const btnStyle = useAnimatedStyle(() => ({
    opacity: btnOpacity.value,
    transform: [{ translateY: btnY.value }],
  }));

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={['#F0F7F4', '#FAFAF8', '#FAFAF8']}
        style={StyleSheet.absoluteFill}
      />

      <View style={styles.content}>
        <Animated.View style={[styles.logoArea, logoStyle]}>
          <View style={styles.logoCircle}>
            <SnacksterLogo size={56} />
          </View>
          <Text style={styles.appName}>Snackster</Text>
        </Animated.View>

        <Animated.View style={[styles.taglineWrap, taglineStyle]}>
          <Text style={styles.tagline}>
            Understand your eating,{'\n'}one bite at a time.
          </Text>
        </Animated.View>

        <Animated.View style={[styles.btnWrap, btnStyle]}>
          <Button
            title="Get Started"
            onPress={() => navigation.replace('Onboarding')}
            style={styles.btn}
          />
        </Animated.View>
      </View>

      {/* Decorative circles */}
      <View style={styles.circle1} />
      <View style={styles.circle2} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
    overflow: 'hidden',
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.xl,
    gap: 28,
  },
  logoArea: {
    alignItems: 'center',
    gap: 16,
  },
  logoCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 24,
    elevation: 8,
  },
  appName: {
    fontFamily: 'DMSerifDisplay_400Regular',
    fontSize: 40,
    color: Colors.primary,
    letterSpacing: 0.5,
  },
  taglineWrap: {
    alignItems: 'center',
  },
  tagline: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 18,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 27,
  },
  btnWrap: {
    width: '100%',
    marginTop: 12,
  },
  btn: {
    width: '100%',
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 6,
  },
  circle1: {
    position: 'absolute',
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: Colors.primaryPale,
    top: -80,
    right: -80,
    opacity: 0.5,
  },
  circle2: {
    position: 'absolute',
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: Colors.accentLight,
    bottom: -60,
    left: -60,
    opacity: 0.2,
  },
});
