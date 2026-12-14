import { config } from '@tamagui/config/v3'
import { createTamagui } from '@tamagui/core'
import { palette } from './src/theme/palette'

// Map the UTrain palette onto Tamagui's light theme so any Tamagui component
// that reads $background / $color / $borderColor follows it.
const appConfig = createTamagui({
  ...config,
  themes: {
    ...config.themes,
    light: {
      ...config.themes.light,
      background: palette.canvas,
      backgroundHover: palette.canvas,
      backgroundPress: palette.canvas,
      backgroundFocus: palette.canvas,
      color: palette.ink,
      colorHover: palette.ink,
      colorPress: palette.ink,
      colorFocus: palette.ink,
      borderColor: palette.line,
      placeholderColor: palette.inkMuted,
    },
  },
})

export default appConfig

export type Conf = typeof appConfig

declare module 'tamagui' {
  interface TamaguiCustomConfig extends Conf {}
}
