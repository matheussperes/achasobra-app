import { Text, View } from 'react-native'
import { iniciaisDoNome } from '@/lib/utils'

type AvatarProps = {
  nome: string | null | undefined
  /** Diâmetro em px */
  tamanho?: number
}

/** Avatar placeholder: iniciais do usuário, fundo verde escuro, texto creme. */
export function Avatar({ nome, tamanho = 48 }: AvatarProps) {
  return (
    <View
      className="items-center justify-center rounded-full bg-brand"
      style={{ width: tamanho, height: tamanho }}
    >
      <Text className="font-bold text-cream" style={{ fontSize: tamanho * 0.38 }}>
        {iniciaisDoNome(nome)}
      </Text>
    </View>
  )
}
