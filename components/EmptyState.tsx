import { Feather } from '@expo/vector-icons'
import { Text, View } from 'react-native'
import { cores } from '@/lib/theme'

type EmptyStateProps = {
  icone: keyof typeof Feather.glyphMap
  titulo: string
  descricao: string
  acao?: React.ReactNode
}

export function EmptyState({ icone, titulo, descricao, acao }: EmptyStateProps) {
  return (
    <View className="flex-1 items-center justify-center px-8 py-16">
      <View className="mb-4 h-16 w-16 items-center justify-center rounded-2xl bg-emerald-100">
        <Feather name={icone} size={30} color={cores.verdeEscuro} />
      </View>
      <Text className="text-center text-lg font-bold text-ink">{titulo}</Text>
      <Text className="mt-2 max-w-xs text-center text-sm leading-5 text-muted">{descricao}</Text>
      {acao ? <View className="mt-6 w-full max-w-xs">{acao}</View> : null}
    </View>
  )
}
