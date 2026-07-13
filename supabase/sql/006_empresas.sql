-- ============================================================================
-- AchaSobra — SQL 006: Empresas (Fase 1, Passo 1.1)
--
-- Anúncios passam a pertencer a EMPRESAS (marcenarias) com membros
-- (dono/funcionario). Marceneiro solo = empresa de 1 pessoa. Não existe
-- usuário sem empresa.
--
-- COMO RODAR: Supabase Dashboard → SQL Editor → colar o arquivo INTEIRO →
-- Run. Tudo roda numa ÚNICA transação: se qualquer passo falhar, nada é
-- aplicado (sem banco meio migrado).
--
-- PRÉ-REQUISITOS ANTES DE RODAR:
--   1. Backup feito (Dashboard → Database → Backups).
--   2. Anúncios de teste apagados pela UI E os arquivos do bucket
--      anuncios-imagens apagados pelo Dashboard (Storage browser roda com
--      service role, ignora RLS). Bucket vazio ⇒ zero superfície legada,
--      sem ponte nas policies, e o backfill de anuncios vira no-op seguro.
--      O bucket `avatares` NÃO é tocado.
--
-- CONTEXTO: o app Next.js legado foi aposentado (Fase 0.5). O único
-- cliente do banco é o app Expo. Por isso NÃO existe aqui o trigger de
-- retrocompatibilidade de INSERT que constava do plano original.
-- ============================================================================

BEGIN;

-- ----------------------------------------------------------------------------
-- 1. Tabelas novas
-- ----------------------------------------------------------------------------

CREATE TABLE public.empresas (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  -- nome/whatsapp/cidade/estado nascem NULL no signup e são preenchidos
  -- pela sincronia profile→empresa quando o dono completa o perfil.
  nome       text,
  whatsapp   text,
  cidade     text,
  estado     text,
  -- Nullable + SET NULL de propósito: com NOT NULL, deletar o auth.user
  -- criador travaria no FK. criada_por é histórico, não autorização —
  -- quem manda é empresa_membros.papel.
  criada_por uuid REFERENCES auth.users (id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.empresa_membros (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id uuid NOT NULL REFERENCES public.empresas (id) ON DELETE CASCADE,
  user_id    uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  papel      text NOT NULL CHECK (papel IN ('dono', 'funcionario')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (empresa_id, user_id)
);

CREATE INDEX empresa_membros_user_id_idx    ON public.empresa_membros (user_id);
CREATE INDEX empresa_membros_empresa_id_idx ON public.empresa_membros (empresa_id);

-- Um dono por empresa, ponto.
--
-- Consequências deliberadas deste índice:
--  (a) Transferência de posse futura NÃO será um UPDATE simples: dois donos
--      transitórios violam o índice. Vai exigir uma function dedicada que
--      faça o swap na mesma transação (rebaixa um, promove o outro), via
--      service role. Fica para a fase de gestão de membros.
--  (b) Se o auth.user do dono for deletado, o CASCADE de empresa_membros
--      deixa a empresa acéfala com anúncios vivos. Risco teórico hoje —
--      não existe tela de deletar conta; o trigger protege_dono abaixo
--      bloqueia a remoção vinda de clientes autenticados, e deleção
--      administrativa (service role) é consciente por definição.
CREATE UNIQUE INDEX empresa_um_dono ON public.empresa_membros (empresa_id)
  WHERE papel = 'dono';

-- ----------------------------------------------------------------------------
-- 2. anuncios.empresa_id
--    user_id PERMANECE: é o registro de quem fisicamente criou o anúncio.
--    NOT NULL só depois do backfill (seção 4).
-- ----------------------------------------------------------------------------

ALTER TABLE public.anuncios
  ADD COLUMN empresa_id uuid REFERENCES public.empresas (id);

CREATE INDEX anuncios_empresa_id_idx ON public.anuncios (empresa_id);

-- ----------------------------------------------------------------------------
-- 3. Funções de autorização (SECURITY DEFINER)
--
--    ⚠️ Policy em empresa_membros que consulta empresa_membros = recursão
--    infinita. Estas funções rodam como o dono da function (fora da RLS),
--    quebrando o ciclo. Nunca usar subquery direta em empresa_membros
--    dentro de uma policy.
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.eh_membro(_empresa_id uuid)
RETURNS boolean
LANGUAGE sql SECURITY DEFINER SET search_path = public STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM empresa_membros
    WHERE empresa_id = _empresa_id AND user_id = auth.uid()
  );
$$;

CREATE OR REPLACE FUNCTION public.eh_dono(_empresa_id uuid)
RETURNS boolean
LANGUAGE sql SECURITY DEFINER SET search_path = public STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM empresa_membros
    WHERE empresa_id = _empresa_id AND user_id = auth.uid()
      AND papel = 'dono'
  );
$$;

-- Variante para as policies do Storage, onde a "empresa" chega como o
-- primeiro segmento do path (texto). O cast é protegido de propósito:
-- se um dia entrar pasta não-UUID no bucket, um cast direto faria a
-- policy DAR ERRO (bloqueando o bucket inteiro) em vez de negar — aqui
-- ela nega e segue.
CREATE OR REPLACE FUNCTION public.eh_membro_pasta(_pasta text)
RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public STABLE
AS $$
DECLARE
  _id uuid;
BEGIN
  BEGIN
    _id := _pasta::uuid;
  EXCEPTION WHEN others THEN
    RETURN false;
  END;
  RETURN public.eh_membro(_id);
END;
$$;

-- ----------------------------------------------------------------------------
-- 4. Backfill: cada profile vira uma empresa de 1 dono; cada anúncio
--    recebe a empresa do seu criador.
-- ----------------------------------------------------------------------------

WITH novas_empresas AS (
  INSERT INTO public.empresas (nome, whatsapp, cidade, estado, criada_por)
  SELECT
    COALESCE(NULLIF(p.empresa, ''), p.nome),  -- nome fantasia > nome pessoal
    p.whatsapp,                               -- 5 de 12 são NULL — esperado;
    p.cidade,                                 -- o app tem fallback de UI e o
    p.estado,                                 -- completar-perfil já exige
    p.id
  FROM public.profiles p
  RETURNING id, criada_por
)
INSERT INTO public.empresa_membros (empresa_id, user_id, papel)
SELECT id, criada_por, 'dono'
FROM novas_empresas;

UPDATE public.anuncios a
   SET empresa_id = em.empresa_id
  FROM public.empresa_membros em
 WHERE em.user_id = a.user_id
   AND em.papel   = 'dono'
   AND a.empresa_id IS NULL;

-- Guarda: NOT NULL só se o backfill cobriu 100% (diagnóstico apontou
-- 0 anúncios órfãos, mas a guarda fica — se falhar, a transação inteira
-- reverte e nada é aplicado).
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.anuncios WHERE empresa_id IS NULL) THEN
    RAISE EXCEPTION 'Backfill incompleto: existem anuncios sem empresa_id';
  END IF;
