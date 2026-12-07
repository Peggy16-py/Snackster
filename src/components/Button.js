import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import PressableScale from './PressableScale';
import { Colors, Typography, Radius, Spacing } from '../theme';

export default function Button({
  title,
  onPress,
  variant = 'primary', // 'primary' | 'secondary' | 'ghost'
  size = 'large', // 'large' | 'medium' | 'small'
  disabled = false,
  icon,
  style,
}) {
  const isDisabled = disabled;

  return (
    <PressableScale
      onPress={onPress}
      disabled={isDisabled}
      style={[
        styles.base,
        styles[variant],
        styles[size],
        isDisabled && styles.disabled,
        style,
      ]}
    >
      {icon && <View style={styles.icon}>{icon}</View>}
      <Text
        style={[
          styles.text,
          styles[`text_${variant}`],
          styles[`text_${size}`],
          isDisabled && styles.textDisabled,
        ]}
      >
        {title}
      </Text>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.full,
  },
  icon: { marginRight: Spacing.sm },

  // Variants
  primary: { backgroundColor: Colors.primary },
  secondary: {
    backgroundColor: Colors.primaryPale,
    borderWidth: 0,
  },
  ghost: {
    backgroundColor: 'transparent',
    borderWidth: 1.5,
    borderColor: Colors.primary,
  },
  accent: { backgroundColor: Colors.accent },

  // Sizes
  large: { paddingVertical: 17, paddingHorizontal: Spacing.xxl },
  medium: { paddingVertical: 13, paddingHorizontal: Spacing.xl },
  small: { paddingVertical: 9, paddingHorizontal: Spacing.lg },

  // Disabled
  disabled: { opacity: 0.4 },

  // Text
  text: { fontFamily: 'DMSans_600SemiBold' },
  text_primary: { color: Colors.white },
  text_secondary: { color: Colors.primary },
  text_ghost: { color: Colors.primary },
  text_accent: { color: Colors.white },
  text_large: { fontSize: 16 },
  text_medium: { fontSize: 15 },
  text_small: { fontSize: 13 },
  textDisabled: { opacity: 0.7 },
});
