import { Pressable, Text, View } from 'react-native'
import { useUnidade } from '@/contexts/UnidadeContext'
import type { UnidadeMedida } from '@/lib/unidade'

const OPCOES: { valor: UnidadeMedida; rotulo: string }[] = [
  { valor: 'cm', rotulo: 'Centímetros (cm)' },
  { valor: 'mm', rotulo: 'Milímetros (mm)' },
]

/** Seletor de unidade de medida — dois segmentos clicáveis, estilo pill. */
export function UnidadeToggle() {
  const { unidade, setUnidade } = useUnidade()

  return (
    <View className="flex-row gap-2 rounded-xl bg-stone-100 p-1">
      {OPCOES.map((opcao) => {
        const ativa = opcao.valor === unidade
        return (
          <Pressable
            key={opcao.valor}
            accessibilityRole="button"
            accessibilityLabel={`Visualizar em ${opcao.rotulo}`}
            onPress={() => setUnidade(opcao.valor)}
            className={`min-h-11 flex-1 items-center justify-center rounded-lg ${
              ativa ? 'bg-brand' : ''
            }`}
          >
            <Text className={`text-sm font-semibold ${ativa ? 'text-cream' : 'text-muted'}`}>
              {opcao.rotulo}
            </Text>
          </Pressable>
        )
      })}
    </View>
  )
}
