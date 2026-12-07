import {
  MOCK_BATCHES,
  MOCK_COURSES,
  MOCK_LESSONS,
  MOCK_MUTOON,
  MOCK_PROGRAM,
  MOCK_SCHEDULES,
} from '@/services/mock/data';
import { Batch, Course, Lesson, MutoonBook, Program, StudyScheduleEntry } from '@/types/domain';

export const programService = {
  async getProgram(): Promise<Program> {
    return MOCK_PROGRAM;
  },

  async getMutoonCatalog(): Promise<MutoonBook[]> {
    return MOCK_MUTOON;
  },

  async getBatches(): Promise<Batch[]> {
    return MOCK_BATCHES;
  },

  async getBatchById(batchId: string): Promise<Batch | undefined> {
    return MOCK_BATCHES.find((b) => b.id === batchId);
  },

  async getCoursesByBatch(batchId: string): Promise<Course[]> {
    return MOCK_COURSES.filter((c) => c.batchId === batchId);
  },

  async getLessonsByBatch(batchId: string): Promise<Lesson[]> {
    const batchCourseIds = MOCK_COURSES.filter((c) => c.batchId === batchId).map((c) => c.id);
    return MOCK_LESSONS.filter((l) => batchCourseIds.includes(l.courseId));
  },

  async getScheduleByBatch(batchId: string): Promise<StudyScheduleEntry[]> {
    return MOCK_SCHEDULES.filter((s) => s.batchId === batchId);
  },
};
