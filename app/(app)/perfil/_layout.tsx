import { Stack } from 'expo-router'
import { cores } from '@/lib/theme'

export default function PerfilLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: cores.creme },
      }}
    />
  )
}
