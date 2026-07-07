import { Stack } from 'expo-router'
import { cores } from '@/lib/theme'

export default function MeusAnunciosLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: cores.creme },
      }}
    />
  )
}
