import { sql } from 'drizzle-orm';
import { AnyPgColumn, boolean, check, date, index, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { batches } from './batches';
import { users } from './users';

export const announcements = pgTable(
  'announcements',
  {
    id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
    title: text('title').notNull(),
    body: text('body').notNull(),
    category: text('category'),
    audience: text('audience').notNull(),
    batchId: uuid('batch_id').references((): AnyPgColumn => batches.id),
    priority: text('priority').notNull(),
    publishedAt: date('published_at').notNull(),
    expiresAt: date('expires_at'),
    attachmentTitle: text('attachment_title'),
    attachmentUrl: text('attachment_url'),
    archived: boolean('archived').notNull().default(false),
    authorId: uuid('author_id').references(() => users.id),
    authorName: text('author_name').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().default(sql`now()`),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().default(sql`now()`),
  },
  (table) => [
    check(
      'announcements_category_check',
      sql`category IN ('general_notice','weekly_schedule','results_published','exam_announcement','live_recital_notice','mutoon_update','other')`,
    ),
    check('announcements_audience_check', sql`audience IN ('all','batch','teachers')`),
    check('announcements_priority_check', sql`priority IN ('standard','important')`),
    index('announcements_batch_id_idx').on(table.batchId),
  ],
);

export const notifications = pgTable(
  'notifications',
  {
    id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
    recipientUserId: uuid('recipient_user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    recipientRole: text('recipient_role').notNull(),
    title: text('title').notNull(),
    message: text('message').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().default(sql`now()`),
    readAt: timestamp('read_at', { withTimezone: true }),
    href: text('href').notNull(),
  },
  (table) => [
    index('notifications_recipient_unread_idx')
      .on(table.recipientUserId)
      .where(sql`read_at IS NULL`),
  ],
);
