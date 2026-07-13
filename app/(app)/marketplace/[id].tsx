import { Feather, MaterialCommunityIcons } from '@expo/vector-icons'
import { Image } from 'expo-image'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { useEffect, useState } from 'react'
import {
  Alert,
  Linking,
  Pressable,
  ScrollView,
  Text,
  View,
  useWindowDimensions,
} from 'react-native'
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context'
import { EmptyState } from '@/components/EmptyState'
import { Avatar } from '@/components/ui/Avatar'
import { Button } from '@/components/ui/Button'
import { Skeleton } from '@/components/ui/Skeleton'
import { sombraCard } from '@/components/ui/sombra'
import { useUnidade } from '@/contexts/UnidadeContext'
import {
  SELECT_ANUNCIO_COM_VENDEDOR,
  formatarPreco,
  linkWhatsApp,
  tempoRelativo,
  type AnuncioComVendedor,
} from '@/lib/anuncios'
import { getWhatsAppDaEmpresa } from '@/lib/empresas'
import { supabase } from '@/lib/supabase'
import { cores } from '@/lib/theme'
import { formatarDimensoesDestaque } from '@/lib/unidade'

/**
 * Detalhe do anúncio, layout estilo e-commerce (Mercado Livre):
 * carrossel → título com marca → dimensões em destaque → preço grande →
 * card do vendedor com local de retirada → CTA de WhatsApp → descrição.
 */
