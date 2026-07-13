import { Feather } from '@expo/vector-icons'
import { useFocusEffect, useRouter } from 'expo-router'
import { useCallback, useState } from 'react'
import { Alert, FlatList, RefreshControl, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { EmptyState } from '@/components/EmptyState'
import { MeuAnuncioCard } from '@/components/MeuAnuncioCard'
import { Button } from '@/components/ui/Button'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { Skeleton } from '@/components/ui/Skeleton'
import { useAuth } from '@/contexts/AuthContext'
import { SELECT_ANUNCIO, type Anuncio } from '@/lib/anuncios'
import { supabase } from '@/lib/supabase'
import { cores } from '@/lib/theme'

/** Lista dos anúncios da EMPRESA do usuário, com ação rápida de vendido. */
export default function MeusAnunciosScreen() {
  const { empresa } = useAuth()
  const router = useRouter()
  const [anuncios, setAnuncios] = useState<Anuncio[] | null>(null)
  const [atualizando, setAtualizando] = useState(false)
  const [confirmando, setConfirmando] = useState<Anuncio | null>(null)
  const [marcandoVendido, setMarcandoVendido] = useState(false)

  const carregar = useCallback(async () => {
    if (!empresa) return
    // Filtra pela empresa, não pelo user_id: com funcionários, todos os
    // membros veem (e gerenciam) os anúncios da marcenaria.
    const { data, error } = await supabase
      .from('anuncios')
      .select(SELECT_ANUNCIO)
      .eq('empresa_id', empresa.id)
      .order('created_at', { ascending: false })

    if (error) {
      console.error('[MEUS-ANUNCIOS] Erro ao listar:', error)
      setAnuncios([])
      return
    }
    setAnuncios((data ?? []) as Anuncio[])
  }, [empresa])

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

  async function marcarVendido() {
    if (!confirmando) return
    setMarcandoVendido(true)
    const { error } = await supabase
      .from('anuncios')
      .update({ status: 'vendido' })
      .eq('id', confirmando.id)
    setMarcandoVendido(false)

    if (error) {
      console.error('[MEUS-ANUNCIOS] Erro ao marcar vendido:', error)
      Alert.alert('Erro', 'Não foi possível atualizar o anúncio. Tente novamente.')
      return
    }
    setAnuncios(
      (atuais) =>
        atuais?.map((a) => (a.id === confirmando.id ? { ...a, status: 'vendido' as const } : a)) ?? null
    )
    setConfirmando(null)
  }

  return (
    <View className="flex-1 bg-cream">
      <SafeAreaView edges={['top']} className="bg-brand">
        <View className="flex-row items-center justify-between px-4 pb-3 pt-2">
          <Text className="text-xl font-extrabold text-cream">Meus Anúncios</Text>
          <Button
            titulo="Novo anúncio"
            icone={<Feather name="plus" size={18} color="#FFFFFF" />}
            className="min-h-11 px-4"
            onPress={() => router.push('/(app)/anunciar')}
          />
        </View>
      </SafeAreaView>

      {anuncios === null ? (
        <View className="gap-3 p-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28 w-full rounded-xl" />
          ))}
        </View>
      ) : (
        <FlatList
          data={anuncios}
          keyExtractor={(item) => item.id}
          contentContainerClassName="gap-3 p-4 pb-8 flex-grow"
          refreshControl={
            <RefreshControl
              refreshing={atualizando}
              onRefresh={() => void aoAtualizar()}
              tintColor={cores.verdeEscuro}
              colors={[cores.verdeEscuro]}
            />
          }
          ListEmptyComponent={
            <EmptyState
              icone="tag"
              titulo="Você ainda não anunciou nada"
              descricao="Aquela sobra parada no canto da marcenaria pode virar dinheiro. Anuncie em menos de um minuto."
              acao={<Button titulo="Anunciar sobra" onPress={() => router.push('/(app)/anunciar')} />}
            />
          }
          renderItem={({ item }) => (
            <MeuAnuncioCard
              anuncio={item}
              onPress={() => router.push(`/(app)/meus-anuncios/${item.id}`)}
              onMarcarVendido={() => setConfirmando(item)}
            />
          )}
        />
      )}

      <ConfirmDialog
        visivel={!!confirmando}
        titulo="Marcar como vendido"
        mensagem={`Confirma que a sobra "${confirmando?.nome_cor}" foi vendida? Ela sai do marketplace.`}
        textoConfirmar="Marcar vendido"
        loading={marcandoVendido}
        onConfirmar={() => void marcarVendido()}
        onCancelar={() => setConfirmando(null)}
      />
    </View>
  )
}
