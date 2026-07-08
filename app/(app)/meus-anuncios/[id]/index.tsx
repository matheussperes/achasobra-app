import { Feather, MaterialCommunityIcons } from '@expo/vector-icons'
import { Image } from 'expo-image'
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router'
import { useCallback, useState } from 'react'
import { Alert, Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native'
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context'
import { EmptyState } from '@/components/EmptyState'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { Skeleton } from '@/components/ui/Skeleton'
import { sombraCard } from '@/components/ui/sombra'
import { useUnidade } from '@/contexts/UnidadeContext'
import {
  SELECT_ANUNCIO,
  diasAteExpirar,
  estaExpirado,
  expiraEmBreve,
  formatarPreco,
  tempoRelativo,
  type Anuncio,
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

/** Detalhe de um anúncio meu: status, dados e ações (editar / vendido). */
export default function MeuAnuncioDetalheScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const router = useRouter()
  const { unidade } = useUnidade()
  const { width } = useWindowDimensions()
  const insets = useSafeAreaInsets()
  const [anuncio, setAnuncio] = useState<Anuncio | null>(null)
  const [carregando, setCarregando] = useState(true)
  const [fotoAtual, setFotoAtual] = useState(0)
  const [confirmando, setConfirmando] = useState(false)
  const [marcandoVendido, setMarcandoVendido] = useState(false)

  useFocusEffect(
    useCallback(() => {
      let cancelado = false
      async function carregar() {
        const { data, error } = await supabase
          .from('anuncios')
          .select(SELECT_ANUNCIO)
          .eq('id', id)
          .single()

        if (cancelado) return
        if (error) {
          console.error('[MEU-ANUNCIO] Erro ao carregar:', error)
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
  )

  async function marcarVendido() {
    if (!anuncio) return
    setMarcandoVendido(true)
    const { error } = await supabase
      .from('anuncios')
      .update({ status: 'vendido' })
      .eq('id', anuncio.id)
    setMarcandoVendido(false)

    if (error) {
      Alert.alert('Erro', 'Não foi possível atualizar o anúncio. Tente novamente.')
      return
    }
    setAnuncio({ ...anuncio, status: 'vendido' })
    setConfirmando(false)
  }

  if (carregando) {
    return (
      <SafeAreaView className="flex-1 bg-cream">
        <View className="p-4">
          <Skeleton className="aspect-square w-full rounded-xl" />
          <Skeleton className="mt-4 h-7 w-2/3" />
          <Skeleton className="mt-3 h-5 w-1/2" />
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
          descricao="Ele pode ter sido removido."
          acao={<Button titulo="Voltar" variante="outline" onPress={() => router.back()} />}
        />
      </SafeAreaView>
    )
  }

  const fotos = anuncio.imagens

  return (
    <View className="flex-1 bg-cream">
      <ScrollView contentContainerClassName="pb-12">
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
            <View className="mt-2 flex-row items-center gap-2">
              {anuncio.status === 'vendido' ? (
                <Badge texto="Vendido" tom="cinza" />
              ) : estaExpirado(anuncio) ? (
                <Badge texto="Expirado" tom="cinza" />
              ) : expiraEmBreve(anuncio) ? (
                <Badge texto={`Expira em ${diasAteExpirar(anuncio)} dias`} tom="laranja" />
              ) : (
                <Badge texto="Disponível" tom="verde" />
              )}
              <Text className="text-sm text-muted">
                publicado {tempoRelativo(anuncio.created_at)}
              </Text>
            </View>
          </View>

          <View className="rounded-xl bg-white px-4 py-2" style={sombraCard}>
            <LinhaInfo rotulo="Categoria" valor={anuncio.categoria} />
            <View className="h-px bg-stone-100" />
            <LinhaInfo rotulo="Dimensões" valor={formatarMedidasComUnidade(anuncio, unidade)} />
            <View className="h-px bg-stone-100" />
            <LinhaInfo rotulo="Cidade" valor={`${anuncio.cidade}/${anuncio.estado}`} />
          </View>

          <View className="gap-3">
            <Button
              titulo="Editar anúncio"
              variante="outline"
              icone={<Feather name="edit-2" size={18} color={cores.textoPrincipal} />}
              onPress={() => router.push(`/(app)/meus-anuncios/${anuncio.id}/editar`)}
            />
            {anuncio.status === 'disponivel' ? (
              <Button
                titulo="Marcar como vendido"
                icone={<MaterialCommunityIcons name="check-circle-outline" size={20} color="#FFFFFF" />}
                onPress={() => setConfirmando(true)}
              />
            ) : null}
          </View>
        </View>
      </ScrollView>

      <ConfirmDialog
        visivel={confirmando}
        titulo="Marcar como vendido"
        mensagem={`Confirma que a sobra "${anuncio.nome_cor}" foi vendida? Ela sai do marketplace.`}
        textoConfirmar="Marcar vendido"
        loading={marcandoVendido}
        onConfirmar={() => void marcarVendido()}
        onCancelar={() => setConfirmando(false)}
      />
    </View>
  )
}
