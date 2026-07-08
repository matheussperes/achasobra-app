import { Feather } from '@expo/vector-icons'
import { useState } from 'react'
import { Pressable, Text, TextInput, View, type TextInputProps } from 'react-native'
import { cores } from '@/lib/theme'

type InputProps = TextInputProps & {
  label?: string
  erro?: string
  /** Mostra o olhinho de exibir/ocultar senha */
  senha?: boolean
  /** Ícone fixo à esquerda (ex.: lupa numa busca) */
  iconeEsquerda?: keyof typeof Feather.glyphMap
}

/**
 * Campo de texto padrão: label em cima, borda arredondada de 8px,
 * mensagem de erro embaixo e toggle de visibilidade para senhas.
 */
export function Input({
  label,
  erro,
  senha = false,
  iconeEsquerda,
  className = '',
  ...props
}: InputProps) {
  const [oculta, setOculta] = useState(senha)

  return (
    <View className="w-full">
      {label ? (
        <Text className="mb-1.5 text-sm font-medium text-ink">{label}</Text>
      ) : null}
      <View className="relative">
        {iconeEsquerda ? (
          <View className="absolute left-4 top-0 h-12 items-center justify-center">
            <Feather name={iconeEsquerda} size={18} color={cores.textoSecundario} />
          </View>
        ) : null}
        <TextInput
          placeholderTextColor={cores.inativo}
          secureTextEntry={oculta}
          className={`min-h-12 rounded-lg border bg-white px-4 text-base text-ink ${
            erro ? 'border-red-500' : 'border-stone-300'
          } ${senha ? 'pr-12' : ''} ${iconeEsquerda ? 'pl-11' : ''} ${className}`}
          {...props}
        />
        {senha ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={oculta ? 'Mostrar senha' : 'Ocultar senha'}
            onPress={() => setOculta((v) => !v)}
            className="absolute right-0 top-0 h-full w-12 items-center justify-center"
            hitSlop={8}
          >
            <Feather name={oculta ? 'eye' : 'eye-off'} size={20} color={cores.textoSecundario} />
          </Pressable>
        ) : null}
      </View>
      {erro ? <Text className="mt-1 text-sm text-red-600">{erro}</Text> : null}
    </View>
  )
}
