-- Entertainment Hub: hardening incremental del CMS y auditoría.
-- Seguro para ejecutar más de una vez.

ALTER TABLE public.editorial_content
  ADD COLUMN IF NOT EXISTS slug text,
  ADD COLUMN IF NOT EXISTS metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS sort_order integer NOT NULL DEFAULT 0;

ALTER TABLE public.learning_paths
  ADD COLUMN IF NOT EXISTS slug text,
  ADD COLUMN IF NOT EXISTS objectives text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS estimated_minutes integer,
  ADD COLUMN IF NOT EXISTS content_ids uuid[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS sort_order integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

CREATE UNIQUE INDEX IF NOT EXISTS editorial_content_slug_unique
  ON public.editorial_content(slug) WHERE slug IS NOT NULL AND slug <> '';
CREATE UNIQUE INDEX IF NOT EXISTS learning_paths_slug_unique
  ON public.learning_paths(slug) WHERE slug IS NOT NULL AND slug <> '';

CREATE OR REPLACE FUNCTION public.validate_editorial_parent()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE parent_type text;
BEGIN
  IF NEW.content_type = 'category' THEN
    IF NEW.parent_id IS NOT NULL THEN
      RAISE EXCEPTION 'Una categoría no puede tener elemento superior';
    END IF;
    RETURN NEW;
  END IF;
  IF NEW.parent_id IS NULL THEN
    RAISE EXCEPTION 'Este nivel requiere un elemento superior';
  END IF;
  SELECT content_type INTO parent_type
  FROM public.editorial_content WHERE id = NEW.parent_id;
  IF parent_type IS NULL THEN
    RAISE EXCEPTION 'El elemento superior no existe';
  END IF;
  IF (NEW.content_type = 'topic' AND parent_type <> 'category')
    OR (NEW.content_type = 'subtopic' AND parent_type <> 'topic')
    OR (NEW.content_type = 'concept' AND parent_type <> 'subtopic') THEN
    RAISE EXCEPTION 'La jerarquía debe ser categoría → tema → subtema → concepto';
  END IF;
  IF TG_OP = 'UPDATE' AND NEW.id = NEW.parent_id THEN
    RAISE EXCEPTION 'Un contenido no puede ser su propio elemento superior';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS editorial_parent_validation ON public.editorial_content;
CREATE TRIGGER editorial_parent_validation
BEFORE INSERT OR UPDATE OF content_type, parent_id ON public.editorial_content
FOR EACH ROW EXECUTE PROCEDURE public.validate_editorial_parent();

CREATE OR REPLACE FUNCTION public.audit_editorial_change()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE actor_email_value text; target_id_value uuid; target_title text; action_value text;
BEGIN
  SELECT email INTO actor_email_value FROM auth.users WHERE id = auth.uid();
  IF TG_OP = 'DELETE' THEN
    target_id_value := OLD.id; target_title := OLD.title; action_value := 'Contenido editorial eliminado';
  ELSIF TG_OP = 'INSERT' THEN
    target_id_value := NEW.id; target_title := NEW.title; action_value := 'Contenido editorial creado';
  ELSE
    target_id_value := NEW.id; target_title := NEW.title; action_value := 'Contenido editorial actualizado';
  END IF;
  INSERT INTO public.admin_activity(actor_id,actor_email,action,target_id,details)
  VALUES(auth.uid(),actor_email_value,action_value,target_id_value,target_title);
  IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS audit_editorial_content_change ON public.editorial_content;
CREATE TRIGGER audit_editorial_content_change
AFTER INSERT OR UPDATE OR DELETE ON public.editorial_content
FOR EACH ROW EXECUTE PROCEDURE public.audit_editorial_change();

CREATE OR REPLACE FUNCTION public.audit_learning_path_change()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE actor_email_value text; target_id_value uuid; target_title text; action_value text;
BEGIN
  SELECT email INTO actor_email_value FROM auth.users WHERE id = auth.uid();
  IF TG_OP = 'DELETE' THEN
    target_id_value := OLD.id; target_title := OLD.title; action_value := 'Ruta de aprendizaje eliminada';
  ELSIF TG_OP = 'INSERT' THEN
    target_id_value := NEW.id; target_title := NEW.title; action_value := 'Ruta de aprendizaje creada';
  ELSE
    target_id_value := NEW.id; target_title := NEW.title; action_value := 'Ruta de aprendizaje actualizada';
  END IF;
  INSERT INTO public.admin_activity(actor_id,actor_email,action,target_id,details)
  VALUES(auth.uid(),actor_email_value,action_value,target_id_value,target_title);
  IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS audit_learning_path_change ON public.learning_paths;
CREATE TRIGGER audit_learning_path_change
AFTER INSERT OR UPDATE OR DELETE ON public.learning_paths
FOR EACH ROW EXECUTE PROCEDURE public.audit_learning_path_change();

CREATE OR REPLACE FUNCTION public.set_editorial_updated_at()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS editorial_content_updated_at ON public.editorial_content;
CREATE TRIGGER editorial_content_updated_at BEFORE UPDATE ON public.editorial_content
FOR EACH ROW EXECUTE PROCEDURE public.set_editorial_updated_at();
DROP TRIGGER IF EXISTS learning_paths_updated_at ON public.learning_paths;
CREATE TRIGGER learning_paths_updated_at BEFORE UPDATE ON public.learning_paths
FOR EACH ROW EXECUTE PROCEDURE public.set_editorial_updated_at();

-- Mantener la actividad administrativa privada.
ALTER TABLE public.admin_activity ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admins can read activity" ON public.admin_activity;
CREATE POLICY "Admins can read activity" ON public.admin_activity
FOR SELECT TO authenticated USING (public.current_user_is_admin());

-- La interfaz no debe dar a entender que una suspensión elimina o revoca
-- credenciales de autenticación: el control de acceso se aplica por RLS y la app.
