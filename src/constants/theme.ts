// Velora design tokens — taken from the website (frontend/src/styles/global.css) so the app feels like the same brand.
export const colors = {
  rubyNoir: '#650B2C',
  burgundy: '#370719',
  berry: '#A90D4D',
  ruby: '#E62969',
  blush: '#F5DADD',
  mist: '#FBEFF0',
  ivory: '#FFFAF7',
  sand: '#F4ECE6',
  gold: '#C9A46A',
  ink: '#21151A',
  roseGray: '#6F5A61',
  white: '#FFFFFF',
  line: 'rgba(55,7,25,0.12)',
  lineSoft: 'rgba(55,7,25,0.07)',
  success: '#2F6B4F',
  successBg: '#E6F1EA',
  danger: '#B3261E',
  dangerBg: '#FBE9E7',
  overlay: 'rgba(33,21,26,0.5)',
} as const;

export const fonts = {
  serif: 'CormorantGaramond_500Medium',
  serifRegular: 'CormorantGaramond_400Regular',
  serifSemi: 'CormorantGaramond_600SemiBold',
  serifItalic: 'CormorantGaramond_500Medium_Italic',
  sans: 'Inter_400Regular',
  sansLight: 'Inter_300Light',
  sansMedium: 'Inter_500Medium',
  sansSemi: 'Inter_600SemiBold',
  script: 'PinyonScript_400Regular',
} as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, huge: 48 } as const;
export const radius = { sm: 2, md: 6, lg: 12, pill: 999 } as const;
export const PAGE_PADDING = 20;

export const shadow = {
  card: { shadowColor: '#370719', shadowOpacity: 0.08, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 3 },
  lift: { shadowColor: '#370719', shadowOpacity: 0.16, shadowRadius: 22, shadowOffset: { width: 0, height: 10 }, elevation: 8 },
} as const;
