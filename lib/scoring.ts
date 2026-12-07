export type RecitalCalculationMethod = 'sum' | 'average' | 'convert_to_fixed';

export interface RecitalAttendanceRow {
  marksAwarded: number | null;
  participationStatus: string;
}

/**
 * Compute a student's live recital marks from their attendance rows, per
 * architecture plan Section 3.5 (v2.1).
 *
 * - Only `attended` rows contribute marks; `absent`, `excused`, and
 *   `scheduled` rows all count as 0 (Q7).
 * - `sum`: total of all session marks, capped at `maxRecitalMarks`.
 * - `average`: average over sessions with marks > 0, capped at
 *   `maxRecitalMarks`; 0 when there are none.
 * - `convert_to_fixed`: raw sum / maximum possible raw marks × convertTarget;
 *   0 when convertTarget is null.
 */
export function computeRecitalMarks(
  attendanceRows: RecitalAttendanceRow[],
  method: RecitalCalculationMethod,
  maxRecitalMarks: number,
  convertTarget: number | null,
): number {
  const marks = attendanceRows.map((row) =>
    row.participationStatus === 'attended' ? (row.marksAwarded ?? 0) : 0,
  );
  const sessionsWithMarks = marks.filter((m) => m > 0);
  const rawSum = marks.reduce((a, b) => a + b, 0);

  switch (method) {
    case 'sum':
      return Math.min(rawSum, maxRecitalMarks);

    case 'average':
      if (sessionsWithMarks.length === 0) return 0;
      return Math.min(
        sessionsWithMarks.reduce((a, b) => a + b, 0) / sessionsWithMarks.length,
        maxRecitalMarks,
      );

    case 'convert_to_fixed': {
      if (convertTarget === null || attendanceRows.length === 0) return 0;
      const maxPossibleRaw =
        attendanceRows.length * (maxRecitalMarks / (attendanceRows.length || 1));
      return (rawSum / maxPossibleRaw) * convertTarget;
    }
  }
}

/**
 * Effective weekly-thathbeet state for a batch, per architecture plan
 * Section 5.2 (Q4): 'enabled' forces on, 'disabled' forces off, and 'inherit'
 * falls back to the platform-wide default.
 */
export function isWeeklyThathbeetActive(
  batchOverride: 'inherit' | 'enabled' | 'disabled',
  platformDefault: boolean,
): boolean {
  if (batchOverride === 'enabled') return true;
  if (batchOverride === 'disabled') return false;
  return platformDefault;
}
