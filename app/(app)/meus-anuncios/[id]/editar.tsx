import { Feather } from '@expo/vector-icons'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { useEffect, useState } from 'react'
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { AnuncioForm } from '@/components/AnuncioForm'
import { EmptyState } from '@/components/EmptyState'
import { Button } from '@/components/ui/Button'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { Skeleton } from '@/components/ui/Skeleton'
import { SELECT_ANUNCIO, type Anuncio } from '@/lib/anuncios'
import { removerFotosDoStorage } from '@/lib/imagens'
import { supabase } from '@/lib/supabase'
import { cores } from '@/lib/theme'

export default function EditarAnuncioScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const router = useRouter()
  const [anuncio, setAnuncio] = useState<Anuncio | null>(null)
  const [carregando, setCarregando] = useState(true)
  const [excluindo, setExcluindo] = useState(false)
  const [confirmandoExclusao, setConfirmandoExclusao] = useState(false)

  useEffect(() => {
    let cancelado = false
    async function carregar() {
      const { data, error } = await supabase
        .from('anuncios')
        .select(SELECT_ANUNCIO)
        .eq('id', id)
        .single()

      if (cancelado) return
      if (error) {
        console.error('[EDITAR-ANUNCIO] Erro ao carregar:', error)
        setAnuncio(null)
      } else {
        setAnuncio(data as Anuncio)
      }
      setCarregando(false)
    }
    void carregar()
    return () => {
      cancelado = true
    }
  }, [id])

  async function excluir() {
    if (!anuncio) return
    setExcluindo(true)
    const { error } = await supabase.from('anuncios').delete().eq('id', anuncio.id)
    if (error) {
      setExcluindo(false)
      console.error('[EDITAR-ANUNCIO] Erro ao excluir:', error)
      Alert.alert('Erro', 'Não foi possível excluir o anúncio. Tente novamente.')
      return
    }
    // As fotos saem do bucket depois do delete da linha — se falhar, vira
    // arquivo órfão no Storage, sem impacto pro usuário.
    await removerFotosDoStorage(anuncio.imagens)
    router.replace('/(app)/meus-anuncios')
  }

  return (
    <View className="flex-1 bg-cream">
      <SafeAreaView edges={['top']} className="bg-brand">
        <View className="flex-row items-center gap-2 px-2 pb-3 pt-2">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Voltar"
            onPress={() =>
              router.canGoBack() ? router.back() : router.replace('/(app)/meus-anuncios')
            }
            className="h-11 w-11 items-center justify-center rounded-full active:bg-emerald-950"
          >
            <Feather name="arrow-left" size={22} color={cores.creme} />
          </Pressable>
          <Text className="text-xl font-extrabold text-cream">Editar anúncio</Text>
        </View>
      </SafeAreaView>

      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {carregando ? (
          <View className="gap-4 p-4">
            <Skeleton className="h-24 w-full rounded-xl" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </View>
        ) : !anuncio ? (
          <EmptyState
            icone="alert-circle"
            titulo="Anúncio não encontrado"
            descricao="Ele pode ter sido removido."
            acao={<Button titulo="Voltar" variante="outline" onPress={() => router.back()} />}
          />
        ) : (
          <ScrollView contentContainerClassName="p-4 pb-12" keyboardShouldPersistTaps="handled">
            <AnuncioForm anuncio={anuncio} onSalvo={() => router.replace('/(app)/meus-anuncios')} />
            <View className="mt-6 border-t border-stone-200 pt-6">
              <Button
                titulo="Excluir anúncio"
                variante="destructive"
                loading={excluindo}
                icone={<Feather name="trash-2" size={18} color="#FFFFFF" />}
                onPress={() => setConfirmandoExclusao(true)}
              />
            </View>
          </ScrollView>
        )}
      </KeyboardAvoidingView>

      <ConfirmDialog
        visivel={confirmandoExclusao}
        titulo="Excluir anúncio"
        mensagem={`Tem certeza que quer excluir "${anuncio?.nome_cor}"? Essa ação não tem volta.`}
        textoConfirmar="Excluir"
        destrutivo
        loading={excluindo}
        onConfirmar={() => void excluir()}
        onCancelar={() => setConfirmandoExclusao(false)}
      />
    </View>
  )
}