END $$;

ALTER TABLE public.anuncios
  ALTER COLUMN empresa_id SET NOT NULL;

-- ----------------------------------------------------------------------------
-- 5. Trigger de signup — ESTENDE o handle_new_user existente.
--    Mantém o INSERT em profiles (com o ON CONFLICT original) e adiciona
--    empresa + vínculo de dono, tudo na mesma transação do signup.
--    Já era SECURITY DEFINER; ganha o SET search_path que faltava.
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $function$
DECLARE
  _empresa_id uuid;
BEGIN
  INSERT INTO public.profiles (id) VALUES (NEW.id)
  ON CONFLICT (id) DO NOTHING;

  -- Idempotente no mesmo espírito do ON CONFLICT acima: se por qualquer
  -- motivo o usuário já tiver vínculo, não cria segunda empresa.
  IF NOT EXISTS (
    SELECT 1 FROM public.empresa_membros WHERE user_id = NEW.id
  ) THEN
    INSERT INTO public.empresas (criada_por)
    VALUES (NEW.id)
    RETURNING id INTO _empresa_id;

    INSERT INTO public.empresa_membros (empresa_id, user_id, papel)
    VALUES (_empresa_id, NEW.id, 'dono');
  END IF;

  RETURN NEW;
END;
$function$;

-- ----------------------------------------------------------------------------
-- 6. Sincronia profile → empresa (⚠️ PONTE TEMPORÁRIA — remover na Fase 4)
--
--    Enquanto não existe tela de editar empresa, os dados dela espelham o
--    profile do DONO a cada UPDATE (mesma regra de nome do backfill).
--    Cobre inclusive o cadastro do app Expo, que grava o WhatsApp via
--    UPDATE em profiles logo após o signup.
--    NÃO criar o trigger inverso (empresa → profile): loop.
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.sync_profile_para_empresa()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  UPDATE public.empresas e
     SET nome     = COALESCE(NULLIF(NEW.empresa, ''), NEW.nome),
         whatsapp = NEW.whatsapp,
         cidade   = NEW.cidade,
         estado   = NEW.estado
   WHERE e.id IN (
     SELECT empresa_id FROM public.empresa_membros
     WHERE user_id = NEW.id AND papel = 'dono'
   );
  RETURN NEW;
END;
$$;

