export const Colors = {
  primary: '#2D6A4F',
  primaryLight: '#52B788',
  primaryPale: '#D8F3DC',
  accent: '#FF8C69',
  accentLight: '#FFB499',
  background: '#FAFAF8',
  surface: '#FFFFFF',
  surfaceAlt: '#F5F5F0',
  textPrimary: '#1A1A1A',
  textSecondary: '#6B6B6B',
  textTertiary: '#A0A0A0',
  border: '#E8E8E4',
  success: '#40916C',
  warning: '#F4A261',
  error: '#E76F51',
  white: '#FFFFFF',
};

export const Typography = {
  displayLarge: { fontFamily: 'DMSerifDisplay_400Regular', fontSize: 36, lineHeight: 44, color: Colors.textPrimary },
  displayMedium: { fontFamily: 'DMSerifDisplay_400Regular', fontSize: 28, lineHeight: 36, color: Colors.textPrimary },
  displaySmall: { fontFamily: 'DMSerifDisplay_400Regular', fontSize: 22, lineHeight: 30, color: Colors.textPrimary },
  headingLarge: { fontFamily: 'DMSans_700Bold', fontSize: 20, lineHeight: 28, color: Colors.textPrimary },
  headingMedium: { fontFamily: 'DMSans_700Bold', fontSize: 17, lineHeight: 24, color: Colors.textPrimary },
  headingSmall: { fontFamily: 'DMSans_600SemiBold', fontSize: 15, lineHeight: 22, color: Colors.textPrimary },
  bodyLarge: { fontFamily: 'DMSans_400Regular', fontSize: 16, lineHeight: 24, color: Colors.textPrimary },
  bodyMedium: { fontFamily: 'DMSans_400Regular', fontSize: 14, lineHeight: 20, color: Colors.textSecondary },
  bodySmall: { fontFamily: 'DMSans_400Regular', fontSize: 12, lineHeight: 18, color: Colors.textTertiary },
  labelLarge: { fontFamily: 'DMSans_500Medium', fontSize: 15, lineHeight: 22, color: Colors.textPrimary },
  labelMedium: { fontFamily: 'DMSans_500Medium', fontSize: 13, lineHeight: 18, color: Colors.textSecondary },
  labelSmall: { fontFamily: 'DMSans_500Medium', fontSize: 11, lineHeight: 16, color: Colors.textTertiary },
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
};

export const Radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
  full: 100,
};

export const Shadow = {
  soft: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 3,
  },
  medium: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.10,
    shadowRadius: 20,
    elevation: 6,
  },
  strong: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.14,
    shadowRadius: 30,
    elevation: 10,
  },
};
