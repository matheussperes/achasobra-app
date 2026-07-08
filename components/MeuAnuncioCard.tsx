import { MaterialCommunityIcons } from '@expo/vector-icons'
import { Image } from 'expo-image'
import { Pressable, Text, View } from 'react-native'
import { Badge } from '@/components/ui/Badge'
import { sombraCard } from '@/components/ui/sombra'
import { useUnidade } from '@/contexts/UnidadeContext'
import {
  diasAteExpirar,
  estaExpirado,
  expiraEmBreve,
  formatarPreco,
  type Anuncio,
} from '@/lib/anuncios'
import { cores } from '@/lib/theme'
import { formatarMedidasComUnidade } from '@/lib/unidade'

type MeuAnuncioCardProps = {
  anuncio: Anuncio
  onPress: () => void
  onMarcarVendido: () => void
}

function StatusBadge({ anuncio }: { anuncio: Anuncio }) {
  if (anuncio.status === 'vendido') return <Badge texto="Vendido" tom="cinza" />
  if (estaExpirado(anuncio)) return <Badge texto="Expirado" tom="cinza" />
  if (expiraEmBreve(anuncio)) {
    const dias = diasAteExpirar(anuncio)
    return <Badge texto={dias === 1 ? 'Expira em 1 dia' : `Expira em ${dias} dias`} tom="laranja" />
  }
  return <Badge texto="Disponível" tom="verde" />
}

/** Card horizontal da lista "Meus Anúncios", com ação rápida de vendido. */
export function MeuAnuncioCard({ anuncio, onPress, onMarcarVendido }: MeuAnuncioCardProps) {
  const { unidade } = useUnidade()
  const foto = anuncio.imagens[0]

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      className="overflow-hidden rounded-xl bg-white active:opacity-90"
      style={sombraCard}
    >
      <View className="flex-row">
        {foto ? (
          <Image source={{ uri: foto }} style={{ width: 104, height: 104 }} contentFit="cover" />
        ) : (
          <View className="h-[104px] w-[104px] items-center justify-center bg-brand">
            <MaterialCommunityIcons name="texture-box" size={32} color={cores.creme} />
          </View>
        )}
        <View className="flex-1 justify-center gap-1 p-3">
          <View className="flex-row items-center justify-between gap-2">
            <Text numberOfLines={1} className="flex-1 text-base font-semibold text-ink">
              {anuncio.nome_cor}
            </Text>
            <StatusBadge anuncio={anuncio} />
          </View>
          <Text numberOfLines={1} className="text-xs text-muted">
            {formatarMedidasComUnidade(anuncio, unidade)}
          </Text>
          <Text className="text-base font-bold text-brand">{formatarPreco(anuncio.preco)}</Text>
        </View>
      </View>
      {anuncio.status === 'disponivel' ? (
        <Pressable
          accessibilityRole="button"
          onPress={onMarcarVendido}
          className="min-h-12 flex-row items-center justify-center gap-2 border-t border-stone-100 active:bg-stone-50"
        >
          <MaterialCommunityIcons name="check-circle-outline" size={18} color={cores.verdeAcao} />
          <Text className="text-sm font-semibold text-brand-action">Marcar como vendido</Text>
        </Pressable>
      ) : null}
    </Pressable>
  )
}
