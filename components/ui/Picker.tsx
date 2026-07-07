import { Feather } from '@expo/vector-icons'
import { useState } from 'react'
import { FlatList, Modal, Pressable, Text, View } from 'react-native'
import { cores } from '@/lib/theme'

type PickerProps = {
  label?: string
  /** Valor selecionado (exibido no campo) */
  valor: string
  opcoes: string[]
  onSelecionar: (opcao: string) => void
  placeholder?: string
  erro?: string
  titulo?: string
}

/**
 * Seletor com modal nativo: campo em formato de input que abre uma lista
 * de opções em bottom sheet. Usado para cidade e categoria.
 */
export function Picker({
  label,
  valor,
  opcoes,
  onSelecionar,
  placeholder = 'Selecione',
  erro,
  titulo,
}: PickerProps) {
  const [aberto, setAberto] = useState(false)

  return (
    <View className="w-full">
      {label ? <Text className="mb-1.5 text-sm font-medium text-ink">{label}</Text> : null}
      <Pressable
        accessibilityRole="button"
        onPress={() => setAberto(true)}
        className={`min-h-12 flex-row items-center justify-between rounded-lg border bg-white px-4 ${
          erro ? 'border-red-500' : 'border-stone-300'
        }`}
      >
        <Text className={`text-base ${valor ? 'text-ink' : 'text-stone-400'}`}>
          {valor || placeholder}
        </Text>
        <Feather name="chevron-down" size={20} color={cores.textoSecundario} />
      </Pressable>
      {erro ? <Text className="mt-1 text-sm text-red-600">{erro}</Text> : null}

      <Modal visible={aberto} transparent animationType="slide" onRequestClose={() => setAberto(false)}>
        <Pressable className="flex-1 bg-black/40" onPress={() => setAberto(false)} />
        <View className="max-h-[60%] rounded-t-3xl bg-white pb-8 pt-2">
          <View className="mx-auto mb-2 h-1.5 w-10 rounded-full bg-stone-300" />
          <Text className="px-5 pb-2 pt-1 text-lg font-bold text-ink">
            {titulo ?? label ?? 'Selecione'}
          </Text>
          <FlatList
            data={opcoes}
            keyExtractor={(item) => item}
            renderItem={({ item }) => {
              const selecionada = item === valor
              return (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => {
                    onSelecionar(item)
                    setAberto(false)
                  }}
                  className={`min-h-12 flex-row items-center justify-between px-5 active:bg-stone-100 ${
                    selecionada ? 'bg-emerald-50' : ''
                  }`}
                >
                  <Text
                    className={`text-base ${selecionada ? 'font-semibold text-brand' : 'text-ink'}`}
                  >
                    {item}
                  </Text>
                  {selecionada ? <Feather name="check" size={20} color={cores.verdeEscuro} /> : null}
                </Pressable>
              )
            }}
          />
        </View>
      </Modal>
    </View>
  )
}
