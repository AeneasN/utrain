/**
 * UTrain palette: 60-30-10.
 *
 *  60  canvas   #85CED1  every screen, sheet and bar background
 *  30  surface  #D18885  content you read: exercise cards, program cards, the tab bar
 *  10  accent   #FFFFFF  where you act or what is selected: primary buttons, inputs,
 *                        selected chips, the active tab
 *
 * Text never uses the three brand colors; it uses ink tones derived from them.
 * Contrast (WCAG 2.x), verified:
 *  ink        #0B2426  on canvas 9.07, on surface 5.85, on accent 16.22
 *  inkMuted   #1F4749  on canvas 5.71, on accent 10.22  (canvas-tinted secondary text)
 *  inkOnRose  #43201F  on surface 5.17                   (surface-tinted secondary text)
 *  danger     #6B1414  on canvas 6.77, on accent 12.1
 * White text is never placed on canvas (1.79) or surface (2.77).
 */
export const palette = {
  canvas: '#85CED1',
  surface: '#D18885',
  accent: '#FFFFFF',

  ink: '#0B2426',
  inkMuted: '#1F4749',
  inkOnSurface: '#43201F',
  danger: '#6B1414',

  /** Hairlines and outlines on canvas. */
  line: 'rgba(11, 36, 38, 0.22)',
  /** Outline for secondary buttons: ink, strong enough for 3:1 non-text contrast. */
  outline: '#1F4749',
  /** Behind sheets and dialogs. */
  scrim: 'rgba(11, 36, 38, 0.45)',
  /** Pressed-state veil over any fill. */
  pressed: 'rgba(11, 36, 38, 0.08)',
} as const;

export const radius = {
  sm: 10,
  md: 14,
  lg: 20,
  pill: 999,
} as const;

export const space = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

/** Type roles (sizes in pt/sp; RN scales them with the OS text-size setting). */
export const type = {
  display: { fontSize: 34, lineHeight: 40, fontWeight: '800' as const, letterSpacing: -0.6 },
  title: { fontSize: 24, lineHeight: 30, fontWeight: '700' as const, letterSpacing: -0.3 },
  headline: { fontSize: 17, lineHeight: 22, fontWeight: '700' as const },
  body: { fontSize: 16, lineHeight: 22, fontWeight: '400' as const },
  label: { fontSize: 15, lineHeight: 20, fontWeight: '600' as const },
  caption: { fontSize: 13, lineHeight: 18, fontWeight: '500' as const },
  /** Numbers that must line up (sets × reps, loads). */
  metric: { fontSize: 17, lineHeight: 22, fontWeight: '700' as const, fontVariant: ['tabular-nums' as const] },
} as const;

/** Soft, offset shadow for raised elements (primary buttons, sheets). */
export const raised = {
  shadowColor: '#0B2426',
  shadowOffset: { width: 0, height: 4 },
  shadowOpacity: 0.16,
  shadowRadius: 10,
  elevation: 4,
} as const;
