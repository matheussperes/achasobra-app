import { Feather } from '@expo/vector-icons'
import { zodResolver } from '@hookform/resolvers/zod'
import { useRouter } from 'expo-router'
import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { Alert, Pressable, Text, View } from 'react-native'
import { FotoPicker, type FotoForm } from '@/components/FotoPicker'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Picker } from '@/components/ui/Picker'
import { useAuth } from '@/contexts/AuthContext'
import { CATEGORIAS_ANUNCIO, SELECT_ANUNCIO, type Anuncio } from '@/lib/anuncios'
import { removerFotosDoStorage, uploadFotoAnuncio } from '@/lib/imagens'
import { supabase } from '@/lib/supabase'
import { cores } from '@/lib/theme'
import { anuncioSchema, paraNumero, type AnuncioFormValues } from '@/lib/validations/anuncio'

type AnuncioFormProps = {
  /** Anúncio existente para edição; undefined = criação */
  anuncio?: Anuncio
  /** Chamado com o anúncio salvo após sucesso */
  onSalvo: (anuncio: Anuncio) => void
}

/** Máscara simples de moeda: dígitos viram centavos → "1.234,56" */
function formatarMoedaInput(texto: string): string {
  const digits = texto.replace(/\D/g, '').replace(/^0+(?=\d)/, '')
  if (!digits) return ''
  const centavos = digits.padStart(3, '0')
  const inteiro = centavos.slice(0, -2).replace(/\B(?=(\d{3})+(?!\d))/g, '.')
  return `${inteiro},${centavos.slice(-2)}`
}

function numeroParaMoedaInput(n: number): string {
  return formatarMoedaInput(String(Math.round(n * 100)))
}

/**
 * Formulário de anúncio, compartilhado entre criar e editar.
 *
 * Fluxo de fotos: na criação o anúncio é inserido primeiro (imagens: [])
 * para termos o id do path no Storage; depois as fotos sobem e a coluna
 * imagens é atualizada. Na edição, fotos removidas saem do Storage e as
 * novas são adicionadas ao final.
 */
