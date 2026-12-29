ALTER TABLE "courses" DROP CONSTRAINT "courses_status_check";--> statement-breakpoint
ALTER TABLE "mutoon_books" ADD COLUMN "display_order" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "mutoon_books" ADD COLUMN "cover_image_url" text;--> statement-breakpoint
ALTER TABLE "mutoon_books" ADD COLUMN "is_active" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "courses" ADD COLUMN "order_index" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "weekly_portion_packs" ADD COLUMN IF NOT EXISTS "explanation_audio_url" text;--> statement-breakpoint
ALTER TABLE "weekly_portion_packs" ADD COLUMN IF NOT EXISTS "book_pdf_storage_key" text;--> statement-breakpoint
ALTER TABLE "courses" ADD CONSTRAINT "courses_status_check" CHECK (status IN ('active','completed','upcoming'));
--> statement-breakpoint

WITH defaults (
  title,
  arabic_title,
  author,
  arabic_author,
  discipline,
  item_count,
  display_order,
  title_aliases,
  summary
) AS (
  VALUES
    (
      'Nawaaqid Al-Islam',
      'نواقض الإسلام',
      'Muhammad ibn Abd Al-Wahhab',
      'محمد بن عبد الوهاب',
      'Aqeedah',
      10,
      1,
      ARRAY['nawaaqidalislam', 'nawaqidalislam', 'nullifiersofislam'],
      'Nullifiers of Islam.'
    ),
    (
      'Al-Qawaa''id Al-Arba''',
      'القواعد الأربع',
      'Muhammad ibn Abd Al-Wahhab',
      'محمد بن عبد الوهاب',
      'Aqeedah',
      4,
      2,
      ARRAY['alqawaaidal arbaa', 'alqawaidal arba', 'fourfundamentalprinciples'],
      'Four Fundamental Principles.'
    ),
    (
      'Al-Usool Ath-Thalaathah',
      'الأصول الثلاثة',
      'Muhammad ibn Abd Al-Wahhab',
      'محمد بن عبد الوهاب',
      'Aqeedah',
      3,
      3,
      ARRAY['alusoolaththalaathah', 'usooluththalatha', 'threefundamentalprinciples'],
      'Three Fundamental Principles.'
    ),
    (
      'Al-Arba''een An-Nawawiyyah',
      'الأربعون النووية',
      'Yahya ibn Sharaf An-Nawawi',
      'يحيى بن شرف النووي',
      'Hadith',
      40,
      4,
      ARRAY['alarbaeenannawawiyyah', 'alarbaeenannawawiyya', 'fortyahadithofimamannawawi'],
      '40 Ahadith of Imam An-Nawawi.'
    )
),
missing AS (
  SELECT d.*
  FROM defaults d
  WHERE NOT EXISTS (
    SELECT 1
    FROM mutoon_books m
    WHERE lower(regexp_replace(m.title, '[^a-z0-9]', '', 'g')) = ANY(d.title_aliases)
       OR lower(regexp_replace(m.title, '[^a-z0-9]', '', 'g')) =
          lower(regexp_replace(d.title, '[^a-z0-9]', '', 'g'))
       OR m.arabic_title = d.arabic_title
  )
)
INSERT INTO mutoon_books (
  title,
  arabic_title,
  author,
  arabic_author,
  discipline,
  level,
  total_sections,
  total_lines_or_items,
  summary,
  display_order,
  is_active
)
SELECT
  title,
  arabic_title,
  author,
  arabic_author,
  discipline,
  'Foundational',
  1,
  item_count,
  summary,
  display_order,
  true
FROM missing;
--> statement-breakpoint

WITH defaults (title, arabic_title, item_order, title_aliases) AS (
  VALUES
    ('Nawaaqid Al-Islam', 'نواقض الإسلام', 1, ARRAY['nawaaqidalislam', 'nawaqidalislam', 'nullifiersofislam']),
    ('Al-Qawaa''id Al-Arba''', 'القواعد الأربع', 2, ARRAY['alqawaaidal arbaa', 'alqawaidal arba', 'fourfundamentalprinciples']),
    ('Al-Usool Ath-Thalaathah', 'الأصول الثلاثة', 3, ARRAY['alusoolaththalaathah', 'usooluththalatha', 'threefundamentalprinciples']),
    ('Al-Arba''een An-Nawawiyyah', 'الأربعون النووية', 4, ARRAY['alarbaeenannawawiyyah', 'alarbaeenannawawiyya', 'fortyahadithofimamannawawi'])
)
INSERT INTO courses (
  batch_id,
  mutoon_id,
  title,
  arabic_title,
  status,
  order_index
)
SELECT
  b.id,
  m.id,
  m.title,
  m.arabic_title,
  'upcoming',
  d.item_order
FROM batches b
CROSS JOIN defaults d
CROSS JOIN LATERAL (
  SELECT book.id, book.title, book.arabic_title
  FROM mutoon_books book
  WHERE lower(regexp_replace(book.title, '[^a-z0-9]', '', 'g')) =
        lower(regexp_replace(d.title, '[^a-z0-9]', '', 'g'))
     OR lower(regexp_replace(book.title, '[^a-z0-9]', '', 'g')) = ANY(d.title_aliases)
     OR book.arabic_title = d.arabic_title
  ORDER BY
    CASE
      WHEN lower(regexp_replace(book.title, '[^a-z0-9]', '', 'g')) =
           lower(regexp_replace(d.title, '[^a-z0-9]', '', 'g')) THEN 0
      ELSE 1
    END,
    book.created_at,
    book.id
  LIMIT 1
) m
WHERE b.code IN ('SN-B01', 'SN-B02', 'SN-B03', 'SN-B04', 'SN-B05', 'SN-B06', 'SN-B07', 'SN-B08')
ON CONFLICT (batch_id, mutoon_id) DO NOTHING;