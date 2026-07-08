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
import { supabase } from '@/lib/supabase'
import { cores } from '@/lib/theme'
import { formatarMedidasComUnidade } from '@/lib/unidade'

function LinhaInfo({ rotulo, valor }: { rotulo: string; valor: string }) {
  return (
    <View className="flex-row items-center justify-between py-2.5">
      <Text className="text-sm text-muted">{rotulo}</Text>
      <Text className="text-sm font-semibold text-ink">{valor}</Text>
    </View>
  )
}

/** Detalhe do anúncio: carrossel de fotos, dados da chapa, vendedor e CTA. */
export default function AnuncioDetalheScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const router = useRouter()
  const { unidade } = useUnidade()
  const { width } = useWindowDimensions()
  const insets = useSafeAreaInsets()
  const [anuncio, setAnuncio] = useState<AnuncioComVendedor | null>(null)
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
        setAnuncio(data as unknown as AnuncioComVendedor)
      }
      setCarregando(false)
    }
    void carregar()
    return () => {
      cancelado = true
    }
  }, [id])

  function abrirWhatsApp() {
    if (!anuncio?.vendedor?.whatsapp) return
    const url = linkWhatsApp(anuncio.vendedor.whatsapp, anuncio)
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

  return (
    <View className="flex-1 bg-cream">
      <ScrollView contentContainerClassName="pb-32">
        {/* Carrossel de fotos com botão de voltar sobreposto */}
        <View>
          {fotos.length > 0 ? (
            <>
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
              {fotos.length > 1 ? (
                <View className="absolute bottom-3 w-full flex-row justify-center gap-1.5">
                  {fotos.map((url, i) => (
                    <View
                      key={url}
                      className={`h-2 rounded-full ${
                        i === fotoAtual ? 'w-5 bg-white' : 'w-2 bg-white/50'
                      }`}
                    />
                  ))}
                </View>
              ) : null}
            </>
          ) : (
            <View style={{ width, aspectRatio: 1 }} className="items-center justify-center bg-brand">
              <MaterialCommunityIcons name="texture-box" size={72} color={cores.creme} />
            </View>
          )}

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
          <View>
            <View className="flex-row items-start justify-between gap-3">
              <Text className="flex-1 text-2xl font-extrabold text-ink">{anuncio.nome_cor}</Text>
              <Text className="text-2xl font-extrabold text-brand">
                {formatarPreco(anuncio.preco)}
              </Text>
            </View>
            <Text className="mt-1 text-sm text-muted">
              {anuncio.cidade}/{anuncio.estado} · {tempoRelativo(anuncio.created_at)}
            </Text>
          </View>

          <View className="rounded-xl bg-white px-4 py-2" style={sombraCard}>
            <LinhaInfo rotulo="Categoria" valor={anuncio.categoria} />
            <View className="h-px bg-stone-100" />
            {anuncio.marca ? (
              <>
                <LinhaInfo rotulo="Marca" valor={anuncio.marca} />
                <View className="h-px bg-stone-100" />
              </>
            ) : null}
            <LinhaInfo rotulo="Dimensões" valor={formatarMedidasComUnidade(anuncio, unidade)} />
          </View>

          {anuncio.descricao ? (
            <View className="rounded-xl bg-white p-4" style={sombraCard}>
              <Text className="mb-1 text-sm font-semibold text-ink">Estado do material</Text>
              <Text className="text-sm leading-5 text-muted">{anuncio.descricao}</Text>
            </View>
          ) : null}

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
                <Text className="text-sm text-muted">
                  {vendedor.cidade}/{vendedor.estado}
                </Text>
              </View>
            </View>
          ) : null}
        </View>
      </ScrollView>

      {/* CTA fixo no rodapé */}
      <View
        style={{ paddingBottom: Math.max(insets.bottom, 12) }}
        className="absolute bottom-0 w-full border-t border-stone-200 bg-white px-4 pt-3"
      >
        {vendedor?.whatsapp ? (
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