CREATE TRIGGER profiles_sync_empresa
  AFTER UPDATE ON public.profiles
  FOR EACH ROW
  WHEN (
    OLD.nome     IS DISTINCT FROM NEW.nome
    OR OLD.empresa  IS DISTINCT FROM NEW.empresa
    OR OLD.whatsapp IS DISTINCT FROM NEW.whatsapp
    OR OLD.cidade   IS DISTINCT FROM NEW.cidade
    OR OLD.estado   IS DISTINCT FROM NEW.estado
  )
  EXECUTE FUNCTION public.sync_profile_para_empresa();

-- ----------------------------------------------------------------------------
-- 7. Proteção do dono — trigger, não policy nem CHECK.
--    Policy não impede o PRÓPRIO dono de se deletar (ele passa no eh_dono);
--    CHECK não enxerga DELETE. O trigger fecha os dois casos.
--
--    A linha do dono é IMUTÁVEL para clientes autenticados: além de não
--    remover/rebaixar, também não pode trocar user_id (seria transferir a
--    posse por UPDATE, contornando a regra de que transferência exige
--    função dedicada) nem empresa_id (moveria o dono de empresa, deixando
--    a original acéfala).
--
--    Exceção: operações administrativas (service role / SQL Editor) têm
--    auth.uid() NULL e passam — sem isso, deletar um usuário pelo
--    Dashboard falharia no CASCADE de empresa_membros (trigger não é RLS:
--    service role NÃO pula trigger).
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.protege_dono()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    -- service role / postgres: sem proteção (operação administrativa)
    IF TG_OP = 'DELETE' THEN RETURN OLD; ELSE RETURN NEW; END IF;
  END IF;

  IF TG_OP = 'DELETE' THEN
    IF OLD.papel = 'dono' THEN
      RAISE EXCEPTION 'O dono da empresa não pode ser removido';
    END IF;
    RETURN OLD;
  END IF;

  IF OLD.papel = 'dono' THEN
    IF NEW.papel IS DISTINCT FROM 'dono' THEN
      RAISE EXCEPTION 'O dono da empresa não pode ser rebaixado';
    END IF;
    IF NEW.user_id IS DISTINCT FROM OLD.user_id THEN
      RAISE EXCEPTION 'Transferência de posse não é permitida por UPDATE direto';
    END IF;
    IF NEW.empresa_id IS DISTINCT FROM OLD.empresa_id THEN
      RAISE EXCEPTION 'O vínculo do dono não pode mudar de empresa';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER empresa_membros_protege_dono
  BEFORE UPDATE OR DELETE ON public.empresa_membros
  FOR EACH ROW
  EXECUTE FUNCTION public.protege_dono();

-- ----------------------------------------------------------------------------
-- 8. RLS das tabelas novas
-- ----------------------------------------------------------------------------

ALTER TABLE public.empresas        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.empresa_membros ENABLE ROW LEVEL SECURITY;

-- empresas: leitura ampla (o detalhe do anúncio mostra nome/cidade do
-- vendedor). Nenhuma policy de INSERT (só o trigger SECURITY DEFINER cria)
-- e nenhuma de DELETE (ninguém apaga empresa pelo client).
CREATE POLICY "Empresas visíveis para autenticados"
  ON public.empresas FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "Dono atualiza a empresa"
  ON public.empresas FOR UPDATE TO authenticated
  USING (public.eh_dono(id))
  WITH CHECK (public.eh_dono(id));

-- empresa_membros: membros se enxergam; gestão é só do dono.
CREATE POLICY "Membro vê os membros da empresa"
  ON public.empresa_membros FOR SELECT TO authenticated
  USING (public.eh_membro(empresa_id));

-- NOTA PARA A FASE 4 (convites): esta policy cobre o dono convidando.
-- O ACEITE do convite pelo funcionário é auto-inserção — não passa aqui.
-- Vai exigir uma function SECURITY DEFINER (ex.: aceitar_convite(token))
-- que valida o convite e insere por fora da RLS. Não é um .insert() direto.
CREATE POLICY "Dono adiciona membros"
  ON public.empresa_membros FOR INSERT TO authenticated
  WITH CHECK (public.eh_dono(empresa_id));

CREATE POLICY "Dono atualiza membros"
  ON public.empresa_membros FOR UPDATE TO authenticated
  USING (public.eh_dono(empresa_id))
  WITH CHECK (public.eh_dono(empresa_id));

CREATE POLICY "Dono remove membros"
  ON public.empresa_membros FOR DELETE TO authenticated
  USING (public.eh_dono(empresa_id));

-- ----------------------------------------------------------------------------
-- 9. RLS de anuncios — REESCRITA (drop das 5 existentes, nomes exatos do
--    diagnóstico, e recriação no modelo de empresa).
-- ----------------------------------------------------------------------------

