/**
 * Paleta do AchaSobra — mesma identidade do app web.
 * Usar estas constantes quando a cor precisa ir em props (ex.: ícones,
 * ActivityIndicator). Para estilo de layout, usar as classes do NativeWind
 * (brand, cream, ink, muted — ver tailwind.config.js).
 */
export const cores = {
  verdeEscuro: '#064E3B', // emerald-900 — marca
  verdeAcao: '#059669', // emerald-600 — botões de ação
  creme: '#FAFAF9', // stone-50 — fundo
  textoPrincipal: '#1C1917', // stone-900
  textoSecundario: '#78716C', // stone-500
  borda: '#E7E5E4', // stone-200
  cinzaClaro: '#F5F5F4', // stone-100
  inativo: '#A8A29E', // stone-400 — ícones inativos da tab bar
  erro: '#DC2626', // red-600
  laranja: '#EA580C', // orange-600 — badge "expira em breve"
} as const
