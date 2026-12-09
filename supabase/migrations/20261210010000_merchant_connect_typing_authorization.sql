BEGIN;
CREATE POLICY mc_typing_receive ON realtime.messages FOR SELECT TO authenticated USING (extension = 'broadcast' AND EXISTS (SELECT 1 FROM public.merchant_connect_threads t WHERE 'mc-typing:' || t.id::text = (SELECT realtime.topic())));
CREATE POLICY mc_typing_send ON realtime.messages FOR INSERT TO authenticated WITH CHECK (extension = 'broadcast' AND EXISTS (SELECT 1 FROM public.merchant_connect_threads t WHERE 'mc-typing:' || t.id::text = (SELECT realtime.topic())));
COMMIT;
