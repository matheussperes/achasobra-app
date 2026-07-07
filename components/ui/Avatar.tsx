import { Image } from 'expo-image'
import { Text, View } from 'react-native'
import { iniciaisDoNome } from '@/lib/utils'

type AvatarProps = {
  nome: string | null | undefined
  /** URL da foto de perfil — quando presente, substitui as iniciais */
  fotoUrl?: string | null
  /** Diâmetro em px */
  tamanho?: number
}

/**
 * Avatar do usuário: foto de perfil quando existe, senão placeholder com
 * iniciais (fundo verde escuro, texto creme).
 */
export function Avatar({ nome, fotoUrl, tamanho = 48 }: AvatarProps) {
  if (fotoUrl) {
    return (
      <Image
        source={{ uri: fotoUrl }}
        style={{ width: tamanho, height: tamanho, borderRadius: tamanho / 2 }}
        contentFit="cover"
        transition={100}
      />
    )
  }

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
