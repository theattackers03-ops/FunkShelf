-- Allow every bubble shape offered by the current FunkShelf chat UI.
-- Keep the database allow-list in sync with src/SocialHub.tsx.
ALTER TABLE public.conversation_preferences
  DROP CONSTRAINT IF EXISTS conversation_preferences_bubble_shape_check;

ALTER TABLE public.conversation_preferences
  ADD CONSTRAINT conversation_preferences_bubble_shape_check
  CHECK (
    bubble_shape = ANY (ARRAY[
      'classic'::text,
      'rounded'::text,
      'square'::text,
      'cloud'::text,
      'pill'::text,
      'soft'::text,
      'notch'::text,
      'double'::text,
      'glass'::text,
      'gradient'::text,
      'comic'::text,
      'outline'::text,
      'heart'::text,
      'ticket'::text,
      'whee-sketch'::text,
      'chimney-santa'::text,
      'cozy-elf'::text,
      'snowman'::text,
      'golden-holly'::text,
      'jolly-santa'::text
    ])
  ) NOT VALID;

ALTER TABLE public.conversation_preferences
  VALIDATE CONSTRAINT conversation_preferences_bubble_shape_check;
