import { ActivityIndicator, Pressable, Text, type PressableProps } from 'react-native'
import { cores } from '@/lib/theme'

type Variante = 'primary' | 'dark' | 'outline' | 'ghost' | 'destructive'

type ButtonProps = PressableProps & {
  titulo: string
  variante?: Variante
  loading?: boolean
  /** Ícone opcional à esquerda do texto */
  icone?: React.ReactNode
  className?: string
  /** Classes extras para o texto (ex.: cor customizada em fundo escuro) */
  classNameTexto?: string
}

const estiloContainer: Record<Variante, string> = {
  primary: 'bg-brand-action active:bg-emerald-700',
  dark: 'bg-brand active:bg-emerald-950',
  outline: 'bg-transparent border border-stone-300 active:bg-stone-100',
  ghost: 'bg-transparent active:bg-stone-100',
  destructive: 'bg-red-600 active:bg-red-700',
}

const estiloTexto: Record<Variante, string> = {
  primary: 'text-white',
  dark: 'text-cream',
  outline: 'text-ink',
  ghost: 'text-brand-action',
  destructive: 'text-white',
}

/**
 * Botão padrão do app: altura mínima de 48px (dedos de marceneiro),
 * cantos arredondados e feedback de toque.
 */
export function Button({
  titulo,
  variante = 'primary',
  loading = false,
  icone,
  disabled,
  className = '',
  classNameTexto = '',
  ...props
}: ButtonProps) {
  const inativo = disabled || loading
  return (
    <Pressable
      accessibilityRole="button"
      disabled={inativo}
      className={`min-h-12 flex-row items-center justify-center gap-2 rounded-lg px-5 ${estiloContainer[variante]} ${inativo ? 'opacity-60' : ''} ${className}`}
      {...props}
    >
      {loading ? (
        <ActivityIndicator
          color={variante === 'outline' || variante === 'ghost' ? cores.verdeAcao : '#FFFFFF'}
        />
      ) : (
        <>
          {icone}
          <Text className={`text-base font-semibold ${estiloTexto[variante]} ${classNameTexto}`}>
            {titulo}
          </Text>
        </>
      )}
    </Pressable>
  )
}
