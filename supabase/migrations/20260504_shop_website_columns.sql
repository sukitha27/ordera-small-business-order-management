-- Public shop website columns
-- Adds branding + contact + theme fields to businesses table
-- so the public order form can render as a full mini-website

ALTER TABLE public.businesses
  ADD COLUMN IF NOT EXISTS tagline text,
  ADD COLUMN IF NOT EXISTS about_text text,
  ADD COLUMN IF NOT EXISTS working_hours text,
  ADD COLUMN IF NOT EXISTS whatsapp_number text,
  ADD COLUMN IF NOT EXISTS facebook_url text,
  ADD COLUMN IF NOT EXISTS instagram_url text,
  ADD COLUMN IF NOT EXISTS theme_color text NOT NULL DEFAULT '#6366f1';

-- Verify
SELECT column_name, data_type, column_default
FROM information_schema.columns
WHERE table_name = 'businesses'
AND column_name IN (
  'tagline', 'about_text', 'working_hours',
  'whatsapp_number', 'facebook_url', 'instagram_url', 'theme_color'
)
ORDER BY ordinal_position;