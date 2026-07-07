import { Feather } from '@expo/vector-icons'
import { useState } from 'react'
import { FlatList, Modal, Pressable, Text, View } from 'react-native'
import { useCityFilter } from '@/contexts/CityFilterContext'
import { CIDADES_DISPONIVEIS } from '@/lib/cidades'
import { cores } from '@/lib/theme'

/**
 * Seletor de cidade do header do marketplace: mostra a cidade atual e
 * abre um bottom sheet para trocar. A troca persiste no storage local.
 */
export function CitySelector() {
  const { cidade, estado, setCidade } = useCityFilter()
  const [aberto, setAberto] = useState(false)

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Cidade atual: ${cidade}. Toque para trocar`}
        onPress={() => setAberto(true)}
        className="min-h-12 flex-row items-center gap-1.5 self-start rounded-lg px-2 active:bg-emerald-950"
      >
        <Feather name="map-pin" size={16} color={cores.creme} />
        <Text className="text-base font-semibold text-cream">
          {cidade}/{estado}
        </Text>
        <Feather name="chevron-down" size={18} color={cores.creme} />
      </Pressable>

      <Modal visible={aberto} transparent animationType="slide" onRequestClose={() => setAberto(false)}>
        <Pressable className="flex-1 bg-black/40" onPress={() => setAberto(false)} />
        <View className="max-h-[70%] rounded-t-3xl bg-white pb-8 pt-2">
          <View className="mx-auto mb-2 h-1.5 w-10 rounded-full bg-stone-300" />
          <Text className="px-5 pb-1 pt-1 text-lg font-bold text-ink">Escolha a cidade</Text>
          <Text className="px-5 pb-3 text-sm text-muted">
            Você vai ver as sobras anunciadas nessa cidade.
          </Text>
          <FlatList
            data={CIDADES_DISPONIVEIS}
            keyExtractor={(item) => item.nome}
            renderItem={({ item }) => {
              const selecionada = item.nome === cidade
              return (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => {
                    setCidade(item)
                    setAberto(false)
                  }}
                  className={`min-h-12 flex-row items-center justify-between px-5 active:bg-stone-100 ${
                    selecionada ? 'bg-emerald-50' : ''
                  }`}
                >
                  <Text
                    className={`text-base ${selecionada ? 'font-semibold text-brand' : 'text-ink'}`}
                  >
                    {item.nome}/{item.estado}
                  </Text>
                  {selecionada ? <Feather name="check" size={20} color={cores.verdeEscuro} /> : null}
                </Pressable>
              )
            }}
          />
        </View>
      </Modal>
    </>
  )
}