DROP POLICY "Marketplace público"            ON public.anuncios;
DROP POLICY "Dono lê próprios anúncios"      ON public.anuncios;
DROP POLICY "Usuário cria anúncio"           ON public.anuncios;
DROP POLICY "Usuário edita próprio anúncio"  ON public.anuncios;
DROP POLICY "Usuário exclui próprio anúncio" ON public.anuncios;

-- Feed: comportamento idêntico ao atual (role public preservada).
CREATE POLICY "Marketplace público"
  ON public.anuncios FOR SELECT
  USING (status <> 'vendido');

-- Substitui "Dono lê próprios anúncios": sem esta, a tela Meus Anúncios
-- perde os vendidos/expirados.
CREATE POLICY "Membro lê anúncios da empresa"
  ON public.anuncios FOR SELECT TO authenticated
  USING (public.eh_membro(empresa_id));

-- user_id = auth.uid() mantém a autoria verdadeira: membro assina o que
-- ele mesmo cria, não em nome de outro.
CREATE POLICY "Membro cria anúncio da empresa"
  ON public.anuncios FOR INSERT TO authenticated
  WITH CHECK (public.eh_membro(empresa_id) AND auth.uid() = user_id);

CREATE POLICY "Membro edita anúncios da empresa"
  ON public.anuncios FOR UPDATE TO authenticated
  USING (public.eh_membro(empresa_id))
  WITH CHECK (public.eh_membro(empresa_id));

-- user_id é dado de PROVENIÊNCIA (quem fisicamente criou) e não pode ser
-- reatribuído por UPDATE. A policy acima não alcança isso: WITH CHECK só
-- enxerga o valor novo, não compara com o antigo — imutabilidade de campo
-- é trabalho de trigger (mesma razão do protege_dono, seção 7). Sem este
-- trigger, qualquer membro poderia reescrever a autoria de um anúncio da
-- empresa para um UUID arbitrário.
CREATE OR REPLACE FUNCTION public.protege_autoria_anuncio()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN NEW; -- operação administrativa (service role / SQL Editor)
  END IF;

  IF NEW.user_id IS DISTINCT FROM OLD.user_id THEN
    RAISE EXCEPTION 'user_id do anúncio não pode ser alterado por UPDATE';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER anuncios_protege_autoria
  BEFORE UPDATE ON public.anuncios
  FOR EACH ROW
  EXECUTE FUNCTION public.protege_autoria_anuncio();

CREATE POLICY "Membro exclui anúncios da empresa"
  ON public.anuncios FOR DELETE TO authenticated
  USING (public.eh_membro(empresa_id));

-- ----------------------------------------------------------------------------
-- 10. Storage: escrita do bucket anuncios-imagens passa a ser por EMPRESA.
--     Novo path usado pelo app (Passo 1.2): {empresa_id}/{anuncio_id}/....
--     Leitura pública não muda. Bucket `avatares` NÃO muda (avatar é pessoal).
--
--     SEM ponte legada: pré-requisito nº 2 do cabeçalho garante bucket
--     vazio antes desta migração (anúncios de teste + arquivos apagados
--     pelo Dashboard, que roda com service role e ignora RLS).
-- ----------------------------------------------------------------------------

DROP POLICY "anuncios-imagens: upload na propria pasta"   ON storage.objects;
DROP POLICY "anuncios-imagens: atualiza na propria pasta" ON storage.objects;
DROP POLICY "anuncios-imagens: exclui na propria pasta"   ON storage.objects;

CREATE POLICY "anuncios-imagens: upload da empresa"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'anuncios-imagens'
    AND public.eh_membro_pasta((storage.foldername(name))[1])
  );

CREATE POLICY "anuncios-imagens: atualiza da empresa"
  ON storage.objects FOR UPDATE TO authenticated
  USING (
    bucket_id = 'anuncios-imagens'
    AND public.eh_membro_pasta((storage.foldername(name))[1])
  );

CREATE POLICY "anuncios-imagens: exclui da empresa"
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'anuncios-imagens'
    AND public.eh_membro_pasta((storage.foldername(name))[1])
  );

COMMIT;

-- ============================================================================
-- Pós-aplicação (fora da transação, opcional): sanity checks de leitura.
--
--   SELECT count(*) FROM empresas;                       -- = nº de profiles
--   SELECT count(*) FROM empresa_membros;                -- idem, todos 'dono'
--   SELECT count(*) FROM anuncios WHERE empresa_id IS NULL;  -- 0
--   SELECT e.nome, e.whatsapp, e.cidade FROM empresas e;     -- espelho dos profiles
-- ============================================================================
