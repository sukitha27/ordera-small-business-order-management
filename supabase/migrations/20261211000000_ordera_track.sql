BEGIN;
CREATE TABLE public.order_tracking_links (
 order_id uuid PRIMARY KEY REFERENCES public.orders(id) ON DELETE CASCADE,
 token uuid NOT NULL UNIQUE DEFAULT gen_random_uuid(),
 enabled boolean NOT NULL DEFAULT true,
 show_items boolean NOT NULL DEFAULT false,
 show_payment boolean NOT NULL DEFAULT false,
 show_contact boolean NOT NULL DEFAULT false,
 created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.order_tracking_links ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.order_tracking_links FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.order_tracking_links TO authenticated;
CREATE POLICY tracking_owner ON public.order_tracking_links FOR ALL TO authenticated
 USING (EXISTS (SELECT 1 FROM public.orders o JOIN public.businesses b ON b.id=o.business_id WHERE o.id=order_id AND b.user_id=auth.uid() AND NOT b.is_suspended AND NOT o.is_inquiry))
 WITH CHECK (EXISTS (SELECT 1 FROM public.orders o JOIN public.businesses b ON b.id=o.business_id WHERE o.id=order_id AND b.user_id=auth.uid() AND NOT b.is_suspended AND NOT o.is_inquiry));
CREATE FUNCTION public.track_order(p_token uuid) RETURNS jsonb
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
 SELECT jsonb_build_object(
 'reference',o.order_number,'status',o.status,'created_at',o.created_at,
 'business_name',b.business_name,'logo_url',b.logo_url,'theme_color',b.theme_color,
 'courier',o.courier,'waybill',o.waybill_number,
 'contact',CASE WHEN l.show_contact THEN b.whatsapp_number END,
 'payment',CASE WHEN l.show_payment THEN jsonb_build_object('method',o.payment_method,'status',o.payment_status,'total',o.total) END,
 'items',CASE WHEN l.show_items THEN (SELECT coalesce(jsonb_agg(jsonb_build_object('name',i.product_name,'quantity',i.quantity) ORDER BY i.created_at),'[]'::jsonb) FROM public.order_items i WHERE i.order_id=o.id AND i.business_id=o.business_id) END,
 'events',(SELECT coalesce(jsonb_agg(jsonb_build_object('status',e.to_value,'at',e.created_at) ORDER BY e.created_at),'[]'::jsonb) FROM public.order_events e WHERE e.order_id=o.id AND e.business_id=o.business_id AND e.event_type IN ('created','status_changed') AND e.to_value IN ('pending','confirmed','packed','shipped','delivered','cancelled'))
 )
 FROM public.order_tracking_links l JOIN public.orders o ON o.id=l.order_id JOIN public.businesses b ON b.id=o.business_id
 WHERE l.token=p_token AND l.enabled AND NOT b.is_suspended AND b.deletion_scheduled_at IS NULL AND NOT o.is_inquiry;
 $$;
REVOKE ALL ON FUNCTION public.track_order(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.track_order(uuid) TO anon, authenticated;
COMMIT;
