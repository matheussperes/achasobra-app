# AchaSobra App — Status Atual

> Snapshot em **11/07/2026**. Para o que não muda (arquitetura, schema,
> decisões fixas) → `AchaSobra_App_Escopo.md`. Este documento é o que
> fica desatualizado rápido: features prontas, bugs corrigidos,
> pendências e próximos passos.

---

## 1. Onde está o código

- **Repositório:** `github.com/matheussperes/achasobra-app`
- **Branch de trabalho:** `main` (todo o desenvolvimento até agora foi
  direto nela, sem PR — ver §5)
- **Deploy web:** https://achasobra-app.vercel.app (build automático a
  cada push em `main`)
- **Build nativo (Android/iOS):** não gerado ainda, nenhuma dev build ou
  build de loja existe até o momento

---

## 2. O que está implementado e funcionando

### Auth completo
Login, cadastro (com WhatsApp obrigatório), completar perfil, recuperar
senha (deep link `achasobra://auth/confirm` nativo + PKCE web), editar
perfil inline, sair. Proteção de rotas central no `RouteGuard`.

### Marketplace
- Feed com grid responsivo (2 colunas mobile, 3–4 em telas largas)
- Seletor de cidade (Taubaté, Guaratinguetá, Lorena) com persistência local
- **Busca livre** (marca + cor/padrão) e **filtros rápidos** (marca,
  espessura), tudo client-side sobre a lista já carregada
- Pull-to-refresh, skeleton de loading, estados vazios distintos (cidade
  sem anúncio vs. filtro sem resultado)
- Detalhe do anúncio redesenhado em padrão e-commerce: carrossel com
  indicador "1/3", título com categoria+padrão+marca, dimensões em
  destaque (respeitando cm/mm), preço grande, card do vendedor com local
  de retirada, CTA de WhatsApp, descrição

### Meus Anúncios
Lista com badges de status (Disponível/Vendido/Expira em X dias),
criar/editar (marca do catálogo, autocomplete de padrão com 540+ opções,
espessura em select, descrição com contador), excluir com confirmação,
marcar como vendido, upload de até 5 fotos comprimidas.

### Perfil
View + edição inline, avatar com upload de foto (corte quadrado,
compressão), toggle de unidade de medida (cm/mm).

### Preferência universal de unidade (cm/mm)
Contexto global persistido localmente, aplicado em toda exibição
(cards, detalhes) e entrada (formulário de anúncio, com conversão
automática pro banco em cm/mm nativos).

### Universal (Web + Android + iOS)
Mesmo código rodando nas três plataformas — cliente Supabase adaptado
por plataforma (AsyncStorage nativo / localStorage web), grid responsivo,
`Select` com implementação por plataforma (picker nativo Android/Web,
bottom sheet iOS).

---

## 3. Bugs corrigidos (histórico recente, mais novo primeiro)

Cada item abaixo já está em produção (`main` + Vercel).

