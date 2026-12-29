ALTER TABLE "weekly_portion_packs" ADD COLUMN IF NOT EXISTS "explanation_audio_url" text;
ALTER TABLE "weekly_portion_packs" ADD COLUMN IF NOT EXISTS "book_pdf_storage_key" text;
