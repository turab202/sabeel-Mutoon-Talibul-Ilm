/**
 * Assignment Management has been merged into Weekly Portions.
 * This redirect ensures old bookmarks and links continue to work.
 */
import { redirect } from 'next/navigation';

export default function TeacherAssignmentsRedirectPage() {
  redirect('/teacher/materials');
}
