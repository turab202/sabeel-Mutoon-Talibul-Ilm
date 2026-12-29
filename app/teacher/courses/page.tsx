import { redirect } from 'next/navigation';

export default function TeacherCoursesRedirect() {
  redirect('/teacher/batches');
}
