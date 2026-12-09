BEGIN;
CREATE TABLE public.merchant_connect_settings (
 id boolean PRIMARY KEY DEFAULT true CHECK (id),
 enabled boolean NOT NULL DEFAULT false
);
INSERT INTO public.merchant_connect_settings(id) VALUES (true);
ALTER TABLE public.merchant_connect_settings ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.merchant_connect_settings FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.merchant_connect_settings TO authenticated;
GRANT UPDATE(enabled) ON public.merchant_connect_settings TO authenticated;
CREATE POLICY mc_settings_read ON public.merchant_connect_settings FOR SELECT TO authenticated USING (true);
CREATE POLICY mc_settings_admin ON public.merchant_connect_settings FOR UPDATE TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

CREATE TABLE public.merchant_connect_threads (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
 subject text NOT NULL CHECK (char_length(btrim(subject)) BETWEEN 1 AND 200),
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.merchant_connect_messages (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 thread_id uuid NOT NULL REFERENCES public.merchant_connect_threads(id) ON DELETE CASCADE,
 sender_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
 sender_kind text NOT NULL CHECK (sender_kind IN ('admin','merchant')),
 body text NOT NULL CHECK (char_length(btrim(body)) BETWEEN 1 AND 4000),
 created_at timestamptz NOT NULL DEFAULT now(),
 read_at timestamptz
);
CREATE INDEX mc_threads_business ON public.merchant_connect_threads(business_id,created_at DESC);
CREATE INDEX mc_messages_thread ON public.merchant_connect_messages(thread_id,created_at);
ALTER TABLE public.merchant_connect_threads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.merchant_connect_messages ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.merchant_connect_threads, public.merchant_connect_messages FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.merchant_connect_threads, public.merchant_connect_messages TO authenticated;
CREATE POLICY mc_threads_read ON public.merchant_connect_threads FOR SELECT TO authenticated USING (
 (SELECT enabled FROM public.merchant_connect_settings WHERE id)
 AND (public.has_role(auth.uid(),'admin') OR business_id = public.current_business_id())
);
CREATE POLICY mc_messages_read ON public.merchant_connect_messages FOR SELECT TO authenticated USING (
 EXISTS (SELECT 1 FROM public.merchant_connect_threads t WHERE t.id = thread_id)
);

CREATE FUNCTION public.mc_send(p_business_ids uuid[], p_subject text, p_body text)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE b uuid; tid uuid; n integer := 0;
BEGIN
 IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Forbidden'; END IF;
 IF NOT COALESCE((SELECT enabled FROM public.merchant_connect_settings WHERE id),false) THEN RAISE EXCEPTION 'Messaging disabled'; END IF;
 IF coalesce(cardinality(p_business_ids),0) NOT BETWEEN 1 AND 500 THEN RAISE EXCEPTION 'Select 1 to 500 recipients'; END IF;
 FOR b IN SELECT DISTINCT unnest(p_business_ids) LOOP
  IF NOT EXISTS (SELECT 1 FROM public.businesses WHERE id=b AND NOT is_suspended AND deletion_scheduled_at IS NULL) THEN RAISE EXCEPTION 'Invalid recipient'; END IF;
  INSERT INTO public.merchant_connect_threads(business_id,subject) VALUES (b,btrim(p_subject)) RETURNING id INTO tid;
  INSERT INTO public.merchant_connect_messages(thread_id,sender_id,sender_kind,body) VALUES(tid,auth.uid(),'admin',btrim(p_body));
  n := n+1;
 END LOOP;
 RETURN n;
END $$;

CREATE FUNCTION public.mc_reply(p_thread_id uuid,p_body text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE bid uuid; mid uuid; admin boolean;
BEGIN
 IF auth.uid() IS NULL OR NOT COALESCE((SELECT enabled FROM public.merchant_connect_settings WHERE id),false) THEN RAISE EXCEPTION 'Forbidden'; END IF;
 admin := public.has_role(auth.uid(),'admin');
 SELECT t.business_id INTO bid FROM public.merchant_connect_threads t JOIN public.businesses b ON b.id=t.business_id WHERE t.id=p_thread_id AND NOT b.is_suspended AND b.deletion_scheduled_at IS NULL;
 IF bid IS NULL OR (NOT admin AND bid IS DISTINCT FROM public.current_business_id()) THEN RAISE EXCEPTION 'Forbidden'; END IF;
 INSERT INTO public.merchant_connect_messages(thread_id,sender_id,sender_kind,body) VALUES(p_thread_id,auth.uid(),CASE WHEN admin THEN 'admin' ELSE 'merchant' END,btrim(p_body)) RETURNING id INTO mid;
 RETURN mid;
END $$;

CREATE FUNCTION public.mc_mark_read(p_thread_id uuid,p_message_ids uuid[])
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE bid uuid; admin boolean;
BEGIN
 IF auth.uid() IS NULL OR NOT COALESCE((SELECT enabled FROM public.merchant_connect_settings WHERE id),false) THEN RAISE EXCEPTION 'Forbidden'; END IF;
 admin := public.has_role(auth.uid(),'admin');
 SELECT business_id INTO bid FROM public.merchant_connect_threads WHERE id=p_thread_id;
 IF bid IS NULL OR (NOT admin AND bid IS DISTINCT FROM public.current_business_id()) THEN RAISE EXCEPTION 'Forbidden'; END IF;
 UPDATE public.merchant_connect_messages SET read_at=now() WHERE thread_id=p_thread_id AND id=ANY(p_message_ids) AND read_at IS NULL AND sender_kind=CASE WHEN admin THEN 'merchant' ELSE 'admin' END;
END $$;
REVOKE ALL ON FUNCTION public.mc_send(uuid[],text,text), public.mc_reply(uuid,text), public.mc_mark_read(uuid,uuid[]) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.mc_send(uuid[],text,text), public.mc_reply(uuid,text), public.mc_mark_read(uuid,uuid[]) TO authenticated;
ALTER PUBLICATION supabase_realtime ADD TABLE public.merchant_connect_threads, public.merchant_connect_messages;
COMMIT;
