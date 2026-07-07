import { useFocusEffect, useRouter } from 'expo-router'
import { useCallback, useState } from 'react'
import { FlatList, RefreshControl, Text, View } from 'react-native'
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
            <View key={i} className="w-[47%]">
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
          descricao="Confira sua conexão e puxe para atualizar."
          acao={<Button titulo="Tentar de novo" variante="outline" onPress={() => void aoAtualizar()} />}
        />
      ) : (
        <FlatList
          data={anuncios}
          keyExtractor={(item) => item.id}
          numColumns={2}
          columnWrapperClassName="gap-3 px-4"
          contentContainerClassName="gap-3 py-4 pb-8 flex-grow"
          refreshControl={
            <RefreshControl
              refreshing={atualizando}
              onRefresh={() => void aoAtualizar()}
              tintColor={cores.verdeEscuro}
              colors={[cores.verdeEscuro]}
            />
          }
          ListHeaderComponent={
            anuncios.length > 0 ? (
              <View className="px-4 pb-1">
                <Text className="text-lg font-bold text-ink">
                  Sobras em {cidade}/{estado}
                </Text>
                <Text className="mt-0.5 text-xs text-muted">
                  {anuncios.length}{' '}
                  {anuncios.length === 1 ? 'anúncio disponível' : 'anúncios disponíveis'}
                </Text>
              </View>
            ) : null
          }
          ListEmptyComponent={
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
          }
          renderItem={({ item }) => (
            <View className="max-w-[48%] flex-1">
              <AnuncioCard
                anuncio={item}
                onPress={() => router.push(`/(app)/marketplace/${item.id}`)}
              />
            </View>
          )}
        />
      )}
    </View>
  )
}
