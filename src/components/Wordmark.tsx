import React from 'react';
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { colors, fonts } from '../constants/theme';
import { Text } from './Text';

/** The website's VELORA wordmark: the "O" is replaced by a four-point sparkle. */
export function Wordmark({ size = 34, color = colors.burgundy, spark = colors.gold, spacing = 0.28 }: { size?: number; color?: string; spark?: string; spacing?: number }) {
  const common = { fontFamily: fonts.serif, fontSize: size, lineHeight: size * 1.15, color, letterSpacing: size * spacing } as const;
  const s = size * 0.62;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center' }} accessible accessibilityRole="header" accessibilityLabel="Velora">
      <Text style={common}>VEL</Text>
      <View style={{ width: s, height: s, marginRight: size * spacing, alignItems: 'center', justifyContent: 'center' }}>
        <Svg width={s} height={s} viewBox="0 0 24 24">
          <Path d="M12 0 C12.8 7.2 16.8 11.2 24 12 C16.8 12.8 12.8 16.8 12 24 C11.2 16.8 7.2 12.8 0 12 C7.2 11.2 11.2 7.2 12 0 Z" fill={spark} />
        </Svg>
      </View>
      <Text style={common}>RA</Text>
    </View>
  );
}
