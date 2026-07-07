import type { ViewStyle } from 'react-native'

/** Sombra suave dos cards — elevation no Android, shadow no iOS. */
export const sombraCard: ViewStyle = {
  shadowColor: '#1C1917',
  shadowOffset: { width: 0, height: 2 },
  shadowOpacity: 0.07,
  shadowRadius: 8,
  elevation: 2,
}
