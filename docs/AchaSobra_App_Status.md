# AchaSobra App — Status Atual

> Snapshot em **13/07/2026**. Para o que não muda (arquitetura, schema,
> decisões fixas) → `AchaSobra_App_Escopo.md`. Este documento é o que
> fica desatualizado rápido: features prontas, bugs corrigidos,
> pendências e próximos passos.

---

## 1. Onde está o código — ⚠️ ESTADO NÃO TRIVIAL AGORA

- **Repositório:** `github.com/matheussperes/achasobra-app`
- **`main`**: estável, mas **desatualizado em relação ao banco de
  produção** — ver §2 abaixo, é o item mais importante deste documento.
- **Branch ativa: `feat/empresas-schema`** (5 commits à frente de
  `main`, ainda sem merge) — contém a migração de empresas completa
  (SQL + refactor do app). É nela que o desenvolvimento está acontecendo
  agora.
- **Deploy web de produção:** https://achasobra-app.vercel.app (build
  automático a cada push em `main`)
- **Preview da branch:** Vercel gera automaticamente um preview de
  `feat/empresas-schema` — é **onde testar agora**, não em produção.
- **App web legado** (`achasobra`, Next.js): **aposentado**. Não escreve
  mais no banco.
- **Build nativo (Android/iOS):** não gerado ainda.

### ⚠️ 1.1 `main` está quebrado para criar anúncios com foto

O SQL da migração de empresas (`supabase/sql/006_empresas.sql`) **já foi
aplicado em produção** (banco real, não é teórico). Ele mudou a RLS do
bucket `anuncios-imagens` pra exigir path por `empresa_id`. O código que
sabe fazer isso está no **Passo 1.2**, que só existe na branch
`feat/empresas-schema` — **`main` ainda sobe fotos no path antigo
(`user_id`), que a RLS nova rejeita.**

Efeito prático: em produção agora, **criar anúncio com foto falha**
silenciosamente-ish (o resto do fluxo funciona). Isso é uma janela
conhecida e aceita (ver decisão no relatório da migração) — **fecha
assim que `feat/empresas-schema` for mergeada em `main`**. Até lá, evitar
testar criação de anúncio com foto em produção.

---

## 2. Migração de Empresas — Fase 1 (em andamento)

Mudança de schema: anúncios passam a pertencer a **empresas**
(marcenarias), não a pessoas. Marceneiro solo = empresa de 1 dono.
Motivação de produto: funcionário fotografa/cria o anúncio, mas o
WhatsApp de contato e a posse são da empresa.

**Processo seguido** (documentado em `docs/migracao-empresas/`):
investigação do schema real → SQL escrito e auditado em duas rodadas
(um furo de segurança real encontrado e corrigido antes de aplicar:
`user_id` do anúncio não era imutável, permitindo reatribuir autoria por
UPDATE) → aplicado em produção com aprovação explícita, backup e limpeza
prévia dos dados de teste → app refatorado por cima (Passo 1.2).

### O que já está feito

- ✅ **SQL aplicado em produção** (tabelas `empresas`/`empresa_membros`,
  RLS reescrita, triggers de proteção, backfill de 12 profiles → 12
  empresas de 1 dono cada, 9 anúncios com `empresa_id` preenchido).
- ✅ **Passo 1.2 implementado** na branch: `AuthContext` carrega
  `empresa`; criar anúncio grava `empresa_id` e herda cidade/estado da
  empresa; upload de fotos no path novo; "Meus Anúncios" filtra por
  empresa; WhatsApp do anúncio lido via `getWhatsAppDaEmpresa` (não mais
  do join de profile).
- ✅ **Validado manualmente**: criação de anúncio com foto testada no
  preview da branch, path do Storage conferido na URL pública —
  `anuncios-imagens/{empresa_id}/{anuncio_id}/{timestamp}-{indice}.webp`,
  confirmado correto.
- ✅ Typecheck + `expo export` (Web e Android) limpos em cada commit.

