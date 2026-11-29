-- Link a Poonam event to one gallery album (shown as "View Gallery" on the
-- event details screen). Deleting the album just clears the link.
ALTER TABLE public.poonams
  ADD COLUMN IF NOT EXISTS gallery_id bigint
  REFERENCES public.galleries (id) ON DELETE SET NULL;

-- Make the API see the new column/relationship immediately.
NOTIFY pgrst, 'reload schema';
