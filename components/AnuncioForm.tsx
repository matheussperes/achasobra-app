import { Feather } from '@expo/vector-icons'
import { zodResolver } from '@hookform/resolvers/zod'
import { useRouter } from 'expo-router'
import { useEffect, useMemo, useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { Alert, Pressable, Text, View } from 'react-native'
import { FotoPicker, type FotoForm } from '@/components/FotoPicker'
import { PadraoAutocomplete } from '@/components/PadraoAutocomplete'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { useAuth } from '@/contexts/AuthContext'
import { useUnidade } from '@/contexts/UnidadeContext'
import {
  CATEGORIAS_ANUNCIO,
  ESPESSURAS_MDF,
  SELECT_ANUNCIO,
  type Anuncio,
} from '@/lib/anuncios'
import { removerFotosDoStorage, uploadFotoAnuncio } from '@/lib/imagens'
import { buscarMarcas, MARCAS_MDF } from '@/lib/padroes'
import { supabase } from '@/lib/supabase'
import { cores } from '@/lib/theme'
import { converterCmParaExibicao, converterExibicaoParaCm } from '@/lib/unidade'
import { criarAnuncioSchema, paraNumero, type AnuncioFormValues } from '@/lib/validations/anuncio'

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
  const { user, profile, empresa } = useAuth()
  const { unidade } = useUnidade()
  const router = useRouter()
  const [fotos, setFotos] = useState<FotoForm[]>(
    (anuncio?.imagens ?? []).map((url) => ({ tipo: 'remota' as const, url }))
  )
  const [salvando, setSalvando] = useState(false)
  const [marcas, setMarcas] = useState<string[]>([...MARCAS_MDF])

  // Marcas vêm do catálogo padroes_mdf; a lista estática cobre indisponibilidade
  useEffect(() => {
    let cancelado = false
    void buscarMarcas().then((lista) => {
      if (!cancelado && lista.length > 0) setMarcas(lista)
    })
    return () => {
      cancelado = true
    }
  }, [])

  // O schema valida o limite físico (1000cm) na MESMA unidade da tela —
  // recriar quando `unidade` muda.
  const schema = useMemo(() => criarAnuncioSchema(unidade), [unidade])

  const {
    control,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<AnuncioFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      marca: anuncio?.marca ?? '',
      nome_cor: anuncio?.nome_cor ?? '',
      padrao_id: anuncio?.padrao_id ?? null,
      categoria: anuncio?.categoria ?? 'MDF',
      // altura/largura vêm do banco em cm — exibidas na unidade atual
      altura: anuncio
        ? String(converterCmParaExibicao(anuncio.altura, unidade)).replace('.', ',')
        : '',
      largura: anuncio
        ? String(converterCmParaExibicao(anuncio.largura, unidade)).replace('.', ',')
        : '',
      espessura: anuncio ? String(anuncio.espessura) : '',
      preco: anuncio ? numeroParaMoedaInput(anuncio.preco) : '',
      descricao: anuncio?.descricao ?? '',
    },
  })

  const marcaSelecionada = watch('marca')
  const descricao = watch('descricao')

  async function salvar(values: AnuncioFormValues) {
    if (!user || !profile) return
    if (!empresa) {
      // Não deveria acontecer (trigger de signup garante empresa), mas se
      // acontecer o INSERT falharia na RLS — melhor um erro claro.
      Alert.alert('Erro', 'Não foi possível identificar a sua empresa. Saia e entre de novo.')
      return
    }
    setSalvando(true)
    try {
      const campos = {
        marca: values.marca,
        nome_cor: values.nome_cor,
        padrao_id: values.padrao_id,
        categoria: values.categoria,
        // volta pra cm (unidade de armazenamento) antes de salvar
        altura: converterExibicaoParaCm(paraNumero(values.altura), unidade),
        largura: converterExibicaoParaCm(paraNumero(values.largura), unidade),
        espessura: paraNumero(values.espessura),
        preco: paraNumero(values.preco),
        descricao: values.descricao || null,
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
        // user_id = autoria (quem criou); empresa_id = posse. Cidade/estado
        // vêm da EMPRESA — herdar do profile do criador viraria bug quando
        // houver funcionário morando em outra cidade.
        user_id: user!.id,
        empresa_id: empresa!.id,
        cidade: empresa!.cidade,
        estado: empresa!.estado,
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
      urls.push(await uploadFotoAnuncio(f.foto, empresa!.id, anuncioId, i))
    }
    return urls
  }

  return (
    <View className="gap-4">
      <FotoPicker fotos={fotos} onChange={setFotos} />

      <Controller
        control={control}
        name="marca"
        render={({ field: { value, onChange } }) => (
          <Select
            label="Marca do MDF *"
            valor={value}
            opcoes={marcas.map((m) => ({ label: m, value: m }))}
            onSelecionar={(m) => {
              onChange(m)
              // trocar de marca invalida o padrão escolhido no catálogo
              setValue('padrao_id', null)
            }}
            placeholder="Selecione a marca"
            erro={errors.marca?.message}
          />
        )}
      />

      <Controller
        control={control}
        name="nome_cor"
        render={({ field: { value, onChange } }) => (
          <PadraoAutocomplete
            marca={marcaSelecionada}
            valor={value}
            onChange={(nome, padraoId) => {
              onChange(nome)
              setValue('padrao_id', padraoId)
            }}
            erro={errors.nome_cor?.message}
          />
        )}
      />

      <Controller
        control={control}
        name="categoria"
        render={({ field: { value, onChange } }) => (
          <Select
            label="Categoria *"
            valor={value}
            opcoes={CATEGORIAS_ANUNCIO.map((c) => ({ label: c, value: c }))}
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
                label={`Altura (${unidade}) *`}
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                erro={errors.altura?.message}
                keyboardType="decimal-pad"
                placeholder={unidade === 'mm' ? '1200' : '120'}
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
                label={`Largura (${unidade}) *`}
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                erro={errors.largura?.message}
                keyboardType="decimal-pad"
                placeholder={unidade === 'mm' ? '600' : '60'}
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
            render={({ field: { value, onChange } }) => (
              <Select
                label="Espessura *"
                valor={value}
                opcoes={ESPESSURAS_MDF.map((e) => ({ label: `${e} mm`, value: String(e) }))}
                onSelecionar={onChange}
                placeholder="mm"
                erro={errors.espessura?.message}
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

      <Controller
        control={control}
        name="descricao"
        render={({ field: { value, onChange, onBlur } }) => (
          <View>
            <Input
              label="Estado do material"
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              erro={errors.descricao?.message}
              multiline
              numberOfLines={4}
              maxLength={500}
              textAlignVertical="top"
              className="min-h-24 py-3"
              placeholder="Descreva avarias, riscos, umidade, cortes já feitos… (opcional)"
            />
            <Text className="mt-1 self-end text-xs text-muted">{descricao.length}/500</Text>
          </View>
        )}
      />

      <Pressable
        accessibilityRole="button"
        onPress={() => router.push('/(app)/perfil')}
        className="flex-row items-center justify-between rounded-lg border border-stone-200 bg-stone-100 px-4 py-3"
      >
        <View>
          <Text className="text-sm font-medium text-ink">Cidade do anúncio</Text>
          {/* Fonte real é a empresa (idêntica ao perfil durante a ponte da Fase 1) */}
          <Text className="mt-0.5 text-sm text-muted">
            {empresa?.cidade ?? profile?.cidade}/{empresa?.estado ?? profile?.estado} — herdada do seu perfil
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