### O que falta

- [ ] **Merge de `feat/empresas-schema` em `main`** — fecha a janela do
  §1.1. Aguardando você decidir o momento (ou pedir mais teste antes).
- [ ] **Testes de vazamento via API** (RLS) — roteiro pronto em
  `docs/migracao-empresas/02-plano-passo-1.2-e-testes.md` (11 casos:
  isolamento entre empresas, proteção do dono, imutabilidade de
  `user_id`, recursão). Não executados ainda — exigem duas contas de
  teste e chamadas diretas à API, não pela UI.
- [ ] Fases 2–7 da migração (não iniciadas): tela de gestão de
  funcionários/convites, RPC de WhatsApp com trava de contatos (Fase 3),
  tela de editar empresa (Fase 4, remove a ponte `profiles_sync_empresa`).

---

## 3. O que está implementado e funcionando

### Auth completo
Login, cadastro (com WhatsApp obrigatório), completar perfil, recuperar
senha (deep link `achasobra://auth/confirm` nativo + PKCE web), editar
perfil inline, sair. Proteção de rotas central no `RouteGuard`.

### Marketplace
- Feed com grid responsivo (2 colunas mobile, 3–4 em telas largas)
- Seletor de cidade (Taubaté, Guaratinguetá, Lorena) com persistência local
- Busca livre (marca + cor/padrão) e filtros rápidos (marca, espessura),
  client-side sobre a lista já carregada
- Pull-to-refresh, skeleton de loading, estados vazios distintos
- Detalhe do anúncio em padrão e-commerce: carrossel com indicador
  "1/3", título com categoria+padrão+marca, dimensões em destaque
  (cm/mm), preço grande, card do vendedor com local de retirada (**da
  empresa**, desde a migração), CTA de WhatsApp (**número da empresa**),
  descrição

### Meus Anúncios
Lista **da empresa** (não mais só do usuário — ver §2) com badges de
status, criar/editar (marca do catálogo, autocomplete de padrão,
espessura em select, descrição com contador), excluir com confirmação,
marcar como vendido, upload de até 5 fotos comprimidas no path por
empresa.

### Perfil
View + edição inline, avatar com upload de foto, toggle de unidade de
medida (cm/mm). Editar "Empresa" aqui ainda propaga pra tabela
`empresas` via ponte temporária (§4.1 do Escopo) — normal até a Fase 4.

### Preferência universal de unidade (cm/mm)
Contexto global persistido localmente, aplicado em toda exibição e
entrada.

### Universal (Web + Android + iOS)
Mesmo código nas três plataformas.

---

## 4. Bugs corrigidos (histórico, mais novo primeiro)

1. **Storage sem pasta visível ao clicar em "anuncios-imagens"** — não
   era bug: o Dashboard só mostra a pasta do `empresa_id` (1º nível); é
   preciso clicar dentro dela pra ver a pasta do `anuncio_id` (2º
   nível) e então o arquivo. Confirmado correto via URL pública.
2. **Migração de empresas** (ver §2) — não é bem um "bug corrigido", mas
   vale registrar que a auditoria da migração pegou um furo real antes
   de qualquer coisa ir pro ar: a policy de UPDATE de `anuncios` conferia
   `empresa_id` mas não travava `user_id`, permitindo a qualquer membro
   reatribuir a autoria de um anúncio pra um UUID arbitrário. Corrigido
   com trigger (`anuncios_protege_autoria`) antes da aplicação.
3. **Feed: busca + filtros rápidos** — marca, espessura, texto livre.
4. **Detalhe do anúncio: redesign e-commerce**.
5. **Preferência cm/mm** — feature nova completa.
6. **Flash da tela de completar-perfil no login** — `AuthContext` só
   voltava `loading=true` na próxima troca de sessão, não na atual;
   `RouteGuard` decidia com profile antigo por uma fração de segundo.
7. **Tab bar sumindo ao abrir "Anunciar"** — era modal; virou aba de
   verdade (Escopo §5.3).
