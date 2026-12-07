import Svg, { Path } from 'react-native-svg';
import { Colors } from '../theme';

export default function SnacksterLogo({ size = 72 }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 72 72" fill="none">
      {/* Leaf */}
      <Path
        d="M36 8 C20 8 10 22 12 38 C14 54 28 60 36 60 C44 60 58 54 60 38 C62 22 52 8 36 8Z"
        fill={Colors.primaryPale}
        opacity={0.8}
      />
      <Path
        d="M36 8 C36 8 30 24 36 44 C42 24 36 8 36 8Z"
        fill={Colors.primaryLight}
        opacity={0.6}
      />
      {/* Fork */}
      <Path
        d="M30 18 L30 26 M34 18 L34 26 M38 18 L38 26 M30 26 Q34 30 34 36 L34 54"
        stroke={Colors.primary}
        strokeWidth={2.5}
        strokeLinecap="round"
        fill="none"
      />
    </Svg>
  );
}