export function AnuncioForm({ anuncio, onSalvo }: AnuncioFormProps) {
  const { user, profile } = useAuth()
  const router = useRouter()
  const [fotos, setFotos] = useState<FotoForm[]>(
    (anuncio?.imagens ?? []).map((url) => ({ tipo: 'remota' as const, url }))
  )
  const [salvando, setSalvando] = useState(false)

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<AnuncioFormValues>({
    resolver: zodResolver(anuncioSchema),
    defaultValues: {
      nome_cor: anuncio?.nome_cor ?? '',
      categoria: anuncio?.categoria ?? 'MDF',
      altura: anuncio ? String(anuncio.altura).replace('.', ',') : '',
      largura: anuncio ? String(anuncio.largura).replace('.', ',') : '',
      espessura: anuncio ? String(anuncio.espessura).replace('.', ',') : '',
      preco: anuncio ? numeroParaMoedaInput(anuncio.preco) : '',
    },
  })

  async function salvar(values: AnuncioFormValues) {
    if (!user || !profile) return
    setSalvando(true)
    try {
      const campos = {
        nome_cor: values.nome_cor,
        categoria: values.categoria,
        altura: paraNumero(values.altura),
        largura: paraNumero(values.largura),
        espessura: paraNumero(values.espessura),
        preco: paraNumero(values.preco),
      }

      let salvo: Anuncio
      if (anuncio) {
        salvo = await atualizarAnuncio(anuncio, campos)
      } else {
        salvo = await criarAnuncio(campos)
      }
      onSalvo(salvo)
    } catch (err) {
      console.error('[ANUNCIO] Erro ao salvar:', err)
      Alert.alert('Erro', 'Não foi possível salvar o anúncio. Tente novamente.')
    } finally {
      setSalvando(false)
    }
  }

  async function criarAnuncio(campos: Record<string, unknown>): Promise<Anuncio> {
    const { data, error } = await supabase
      .from('anuncios')
      .insert({
        ...campos,
        user_id: user!.id,
        cidade: profile!.cidade,
        estado: profile!.estado,
        imagens: [],
      })
      .select(SELECT_ANUNCIO)
      .single()
    if (error) throw error
    const criado = data as Anuncio

    const urls = await uploadFotosLocais(criado.id)
    if (urls.length > 0) {
      const { data: atualizado, error: erroImagens } = await supabase
        .from('anuncios')
        .update({ imagens: urls })
        .eq('id', criado.id)
        .select(SELECT_ANUNCIO)
        .single()
      if (erroImagens) throw erroImagens
      return atualizado as Anuncio
    }
    return criado
  }

  async function atualizarAnuncio(atual: Anuncio, campos: Record<string, unknown>): Promise<Anuncio> {
    const mantidas = fotos.filter((f) => f.tipo === 'remota').map((f) => f.url)
    const removidas = atual.imagens.filter((url) => !mantidas.includes(url))
    const novasUrls = await uploadFotosLocais(atual.id)

    const { data, error } = await supabase
      .from('anuncios')
      .update({ ...campos, imagens: [...mantidas, ...novasUrls] })
      .eq('id', atual.id)
      .select(SELECT_ANUNCIO)
      .single()
    if (error) throw error

    if (removidas.length > 0) {
      await removerFotosDoStorage(removidas)
    }
    return data as Anuncio
  }

  async function uploadFotosLocais(anuncioId: string): Promise<string[]> {
    const locais = fotos.filter((f) => f.tipo === 'local')
    const urls: string[] = []
    for (let i = 0; i < locais.length; i++) {
      const f = locais[i]
      if (f.tipo !== 'local') continue
      urls.push(await uploadFotoAnuncio(f.foto, user!.id, anuncioId, i))
    }
    return urls
  }

  return (
    <View className="gap-4">
      <FotoPicker fotos={fotos} onChange={setFotos} />

      <Controller
        control={control}
        name="nome_cor"
        render={({ field: { value, onChange, onBlur } }) => (
          <Input
            label="Nome da cor *"
            value={value}
            onChangeText={onChange}
            onBlur={onBlur}
            erro={errors.nome_cor?.message}
            placeholder="Ex.: Branco TX, Freijó, Itapuã"
            autoCapitalize="sentences"
          />
        )}
      />

      <Controller
        control={control}
        name="categoria"
        render={({ field: { value, onChange } }) => (
          <Picker
            label="Categoria *"
            valor={value}
            opcoes={[...CATEGORIAS_ANUNCIO]}
            onSelecionar={onChange}
            erro={errors.categoria?.message}
          />
        )}
      />

      <View className="flex-row gap-3">
        <View className="flex-1">
          <Controller
            control={control}
            name="altura"
            render={({ field: { value, onChange, onBlur } }) => (
              <Input
                label="Altura (cm) *"
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                erro={errors.altura?.message}
                keyboardType="decimal-pad"
                placeholder="120"
              />
            )}
          />
        </View>
        <View className="flex-1">
          <Controller
            control={control}
            name="largura"
            render={({ field: { value, onChange, onBlur } }) => (
              <Input
                label="Largura (cm) *"
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                erro={errors.largura?.message}
                keyboardType="decimal-pad"
                placeholder="60"
              />
            )}
          />
        </View>
      </View>

      <View className="flex-row gap-3">
        <View className="flex-1">
          <Controller
            control={control}
            name="espessura"
            render={({ field: { value, onChange, onBlur } }) => (
              <Input
                label="Espessura (mm) *"
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                erro={errors.espessura?.message}
                keyboardType="decimal-pad"
                placeholder="15"
              />
            )}
          />
        </View>
        <View className="flex-1">
          <Controller
            control={control}
            name="preco"
            render={({ field: { value, onChange, onBlur } }) => (
              <Input
                label="Preço (R$) *"
                value={value}
                onChangeText={(texto) => onChange(formatarMoedaInput(texto))}
                onBlur={onBlur}
                erro={errors.preco?.message}
                keyboardType="number-pad"
                placeholder="0,00"
              />
            )}
          />
        </View>
      </View>

      <Pressable
        accessibilityRole="button"
        onPress={() => router.push('/(app)/perfil')}
        className="flex-row items-center justify-between rounded-lg border border-stone-200 bg-stone-100 px-4 py-3"
      >
        <View>
          <Text className="text-sm font-medium text-ink">Cidade do anúncio</Text>
          <Text className="mt-0.5 text-sm text-muted">
            {profile?.cidade}/{profile?.estado} — herdada do seu perfil
          </Text>
        </View>
        <View className="flex-row items-center gap-1">
          <Text className="text-sm font-semibold text-brand-action">Editar</Text>
          <Feather name="chevron-right" size={16} color={cores.verdeAcao} />
        </View>
      </Pressable>

      <Button
        titulo={anuncio ? 'Salvar alterações' : 'Publicar anúncio'}
        loading={salvando}
        onPress={handleSubmit(salvar)}
        className="mt-2"
      />
    </View>
  )
}
