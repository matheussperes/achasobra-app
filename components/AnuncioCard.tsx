import { MaterialCommunityIcons } from '@expo/vector-icons'
import { Image } from 'expo-image'
import { Pressable, Text, View } from 'react-native'
import { sombraCard } from '@/components/ui/sombra'
import { useUnidade } from '@/contexts/UnidadeContext'
import { formatarPreco, tempoRelativo, type Anuncio } from '@/lib/anuncios'
import { cores } from '@/lib/theme'
import { formatarMedidasComUnidade } from '@/lib/unidade'

type AnuncioCardProps = {
  anuncio: Anuncio
  onPress: () => void
}

/** Card do grid do marketplace (2 colunas). */
export function AnuncioCard({ anuncio, onPress }: AnuncioCardProps) {
  const { unidade } = useUnidade()
  const foto = anuncio.imagens[0]

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      className="flex-1 overflow-hidden rounded-xl bg-white active:opacity-90"
      style={sombraCard}
    >
      {foto ? (
        <Image
          source={{ uri: foto }}
          style={{ width: '100%', aspectRatio: 1 }}
          contentFit="cover"
          transition={150}
        />
      ) : (
        <View className="aspect-square w-full items-center justify-center bg-brand">
          <MaterialCommunityIcons name="texture-box" size={40} color={cores.creme} />
        </View>
      )}
      <View className="gap-0.5 p-3">
        <Text numberOfLines={1} className="text-sm font-semibold text-ink">
          {anuncio.nome_cor}
        </Text>
        <Text numberOfLines={1} className="text-xs text-muted">
          {formatarMedidasComUnidade(anuncio, unidade)}
        </Text>
        <Text className="mt-1 text-base font-bold text-brand">
          {formatarPreco(anuncio.preco)}
        </Text>
        <View className="mt-0.5 flex-row items-center justify-between">
          <Text numberOfLines={1} className="flex-1 text-xs text-muted">
            {anuncio.cidade ?? ''}
          </Text>
          <Text className="text-xs text-stone-400">{tempoRelativo(anuncio.created_at)}</Text>
        </View>
      </View>
    </Pressable>
  )
}
