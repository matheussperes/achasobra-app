import { Feather } from '@expo/vector-icons'
import { Picker as RNPicker } from '@react-native-picker/picker'
import { useState } from 'react'
import { FlatList, Modal, Platform, Pressable, Text, View } from 'react-native'
import { cores } from '@/lib/theme'

export type OpcaoSelect = {
  label: string
  value: string
}

type SelectProps = {
  label?: string
  valor: string
  opcoes: OpcaoSelect[]
  onSelecionar: (valor: string) => void
  placeholder?: string
  erro?: string
  habilitado?: boolean
}

/**
 * Select universal (Web + Android + iOS).
 *
 * Android e Web usam o @react-native-picker/picker (dropdown nativo /
 * <select> do navegador). No iOS o Picker inline é uma roleta gigante que
 * quebra o layout de formulário — lá usamos um bottom sheet com a mesma API.
 */
export function Select({
  label,
  valor,
  opcoes,
  onSelecionar,
  placeholder = 'Selecione',
  erro,
  habilitado = true,
}: SelectProps) {
  return (
    <View className="w-full">
      {label ? <Text className="mb-1.5 text-sm font-medium text-ink">{label}</Text> : null}
      {Platform.OS === 'ios' ? (
        <SelectModalIos
          valor={valor}
          opcoes={opcoes}
          onSelecionar={onSelecionar}
          placeholder={placeholder}
          titulo={label}
          erro={erro}
          habilitado={habilitado}
        />
      ) : (
        <View
          className={`min-h-12 justify-center rounded-lg border bg-white ${
            erro ? 'border-red-500' : 'border-stone-300'
          } ${habilitado ? '' : 'opacity-50'}`}
        >
          <RNPicker
            enabled={habilitado}
            selectedValue={valor}
            onValueChange={(v) => {
              if (v !== '') onSelecionar(String(v))
            }}
            mode="dropdown"
            style={{
              color: valor ? cores.textoPrincipal : cores.inativo,
              minHeight: 46,
              // Remove a moldura default do <select> na Web
              ...(Platform.OS === 'web'
                ? { borderWidth: 0, backgroundColor: 'transparent', paddingHorizontal: 12, fontSize: 16 }
                : {}),
            }}
          >
            <RNPicker.Item label={placeholder} value="" color={cores.inativo} enabled={false} />
            {opcoes.map((o) => (
              <RNPicker.Item key={o.value} label={o.label} value={o.value} />
            ))}
          </RNPicker>
        </View>
      )}
      {erro ? <Text className="mt-1 text-sm text-red-600">{erro}</Text> : null}
    </View>
  )
}

function SelectModalIos({
  valor,
  opcoes,
  onSelecionar,
  placeholder,
  titulo,
  erro,
  habilitado,
}: {
  valor: string
  opcoes: OpcaoSelect[]
  onSelecionar: (valor: string) => void
  placeholder: string
  titulo?: string
  erro?: string
  habilitado: boolean
}) {
  const [aberto, setAberto] = useState(false)
  const selecionada = opcoes.find((o) => o.value === valor)

  return (
    <>
      <Pressable
        accessibilityRole="button"
        disabled={!habilitado}
        onPress={() => setAberto(true)}
        className={`min-h-12 flex-row items-center justify-between rounded-lg border bg-white px-4 ${
          erro ? 'border-red-500' : 'border-stone-300'
        } ${habilitado ? '' : 'opacity-50'}`}
      >
        <Text className={`text-base ${selecionada ? 'text-ink' : 'text-stone-400'}`}>
          {selecionada?.label ?? placeholder}
        </Text>
        <Feather name="chevron-down" size={20} color={cores.textoSecundario} />
      </Pressable>

      <Modal visible={aberto} transparent animationType="slide" onRequestClose={() => setAberto(false)}>
        <Pressable className="flex-1 bg-black/40" onPress={() => setAberto(false)} />
        <View className="max-h-[60%] rounded-t-3xl bg-white pb-8 pt-2">
          <View className="mx-auto mb-2 h-1.5 w-10 rounded-full bg-stone-300" />
          <Text className="px-5 pb-2 pt-1 text-lg font-bold text-ink">{titulo ?? 'Selecione'}</Text>
          <FlatList
            data={opcoes}
            keyExtractor={(item) => item.value}
            renderItem={({ item }) => {
              const ativa = item.value === valor
              return (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => {
                    onSelecionar(item.value)
                    setAberto(false)
                  }}
                  className={`min-h-12 flex-row items-center justify-between px-5 active:bg-stone-100 ${
                    ativa ? 'bg-emerald-50' : ''
                  }`}
                >
                  <Text className={`text-base ${ativa ? 'font-semibold text-brand' : 'text-ink'}`}>
                    {item.label}
                  </Text>
                  {ativa ? <Feather name="check" size={20} color={cores.verdeEscuro} /> : null}
                </Pressable>
              )
            }}
          />
        </View>
      </Modal>
    </>
  )
}
