/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        // Identidade visual do AchaSobra
        brand: {
          DEFAULT: '#064E3B', // verde escuro (emerald-900)
          action: '#059669', // verde médio para ações (emerald-600)
        },
        cream: '#FAFAF9', // creme/areia (stone-50)
        ink: '#1C1917', // texto principal (stone-900)
        muted: '#78716C', // texto secundário (stone-500)
      },
    },
  },
  plugins: [],
}
