import { Feather } from '@expo/vector-icons'
import { useState } from 'react'
import { Modal, Pressable, Text, View } from 'react-native'
import { Button } from '@/components/ui/Button'
import { Select } from '@/components/ui/Select'
import { useCityFilter } from '@/contexts/CityFilterContext'
import {
  ESTADOS_DISPONIVEIS,
  NOMES_ESTADOS,
  buscarCidadePorNome,
  cidadesPorEstado,
  type EstadoDisponivel,
} from '@/lib/cidades'
import { cores } from '@/lib/theme'

/**
 * Seletor de cidade do header do marketplace, com filtros em cascata:
 * Estado → Cidade. O select de cidade fica desabilitado até o estado ser
 * escolhido (MVP: só SP, já pré-selecionado). A troca persiste no storage.
 */
export function CitySelector() {
  const { cidade, estado, setCidade } = useCityFilter()
  const [aberto, setAberto] = useState(false)
  const [estadoEscolhido, setEstadoEscolhido] = useState<string>(estado)
  const [cidadeEscolhida, setCidadeEscolhida] = useState<string>(cidade)

  function abrir() {
    setEstadoEscolhido(estado)
    setCidadeEscolhida(cidade)
    setAberto(true)
  }

  function aplicar() {
    const nova = buscarCidadePorNome(cidadeEscolhida)
    if (nova && nova.estado === estadoEscolhido) {
      setCidade(nova)
    }
    setAberto(false)
  }

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Cidade atual: ${cidade}. Toque para trocar`}
        onPress={abrir}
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
        <View className="rounded-t-3xl bg-white px-5 pb-10 pt-2">
          <View className="mx-auto mb-2 h-1.5 w-10 rounded-full bg-stone-300" />
          <Text className="pb-1 pt-1 text-lg font-bold text-ink">Escolha a região</Text>
          <Text className="pb-4 text-sm text-muted">
            Você vai ver as sobras anunciadas nessa cidade.
          </Text>

          <View className="gap-4">
            <Select
              label="Estado"
              valor={estadoEscolhido}
              opcoes={ESTADOS_DISPONIVEIS.map((uf) => ({
                label: NOMES_ESTADOS[uf as EstadoDisponivel],
                value: uf,
              }))}
              onSelecionar={(uf) => {
                setEstadoEscolhido(uf)
                setCidadeEscolhida('')
              }}
              placeholder="Selecione o estado"
            />

            <Select
              label="Cidade"
              valor={cidadeEscolhida}
              opcoes={cidadesPorEstado(estadoEscolhido).map((c) => ({
                label: c.nome,
                value: c.nome,
              }))}
              onSelecionar={setCidadeEscolhida}
              placeholder={estadoEscolhido ? 'Selecione a cidade' : 'Escolha o estado primeiro'}
              habilitado={!!estadoEscolhido}
            />

            <Button titulo="Aplicar" onPress={aplicar} disabled={!cidadeEscolhida} />
          </View>
        </View>
      </Modal>
    </>
  )
}
