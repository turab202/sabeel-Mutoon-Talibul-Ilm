import { ApiError } from '@/lib/api-helpers';
import { DISCIPLINES, LEVELS } from '@/lib/mutoon-constants';

export { DISCIPLINES, LEVELS };

/**
 * Field validation shared by POST /api/admin/mutoon and PUT /api/admin/mutoon/[id].
 * Mirrors the mutoon_books CHECK constraints.
 */
export function validateMutoonFields(body: Record<string, unknown>): void {
  const { title, arabicTitle, author, arabicAuthor, discipline, level,
    totalSections, totalLinesOrItems, summary, displayOrder, coverImageUrl, isActive } = body;
  if (
    typeof title !== 'string' || !title.trim()
    || typeof arabicTitle !== 'string' || !arabicTitle.trim()
    || typeof author !== 'string' || !author.trim()
    || typeof arabicAuthor !== 'string' || !arabicAuthor.trim()
    || typeof summary !== 'string' || !summary.trim()
  ) {
    throw new ApiError(400, 'Missing required fields');
  }
  if (typeof discipline !== 'string' || !(DISCIPLINES as readonly string[]).includes(discipline)) {
    throw new ApiError(400, 'discipline must be one of: ' + DISCIPLINES.join(', '));
  }
  if (typeof level !== 'string' || !(LEVELS as readonly string[]).includes(level)) {
    throw new ApiError(400, 'level must be one of: ' + LEVELS.join(', '));
  }
  if (
    !Number.isInteger(totalSections) || (totalSections as number) < 1
    || !Number.isInteger(totalLinesOrItems) || (totalLinesOrItems as number) < 1
  ) {
    throw new ApiError(400, 'totalSections and totalLinesOrItems must be numbers');
  }
  if (displayOrder !== undefined && (!Number.isInteger(displayOrder) || (displayOrder as number) < 0)) {
    throw new ApiError(400, 'displayOrder must be a non-negative integer');
  }
  if (coverImageUrl !== undefined && coverImageUrl !== null && typeof coverImageUrl !== 'string') {
    throw new ApiError(400, 'coverImageUrl must be a string or null');
  }
  if (isActive !== undefined && typeof isActive !== 'boolean') {
    throw new ApiError(400, 'isActive must be a boolean');
  }
}