export default function AnuncioDetalheScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const router = useRouter()
  const { unidade } = useUnidade()
  const { width } = useWindowDimensions()
  const insets = useSafeAreaInsets()
  const [anuncio, setAnuncio] = useState<AnuncioComVendedor | null>(null)
  const [whatsappEmpresa, setWhatsappEmpresa] = useState<string | null>(null)
  const [carregando, setCarregando] = useState(true)
  const [fotoAtual, setFotoAtual] = useState(0)

  useEffect(() => {
    let cancelado = false
    async function carregar() {
      const { data, error } = await supabase
        .from('anuncios')
        .select(SELECT_ANUNCIO_COM_VENDEDOR)
        .eq('id', id)
        .single()

      if (cancelado) return
      if (error) {
        console.error('[ANUNCIO] Erro ao carregar detalhe:', error)
        setAnuncio(null)
      } else {
        const carregado = data as unknown as AnuncioComVendedor
        setAnuncio(carregado)
        // O número NÃO vem no payload do anúncio — só via a função única
        // (que vira RPC com trava de contatos na Fase 3, sem tocar aqui).
        const numero = await getWhatsAppDaEmpresa(carregado.empresa_id)
        if (cancelado) return
        setWhatsappEmpresa(numero)
      }
      setCarregando(false)
    }
    void carregar()
    return () => {
      cancelado = true
    }
  }, [id])

  function abrirWhatsApp() {
    if (!anuncio || !whatsappEmpresa) return
    const url = linkWhatsApp(whatsappEmpresa, anuncio)
    Linking.openURL(url).catch(() => {
      Alert.alert('WhatsApp indisponível', 'Não foi possível abrir o WhatsApp neste aparelho.')
    })
  }

  if (carregando) {
    return (
      <SafeAreaView className="flex-1 bg-cream">
        <View className="p-4">
          <Skeleton className="aspect-square w-full rounded-xl" />
          <Skeleton className="mt-4 h-7 w-2/3" />
          <Skeleton className="mt-3 h-5 w-1/2" />
          <Skeleton className="mt-6 h-32 w-full rounded-xl" />
        </View>
      </SafeAreaView>
    )
  }

  if (!anuncio) {
    return (
      <SafeAreaView className="flex-1 bg-cream">
        <EmptyState
          icone="alert-circle"
          titulo="Anúncio não encontrado"
          descricao="Ele pode ter sido vendido ou removido."
          acao={<Button titulo="Voltar" variante="outline" onPress={() => router.back()} />}
        />
      </SafeAreaView>
    )
  }

  const fotos = anuncio.imagens
  const vendedor = anuncio.vendedor
  const empresaDoAnuncio = anuncio.empresa
  const titulo = `${anuncio.categoria} ${anuncio.nome_cor}${anuncio.marca ? ` - ${anuncio.marca}` : ''}`

  return (
    <View className="flex-1 bg-cream">
      <ScrollView contentContainerClassName="pb-32">
        {/* Carrossel de fotos com indicador de paginação e voltar sobrepostos */}
        <View>
          {fotos.length > 0 ? (
            <ScrollView
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              onMomentumScrollEnd={(e) =>
                setFotoAtual(Math.round(e.nativeEvent.contentOffset.x / width))
              }
            >
              {fotos.map((url) => (
                <Image
                  key={url}
                  source={{ uri: url }}
                  style={{ width, aspectRatio: 1 }}
                  contentFit="cover"
                />
              ))}
            </ScrollView>
          ) : (
            <View style={{ width, aspectRatio: 1 }} className="items-center justify-center bg-brand">
              <MaterialCommunityIcons name="texture-box" size={72} color={cores.creme} />
            </View>
          )}

          {fotos.length > 1 ? (
            <View className="absolute bottom-3 right-3 rounded-full bg-black/50 px-2.5 py-1">
              <Text className="text-xs font-semibold text-white">
                {fotoAtual + 1}/{fotos.length}
              </Text>
            </View>
          ) : null}

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Voltar"
            onPress={() => router.back()}
            style={{ top: insets.top + 8 }}
            className="absolute left-4 h-11 w-11 items-center justify-center rounded-full bg-black/40 active:bg-black/60"
          >
            <Feather name="arrow-left" size={22} color="#FFFFFF" />
          </Pressable>
        </View>

        <View className="gap-4 p-4">
          {/* Bloco de título */}
          <View>
            <Text className="text-xs font-medium uppercase tracking-wide text-brand-action">
              1 unidade disponível
            </Text>
            <Text className="mt-1 text-xl font-extrabold leading-6 text-ink">{titulo}</Text>
            <Text className="mt-2 text-base font-semibold text-ink">
              {formatarDimensoesDestaque(anuncio, unidade)}
            </Text>
            <Text className="mt-1 text-xs text-muted">
              publicado {tempoRelativo(anuncio.created_at)}
            </Text>
          </View>

          {/* Preço em destaque */}
          <Text className="text-3xl font-extrabold text-brand">{formatarPreco(anuncio.preco)}</Text>

          {/* Card do vendedor com local de retirada */}
          {vendedor ? (
            <View className="flex-row items-center gap-3 rounded-xl bg-white p-4" style={sombraCard}>
              <Avatar nome={vendedor.nome} fotoUrl={vendedor.foto_url} tamanho={48} />
              <View className="flex-1">
                <Text className="text-base font-semibold text-ink">
                  {vendedor.nome ?? 'Marceneiro'}
                </Text>
                {vendedor.empresa ? (
                  <Text className="text-sm text-muted">{vendedor.empresa}</Text>
                ) : null}
                <View className="mt-0.5 flex-row items-center gap-1">
                  <Feather name="map-pin" size={12} color={cores.textoSecundario} />
                  <Text className="text-sm text-muted">
                    Retirada em {empresaDoAnuncio?.cidade ?? vendedor.cidade}/
                    {empresaDoAnuncio?.estado ?? vendedor.estado}
                  </Text>
                </View>
              </View>
            </View>
          ) : null}

          {/* Descrição */}
          {anuncio.descricao ? (
            <View className="rounded-xl bg-white p-4" style={sombraCard}>
              <Text className="mb-1 text-sm font-semibold text-ink">Descrição</Text>
              <Text className="text-sm leading-5 text-muted">{anuncio.descricao}</Text>
            </View>
          ) : null}
        </View>
      </ScrollView>

      {/* CTA fixo no rodapé */}
      <View
        style={{ paddingBottom: Math.max(insets.bottom, 12) }}
        className="absolute bottom-0 w-full border-t border-stone-200 bg-white px-4 pt-3"
      >
        {whatsappEmpresa ? (
          <Button
            titulo="Falar no WhatsApp"
            icone={<MaterialCommunityIcons name="whatsapp" size={22} color="#FFFFFF" />}
            onPress={abrirWhatsApp}
          />
        ) : (
          <Text className="py-3 text-center text-sm text-muted">
            Este vendedor ainda não cadastrou WhatsApp.
          </Text>
        )}
      </View>
    </View>
  )
}
