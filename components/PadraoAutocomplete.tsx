import { useEffect, useRef, useState } from 'react'
import { Pressable, Text, TextInput, View } from 'react-native'
import { buscarPadroes, type PadraoMdf } from '@/lib/padroes'
import { cores } from '@/lib/theme'

type PadraoAutocompleteProps = {
  /** Marca escolhida no select — o catálogo é sempre filtrado por ela */
  marca: string
  valor: string
  /** padraoId é null quando o texto não veio do catálogo (padrão custom) */
  onChange: (nome: string, padraoId: string | null) => void
  erro?: string
}

/**
 * Cor/padrão com autocomplete: TextInput + lista de sugestões do catálogo
 * padroes_mdf (540+ padrões), filtrada pela marca e pelo texto digitado.
 * Selecionar uma sugestão preenche o input e guarda o padrao_id; digitar
 * livremente zera o padrao_id (padrão personalizado é permitido).
 */
export function PadraoAutocomplete({ marca, valor, onChange, erro }: PadraoAutocompleteProps) {
  const [sugestoes, setSugestoes] = useState<PadraoMdf[]>([])
  const [focado, setFocado] = useState(false)
  const selecionouRef = useRef(false)

  useEffect(() => {
    if (!marca || !focado || selecionouRef.current) {
      setSugestoes([])
      return
    }
    let cancelado = false
    const timer = setTimeout(async () => {
      const resultado = await buscarPadroes(marca, valor)
      if (!cancelado) setSugestoes(resultado)
    }, 250)
    return () => {
      cancelado = true
      clearTimeout(timer)
    }
  }, [marca, valor, focado])

  const mostrarLista = focado && sugestoes.length > 0

  return (
    <View className="w-full">
      <Text className="mb-1.5 text-sm font-medium text-ink">Cor / padrão *</Text>
      <TextInput
        value={valor}
        onChangeText={(texto) => {
          selecionouRef.current = false
          onChange(texto, null)
        }}
        onFocus={() => {
          selecionouRef.current = false
          setFocado(true)
        }}
        onBlur={() => {
          // atraso para o toque na sugestão ser processado antes de fechar
          setTimeout(() => setFocado(false), 150)
        }}
        editable={!!marca}
        placeholder={marca ? 'Ex.: Branco TX, Freijó, Itapuã' : 'Escolha a marca primeiro'}
        placeholderTextColor={cores.inativo}
        className={`min-h-12 rounded-lg border bg-white px-4 text-base text-ink ${
          erro ? 'border-red-500' : 'border-stone-300'
        } ${marca ? '' : 'opacity-50'}`}
      />
      {mostrarLista ? (
        <View className="mt-1 max-h-64 overflow-hidden rounded-lg border border-stone-200 bg-white">
          {sugestoes.map((p) => (
            <Pressable
              key={p.id}
              accessibilityRole="button"
              onPress={() => {
                selecionouRef.current = true
                onChange(p.nome, p.id)
                setSugestoes([])
                setFocado(false)
              }}
              className="min-h-11 flex-row items-center justify-between border-b border-stone-100 px-4 active:bg-emerald-50"
            >
              <Text className="flex-1 text-base text-ink" numberOfLines={1}>
                {p.nome}
              </Text>
              {p.linha ? <Text className="ml-2 text-xs text-muted">{p.linha}</Text> : null}
            </Pressable>
          ))}
        </View>
      ) : null}
      {erro ? <Text className="mt-1 text-sm text-red-600">{erro}</Text> : null}
    </View>
  )
}
