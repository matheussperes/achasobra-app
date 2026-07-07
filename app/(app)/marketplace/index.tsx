import { useFocusEffect, useRouter } from 'expo-router'
import { useCallback, useState } from 'react'
import { RefreshControl, ScrollView, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { AnuncioCard } from '@/components/AnuncioCard'
import { CitySelector } from '@/components/CitySelector'
import { EmptyState } from '@/components/EmptyState'
import { Button } from '@/components/ui/Button'
import { Skeleton } from '@/components/ui/Skeleton'
import { useCityFilter } from '@/contexts/CityFilterContext'
import { SELECT_ANUNCIO, type Anuncio } from '@/lib/anuncios'
import { supabase } from '@/lib/supabase'
import { cores } from '@/lib/theme'

/**
 * Marketplace — sobras disponíveis na cidade do filtro global.
 * Anúncios expirados (expira_em <= agora) nunca aparecem, mesmo com
 * status 'disponivel' (camada 1 do anti-fantasma).
 *
 * Grid responsivo (universal): 2 colunas no mobile, 3 no md, 4 no lg —
 * via flex-wrap + larguras percentuais do NativeWind.
 */
export default function MarketplaceScreen() {
  const { cidade, estado } = useCityFilter()
  const router = useRouter()
  const [anuncios, setAnuncios] = useState<Anuncio[] | null>(null)
  const [erro, setErro] = useState(false)
  const [atualizando, setAtualizando] = useState(false)

  const carregar = useCallback(async () => {
    const { data, error } = await supabase
      .from('anuncios')
      .select(SELECT_ANUNCIO)
      .eq('status', 'disponivel')
      .eq('cidade', cidade)
      .eq('estado', estado)
      .gt('expira_em', new Date().toISOString())
      .order('created_at', { ascending: false })

    if (error) {
      console.error('[MARKETPLACE] Erro ao listar anúncios:', error)
      setErro(true)
      setAnuncios([])
      return
    }
    setErro(false)
    setAnuncios((data ?? []) as Anuncio[])
  }, [cidade, estado])

  useFocusEffect(
    useCallback(() => {
      void carregar()
    }, [carregar])
  )

  async function aoAtualizar() {
    setAtualizando(true)
    await carregar()
    setAtualizando(false)
  }

  return (
    <View className="flex-1 bg-cream">
      <SafeAreaView edges={['top']} className="bg-brand">
        <View className="px-4 pb-3 pt-2">
          <Text className="text-xl font-extrabold text-cream">AchaSobra</Text>
          <CitySelector />
        </View>
      </SafeAreaView>

      {anuncios === null ? (
        <View className="flex-row flex-wrap gap-3 p-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <View key={i} className="w-[48%] md:w-[31%] lg:w-[23%]">
              <Skeleton className="aspect-square w-full rounded-xl" />
              <Skeleton className="mt-2 h-4 w-3/4" />
              <Skeleton className="mt-1.5 h-4 w-1/2" />
            </View>
          ))}
        </View>
      ) : erro ? (
        <EmptyState
          icone="wifi-off"
          titulo="Não deu para carregar"
          descricao="Confira sua conexão e tente de novo."
          acao={<Button titulo="Tentar de novo" variante="outline" onPress={() => void aoAtualizar()} />}
        />
      ) : anuncios.length === 0 ? (
        <ScrollView
          contentContainerClassName="flex-grow"
          refreshControl={
            <RefreshControl
              refreshing={atualizando}
              onRefresh={() => void aoAtualizar()}
              tintColor={cores.verdeEscuro}
              colors={[cores.verdeEscuro]}
            />
          }
        >
          <EmptyState
            icone="package"
            titulo={`Nenhuma sobra em ${cidade} por enquanto`}
            descricao="Seja o primeiro a anunciar — outros marceneiros da região vão ver a sua sobra aqui."
            acao={
              <Button
                titulo="Seja o primeiro a anunciar!"
                onPress={() => router.push('/(app)/meus-anuncios/novo')}
              />
            }
          />
        </ScrollView>
      ) : (
        <ScrollView
          contentContainerClassName="py-4 pb-8"
          refreshControl={
            <RefreshControl
              refreshing={atualizando}
              onRefresh={() => void aoAtualizar()}
              tintColor={cores.verdeEscuro}
              colors={[cores.verdeEscuro]}
            />
          }
        >
          <View className="px-4 pb-3">
            <Text className="text-lg font-bold text-ink">
              Sobras em {cidade}/{estado}
            </Text>
            <Text className="mt-0.5 text-xs text-muted">
              {anuncios.length}{' '}
              {anuncios.length === 1 ? 'anúncio disponível' : 'anúncios disponíveis'}
            </Text>
          </View>
          <View className="flex-row flex-wrap gap-3 px-4">
            {anuncios.map((anuncio) => (
              <View key={anuncio.id} className="w-[48%] md:w-[31%] lg:w-[23%]">
                <AnuncioCard
                  anuncio={anuncio}
                  onPress={() => router.push(`/(app)/marketplace/${anuncio.id}`)}
                />
              </View>
            ))}
          </View>
        </ScrollView>
      )}
    </View>
  )
}
