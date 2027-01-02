import { and, asc, eq, gte, lte } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import {
  dueDateUtc,
  publishedWeekWindow,
  weekdayLabel,
  type WeekWindow,
} from '@/lib/assignment-week';

type TxLike = Parameters<Parameters<typeof db.transaction>[0]>[0];

type ScheduleRow = typeof schema.studySchedules.$inferSelect;
type PackRow = typeof schema.weeklyPortionPacks.$inferSelect;
type AssignmentInsert = typeof schema.assignments.$inferInsert;

/**
 * Study-schedule rows that describe the published week.
 *
 * Prefers an exact `week_number` join, then falls back to rows whose date falls
 * inside the pack's Sun–Sat window — live data already diverges (pack week 10
 * vs schedule week 1), and an exact join would silently return zero rows.
 */
export async function selectWeekScheduleRows(
  tx: TxLike,
  batchId: string,
  weekNumber: number,
  weekWindow: WeekWindow,
): Promise<ScheduleRow[]> {
  const byWeek = await tx
    .select()
    .from(schema.studySchedules)
    .where(
      and(
        eq(schema.studySchedules.batchId, batchId),
        eq(schema.studySchedules.weekNumber, weekNumber),
      ),
    )
    .orderBy(asc(schema.studySchedules.date));
  if (byWeek.length > 0) return byWeek;

  return tx
    .select()
    .from(schema.studySchedules)
    .where(
      and(
        eq(schema.studySchedules.batchId, batchId),
        gte(schema.studySchedules.date, weekWindow.weekStart),
        lte(schema.studySchedules.date, weekWindow.weekEnd),
      ),
    )
    .orderBy(asc(schema.studySchedules.date));
}

export interface PackAssignmentRowInput {
  pack: PackRow;
  scheduleRows: ScheduleRow[];
  weeklyThathbeetActive: boolean;
  chosenCategory: 'daily_thathbeet' | 'new_memorization' | 'weekly_thathbeet';
  batchTimeZone: string;
}

/**
 * Expand a published weekly portion pack into the full week's assignment rows:
 * one `daily_thathbeet` row per day (Sun–Sat) of the pack's week window plus a
 * single `weekly_thathbeet` row when the batch has weekly thathbeet active.
 * The chosen-category assignment row is inserted by the caller separately, so
 * its slot is skipped here to avoid duplicates.
 *
 * Daily rows all share one portion label — thathbeet is revision of the same
 * material every day — taken from `study_schedules.daily_thathbeet_portion`
 * when a schedule row exists for the week, else the pack's portionLabel. Each
 * row gets its own `assigned_date` (the specific day) and is due by the
 * batch's daily submission time (schedule `submission_deadline`) on that day.
 */
export function buildPackAssignmentRows({
  pack,
  scheduleRows,
  weeklyThathbeetActive,
  chosenCategory,
  batchTimeZone,
}: PackAssignmentRowInput): {
  dailyRows: AssignmentInsert[];
  weeklyRow: AssignmentInsert | null;
} {
  const weekWindow = publishedWeekWindow(pack.publishedAt);
  const excerpt =
    (pack.arabicTextSlide ?? '').slice(0, 500) || pack.portionLabel;

  const dailySchedule = scheduleRows.find(
    (row) => (row.dailyThathbeetPortion ?? '').trim().length > 0,
  );
  const dailyPortionLabel =
    dailySchedule?.dailyThathbeetPortion?.trim() || pack.portionLabel;
  const dailyDeadline = dailySchedule?.submissionDeadline ?? null;

  const dailyRows: AssignmentInsert[] = [];
  for (const date of weekWindow.dates) {
    if (chosenCategory === 'daily_thathbeet' && date === pack.publishedAt) {
      continue;
    }
    const dayLabel = weekdayLabel(date);
    dailyRows.push({
      batchId: pack.batchId,
      courseId: pack.courseId,
      mutoonId: pack.mutoonId,
      weeklyPortionId: pack.id,
      category: 'daily_thathbeet',
      source: 'weekly_portion',
      cadence: 'daily',
      title: `Week ${pack.weekNumber} Daily Thathbeet — ${dayLabel} ${date}`,
      portionLabel: dailyPortionLabel,
      arabicExcerpt: excerpt,
      assignedDate: date,
      dayLabel,
      weekStartDate: weekWindow.weekStart,
      weekEndDate: weekWindow.weekEnd,
      dueDate: dueDateUtc(date, dailyDeadline, batchTimeZone),
      weekNumber: pack.weekNumber,
    });
  }

  let weeklyRow: AssignmentInsert | null = null;
  if (weeklyThathbeetActive && chosenCategory !== 'weekly_thathbeet') {
    const weeklySchedule = scheduleRows.find(
      (row) => (row.weeklyThathbeetPortion ?? '').trim().length > 0,
    );
    const portionLabel =
      weeklySchedule?.weeklyThathbeetPortion?.trim() || pack.portionLabel;
    weeklyRow = {
      batchId: pack.batchId,
      courseId: pack.courseId,
      mutoonId: pack.mutoonId,
      weeklyPortionId: pack.id,
      category: 'weekly_thathbeet',
      source: 'weekly_portion',
      cadence: 'weekly_once',
      title: `Week ${pack.weekNumber} Weekly Thathbeet — ${portionLabel}`,
      portionLabel,
      arabicExcerpt: excerpt,
      assignedDate: pack.publishedAt,
      weekStartDate: weekWindow.weekStart,
      weekEndDate: weekWindow.weekEnd,
      dueDate: dueDateUtc(
        weekWindow.weekEnd,
        weeklySchedule?.submissionDeadline ?? null,
        batchTimeZone,
      ),
      weekNumber: pack.weekNumber,
    };
  }

  return { dailyRows, weeklyRow };
}

/**
 * Due instant for the week's once-weekly checkpoint (new memorization /
 * weekly thathbeet): end of Saturday of the published week in the batch's
 * timezone, at the schedule's submission deadline when one is known.
 */
export function packWeeklyDueDate(
  publishedAt: string,
  submissionDeadline: string | null | undefined,
  batchTimeZone: string,
): Date {
  return dueDateUtc(
    publishedWeekWindow(publishedAt).weekEnd,
    submissionDeadline ?? null,
    batchTimeZone,
  );
}
