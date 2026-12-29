import { sql } from 'drizzle-orm';
import { check, integer, pgTable, text, timestamp, uuid, boolean } from 'drizzle-orm/pg-core';

export const programs = pgTable('programs', {
  id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  name: text('name').notNull(),
  arabicName: text('arabic_name').notNull(),
  description: text('description').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().default(sql`now()`),
});

export const mutoonBooks = pgTable(
  'mutoon_books',
  {
    id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
    title: text('title').notNull(),
    arabicTitle: text('arabic_title').notNull(),
    author: text('author').notNull(),
    arabicAuthor: text('arabic_author').notNull(),
    discipline: text('discipline').notNull(),
    level: text('level').notNull(),
    totalSections: integer('total_sections').notNull(),
    totalLinesOrItems: integer('total_lines_or_items').notNull(),
    summary: text('summary').notNull(),
    sampleArabicExcerpt: text('sample_arabic_excerpt'),
    displayOrder: integer('display_order').notNull().default(0),
    coverImageUrl: text('cover_image_url'),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().default(sql`now()`),
  },
  (table) => [
    check(
      'mutoon_books_discipline_check',
      sql`discipline IN ('Aqeedah','Hadith','Fiqh','Nahw','Mustalah','Adab')`,
    ),
    check(
      'mutoon_books_level_check',
      sql`level IN ('Foundational','Intermediate','Advanced')`,
    ),
  ],
);
