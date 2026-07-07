import { Text, View } from 'react-native'

type Tom = 'verde' | 'cinza' | 'laranja'

const estiloContainer: Record<Tom, string> = {
  verde: 'bg-emerald-100',
  cinza: 'bg-stone-200',
  laranja: 'bg-orange-100',
}

const estiloTexto: Record<Tom, string> = {
  verde: 'text-emerald-800',
  cinza: 'text-stone-600',
  laranja: 'text-orange-700',
}

export function Badge({ texto, tom }: { texto: string; tom: Tom }) {
  return (
    <View className={`self-start rounded-full px-2.5 py-1 ${estiloContainer[tom]}`}>
      <Text className={`text-xs font-semibold ${estiloTexto[tom]}`}>{texto}</Text>
    </View>
  )
}
