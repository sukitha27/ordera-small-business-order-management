-- Non-destructive emergency rollback: preserve all conversations.
UPDATE public.merchant_connect_settings SET enabled=false WHERE id;
-- Roll back frontend deployment separately. Do not drop tables containing messages.