1. **Feed: busca + filtros rápidos** — marca, espessura, texto livre.
2. **Detalhe do anúncio: redesign e-commerce** — layout, dimensões em
   destaque, nova mensagem de WhatsApp (trocou "por [preço]" por "para
   retirada em [cidade]", mantendo o link do anúncio).
3. **Preferência cm/mm** — feature nova completa (contexto, conversão,
   toggle no perfil).
4. **Flash da tela de completar-perfil no login** — causa: o
   `AuthContext` só voltava `loading=true` na próxima troca de sessão, não
   na atual; o `RouteGuard` decidia com o profile antigo (null) por uma
   fração de segundo. Corrigido setando `loading=true` de volta em toda
   troca real de sessão, exceto `TOKEN_REFRESHED`.
5. **Tab bar sumindo ao abrir "Anunciar"** — era modal (resolvia o bug
   anterior de duplo-toque mas cobria a barra). Virou aba de verdade —
   ver Escopo §5.3.
6. **"Adicionar foto" e "Marcar como vendido" sem efeito no Web** — causa:
   `Alert.alert` com 2-3 botões não funciona de forma confiável no React
   Native Web. Substituídos por `ActionSheet`/`ConfirmDialog` próprios
   (também aplicado em excluir anúncio e sair, que tinham o mesmo
   problema latente ainda não reportado).
7. **Duplo toque pra abrir "Meus Anúncios" depois de "Anunciar"** — 1ª
   tentativa de correção (modal), depois refeita no item 5.
8. **Deploy Vercel não gerava site** — faltava `vercel.json` instruindo o
   build (`expo export --platform web` → `dist`); Vercel não sabe buildar
   Expo sem essa configuração explícita.

---

## 4. Pendências conhecidas (ação do Matheus)

- [ ] **Variáveis de ambiente na Vercel** já configuradas
  (`EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY`) — conferir
  se `EXPO_PUBLIC_WEB_URL` também está setada (usada no link do WhatsApp;
  sem ela cai no fallback hardcoded `https://achasobra-app.vercel.app`,
  o que é o valor correto hoje, mas fica implícito).
- [ ] **Redirect URLs do Supabase**: confirmar se
  `https://achasobra-app.vercel.app/auth/confirm` e
  `achasobra://auth/confirm` estão cadastrados (recuperação de senha
  falha silenciosamente sem isso).
- [ ] **Ícones finais**: hoje são placeholders verdes gerados por script
  (`scripts/gerar-icones.js`). Trocar antes de qualquer submissão pra
  loja.
- [ ] **Testar em dispositivo físico** (Android/iOS via Expo Go ou dev
  build) — até agora a validação foi via bundle export (`tsc` + `expo
  export`) e o deploy Web na Vercel; nenhuma sessão testou o app rodando
  de fato num celular.
- [ ] **EAS Build** não configurado — necessário decidir/criar antes de
  gerar instalável.

## 5. Pendências técnicas (dívida, não bloqueia uso)

- **Workflow de git ainda não tem branch+PR** como o app web — todo
  código até aqui foi direto pra `main`. Migrar pro mesmo ritual do web
  quando o ritmo de mudanças diminuir ou mais gente entrar no projeto.
- **Push notifications**: só a estrutura de client (`lib/notifications.ts`)
  existe. Sem backend de envio — mesma situação do MVP original.
- **Sistema anti-fantasma**: só a camada 1 (esconder expirados no feed)
  está implementada no app nativo. O app web já tem camadas 2, 4 e 5
  (lembrete visual, card de expiração, pergunta "você comprou?") — não
  portadas pro nativo ainda.
- **"1 unidade disponível"** no detalhe do anúncio é texto fixo (não há
  coluna de quantidade no banco).

---

## 6. Coisas que valem revisão/decisão futura

- **Mensagem do WhatsApp** mistura pedidos de duas rodadas diferentes
  (manteve o link do anúncio, trocou preço por cidade de retirada). Se
  quiser preço E cidade E link juntos, é rápido de ajustar
  (`lib/anuncios.ts`, função `linkWhatsApp`).
- **Filtro de marca/espessura no feed** é client-side (filtra a lista já
  carregada da cidade). Funciona bem no volume atual; se o catálogo por
  cidade crescer muito, migrar pra filtro server-side (query Supabase).

---

## 7. Como continuar a partir daqui

1. Ler `AchaSobra_App_Escopo.md` primeiro (arquitetura e decisões fixas).
2. Rodar local: `npm install && cp .env.example .env` (preencher a anon
   key) `&& npx expo start`.
3. Testar em dispositivo real antes de mexer em fluxos sensíveis (upload
   de foto, deep link de recuperação de senha) — nunca foi validado fora
   do bundle export.
4. Qualquer mudança de schema precisa ser feita primeiro no repositório
   web (`achasobra/supabase/sql/`) e documentada lá — os dois apps
   compartilham o mesmo banco.
