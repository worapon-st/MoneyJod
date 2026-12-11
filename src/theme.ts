// MoneyJod palette: lime #CEF62E, ink #201F1F, white, mint #30E48D, sky #61A4F4.
// Keep in step with the CSS variables in global.css (Tailwind classes) — these are for
// places that need a raw colour (SVG, icons, navigation theme).
import { colorScheme } from 'nativewind';

const light = {
  ink: '#201F1F',
  inkSoft: '#2E2D2D',
  inkLine: '#3A3939',
  onInk: '#FFFFFF',
  onInkMuted: '#9C9C98',
  lime: '#CEF62E',
  limeSoft: '#F1FCC6',
  mint: '#30E48D',
  sky: '#61A4F4',
  skySoft: '#E3EFFD',
  sheet: '#FFFFFF',
  bg: '#F2F2F0',
  track: '#E6E6E3',
  text: '#201F1F',
  muted: '#8A8A86',
  faint: '#C4C4C0',
  border: '#E4E4E0',
  income: '#14A865',
  incomeSoft: '#DDF8EA',
  expense: '#EF4F4F',
  expenseSoft: '#FDE7E7',
  warning: '#F59E0B',
};

// Dark: near-black ground, lifted cards. `ink` stays the "strong surface" (hero cards, selected
// chips, the tab thumb) and the colour drawn on lime/mint; foreground text and icons use `text`.
const dark: typeof light = {
  ink: '#3A3A37',
  inkSoft: '#4A4A46',
  inkLine: '#55554F',
  onInk: '#FFFFFF',
  onInkMuted: '#B8B8B2',
  lime: '#CEF62E',
  limeSoft: '#323B12',
  mint: '#30E48D',
  sky: '#61A4F4',
  skySoft: '#1B2A3D',
  sheet: '#1E1E1D',
  bg: '#121212',
  track: '#2C2C2A',
  text: '#F2F2F0',
  muted: '#9A9A95',
  faint: '#5C5C58',
  border: '#2E2E2C',
  income: '#2BD47F',
  incomeSoft: '#133826',
  expense: '#FF6B6B',
  expenseSoft: '#3D1C1C',
  warning: '#F59E0B',
};

export type ThemeMode = 'light' | 'dark';

/**
 * The live palette. Components read it while rendering, so switching theme swaps the values in
 * place and the app re-renders from the top (see App.tsx).
 */
export const colors = { ...light };

/** On-lime / on-mint text and icons: always dark, in both themes. */
export const onAccent = light.ink;

export function applyTheme(mode: ThemeMode) {
  Object.assign(colors, mode === 'dark' ? dark : light);
  colorScheme.set(mode); // NativeWind classes (global.css .dark:root)
}

// Never follow the phone's dark setting; the app's own Theme setting decides (applied in App.tsx).
colorScheme.set('light');

export const radius = { sheet: 32, card: 28, md: 18, sm: 12, pill: 999 };
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };
export const touch = 44;

export const font = {
  regular: 'Prompt_400Regular',
  medium: 'Prompt_500Medium',
  semibold: 'Prompt_600SemiBold',
  bold: 'Prompt_700Bold',
};
