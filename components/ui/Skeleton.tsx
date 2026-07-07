import { useEffect } from 'react'
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated'

/** Bloco pulsante para estados de loading. */
export function Skeleton({ className = '' }: { className?: string }) {
  const opacidade = useSharedValue(0.5)

  useEffect(() => {
    opacidade.value = withRepeat(withTiming(1, { duration: 700 }), -1, true)
  }, [opacidade])

  const estilo = useAnimatedStyle(() => ({ opacity: opacidade.value }))

  return <Animated.View style={estilo} className={`rounded-lg bg-stone-200 ${className}`} />
}
