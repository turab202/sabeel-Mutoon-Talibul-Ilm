import { ApiError } from '@/lib/api-helpers';

export const DISCIPLINES = ['Aqeedah', 'Hadith', 'Fiqh', 'Nahw', 'Mustalah', 'Adab'];
export const LEVELS = ['Foundational', 'Intermediate', 'Advanced'];

/**
 * Field validation shared by POST /api/admin/mutoon and PUT /api/admin/mutoon/[id].
 * Mirrors the mutoon_books CHECK constraints.
 */
export function validateMutoonFields(body: Record<string, unknown>): void {
  const { title, arabicTitle, author, arabicAuthor, discipline, level,
    totalSections, totalLinesOrItems, summary } = body;
  if (!title || !arabicTitle || !author || !arabicAuthor || !summary) {
    throw new ApiError(400, 'Missing required fields');
  }
  if (typeof discipline !== 'string' || !DISCIPLINES.includes(discipline)) {
    throw new ApiError(400, 'discipline must be one of: ' + DISCIPLINES.join(', '));
  }
  if (typeof level !== 'string' || !LEVELS.includes(level)) {
    throw new ApiError(400, 'level must be one of: ' + LEVELS.join(', '));
  }
  if (typeof totalSections !== 'number' || typeof totalLinesOrItems !== 'number') {
    throw new ApiError(400, 'totalSections and totalLinesOrItems must be numbers');
  }
}
