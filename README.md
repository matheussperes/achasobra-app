# AchaSobra — App nativo (React Native / Expo)

Marketplace de sobras de MDF para marceneiros do Vale do Paraíba (SP).
Este repositório é a versão nativa (Android + iOS) do
[app web](https://github.com/matheussperes/achasobra), usando o mesmo backend
Supabase — Auth, Postgres e Storage já existentes e intocados.

## Stack

- **Expo SDK 57** (React Native 0.86, New Architecture)
- **Expo Router** — navegação file-based (`app/`)
- **TypeScript** estrito
- **NativeWind v4** — Tailwind para React Native (`tailwind.config.js`)
- **@supabase/supabase-js** — auth, banco e storage
- **react-hook-form + zod** — formulários e validação
- **expo-image-picker + expo-image-manipulator** — fotos dos anúncios
- **expo-notifications** — estrutura base de push (sem servidor ainda)
- **react-native-mmkv** — persistência local do filtro de cidade

## Rodando o projeto

1. Instale as dependências:

   ```bash
   npm install
   ```

2. Configure o ambiente:

   ```bash
   cp .env.example .env
   # preencha EXPO_PUBLIC_SUPABASE_ANON_KEY
   ```

3. Inicie:

   ```bash
   npx expo start
   ```

### Expo Go vs. dev build

O app roda no **Expo Go** com uma ressalva: o MMKV é módulo nativo e não
existe lá — o filtro de cidade cai para memória (não persiste entre
sessões). Para o comportamento completo, gere uma dev build:

```bash
npx expo run:android   # ou: npx expo run:ios
```

## Deploy Web na Vercel

O `vercel.json` já configura o build (`expo export --platform web` → pasta
`dist`, com rewrite de SPA). Na Vercel, o projeto precisa apenas das
variáveis de ambiente (Settings → Environment Variables):

- `EXPO_PUBLIC_SUPABASE_URL`
- `EXPO_PUBLIC_SUPABASE_ANON_KEY`

São os mesmos valores usados no projeto web (lá com prefixo `NEXT_PUBLIC_`).
Depois de salvar, faça um Redeploy. Para a recuperação de senha funcionar na
Web, adicione `https://achasobra-app.vercel.app/auth/confirm` nas Redirect
URLs do Supabase.

## Deep link de recuperação de senha

O fluxo "Esqueci minha senha" envia um e-mail cujo link volta para o app via
`achasobra://auth/confirm?code=…` (rota `app/auth/confirm.tsx`, que troca o
code por sessão via PKCE e abre a tela de nova senha).

**Configuração necessária no Supabase** (Authentication → URL Configuration →
Redirect URLs) — adicionar:

- `achasobra://auth/confirm` (build nativa)
- `exp://*/--/auth/confirm` (desenvolvimento no Expo Go, ajuste ao seu IP)

## Estrutura

```
app/
├── (public)/            # rotas sem autenticação
│   ├── index.tsx        # landing para não logados
│   ├── login.tsx
│   ├── cadastro.tsx
│   ├── recuperar-senha.tsx
│   └── redefinir-senha.tsx
├── (app)/               # rotas protegidas (login + perfil completo)
│   ├── _layout.tsx      # bottom tab bar (4 itens, Anunciar destacado)
│   ├── marketplace/     # listagem com filtro de cidade + detalhe
│   ├── meus-anuncios/   # lista, novo, detalhe e edição
│   └── perfil/          # view + edição inline
├── auth/confirm.tsx     # destino do deep link de recuperação
└── completar-perfil.tsx # obrigatório após o cadastro
components/              # UI kit + cards + formulários compartilhados
contexts/                # AuthContext (fonte única de auth) + CityFilterContext
lib/                     # supabase, validações zod, helpers de domínio
```

## Regras herdadas do app web (não reabrir)

- **Nunca `await` dentro do callback do `onAuthStateChange`** — deadlock com
  o lock interno do Supabase. Queries saem do callback via `setTimeout(…, 0)`.
- **Cliente Supabase é singleton** (`lib/supabase.ts`).
- **Filtro de cidade**: precedência MMKV > cidade do perfil > Taubaté/SP.
  Editar a cidade no perfil não muda o filtro.
- **Perfil incompleto** = `nome` ou `cidade` nulos → usuário fica preso em
  `/completar-perfil`.
- A linha em `profiles` é criada por trigger no signup — o app só faz UPDATE.

## Ícones

`assets/images/icon.png` e `adaptive-icon.png` são placeholders na cor da
marca (`#064E3B`), gerados automaticamente no `npm install`
(`scripts/gerar-icones.js`) e fora do git — trocar pela arte final antes de
publicar nas lojas (basta substituir os PNGs e remover as linhas do
`.gitignore`).