8. **"Adicionar foto" e "Marcar como vendido" sem efeito no Web** —
   `Alert.alert` com 2-3 botões não funciona no React Native Web.
   Substituídos por `ActionSheet`/`ConfirmDialog` próprios.
9. **Duplo toque pra abrir "Meus Anúncios" depois de "Anunciar"** — 1ª
   tentativa (modal), refeita no item 7.
10. **Deploy Vercel não gerava site** — faltava `vercel.json`.

---

## 5. Pendências conhecidas (ação do Matheus)

- [ ] **Decidir quando mergear `feat/empresas-schema` em `main`** — é a
  pendência mais urgente, fecha a janela do §1.1.
- [ ] Rodar os testes de vazamento via API antes ou logo depois do merge
  (§2).
- [ ] Variáveis de ambiente na Vercel: confirmar `EXPO_PUBLIC_WEB_URL`
  setada (usada no link do WhatsApp).
- [ ] Redirect URLs do Supabase: confirmar
  `https://achasobra-app.vercel.app/auth/confirm` e
  `achasobra://auth/confirm` cadastrados.
- [ ] Ícones finais (hoje são placeholders gerados por script).
- [ ] Testar em dispositivo físico — validação até aqui foi via bundle
  export + Web na Vercel, nenhuma sessão testou num celular real.
- [ ] EAS Build não configurado.

## 6. Pendências técnicas (dívida, não bloqueia uso)

- **Workflow de git ainda não tem branch+PR** como o app web tinha —
  mas note que a migração de empresas **já seguiu** um fluxo de branch
  isolada com portões explícitos de aprovação (investigar → escrever →
  auditar → aplicar), só que sem PR formal no GitHub ainda.
- **Push notifications**: só estrutura de client, sem backend de envio.
- **Sistema anti-fantasma**: só a camada 1 (esconder expirados no feed).
  As camadas 2/4/5 existiam no app web legado, que foi aposentado — não
  foram portadas pro nativo.
- **"1 unidade disponível"** no detalhe é texto fixo (sem coluna de
  quantidade).
- **Transferência de posse de empresa** não é possível ainda (índice
  único de dono bloqueia UPDATE simples; vai exigir function dedicada).
- **Convite de funcionário** não tem tela nem fluxo de aceite (nota
  deixada no SQL para a Fase 4 — aceite precisa de function
  `SECURITY DEFINER`, não é um insert direto).

---

## 7. Coisas que valem revisão/decisão futura

- **Mensagem do WhatsApp** mistura pedidos de rodadas diferentes (mantém
  link do anúncio, usa cidade de retirada em vez de preço). Ajustável em
  `lib/anuncios.ts#linkWhatsApp` se quiser mudar de novo.
- **Filtro de marca/espessura no feed** é client-side. Migrar pra
  server-side se o catálogo por cidade crescer muito.
- **`profiles.whatsapp` continua legível por qualquer autenticado** —
  hoje isso é inofensivo porque o app não usa mais essa coluna pra
  contato (usa `empresas.whatsapp`, mais restrito), mas o dado antigo
  ainda está lá. Fica pra uma limpeza futura se fizer sentido.

---

## 8. Como continuar a partir daqui

1. Ler `AchaSobra_App_Escopo.md` primeiro (arquitetura e decisões
   fixas, incluindo o modelo de posse por empresa em §5.9).
2. **Estar ciente do estado de branch**: trabalhar em cima de
   `feat/empresas-schema`, não `main`, até o merge acontecer.
3. Rodar local: `npm install && cp .env.example .env` (preencher a anon
   key) `&& npx expo start`.
4. Testar em dispositivo real antes de mexer em fluxos sensíveis (upload
   de foto, deep link de recuperação de senha) — nunca foi validado fora
   do bundle export.
5. Qualquer mudança de schema agora é feita **direto neste repositório**
   (`supabase/sql/`) — o app web legado não compartilha mais o banco
   como restrição de compatibilidade.
