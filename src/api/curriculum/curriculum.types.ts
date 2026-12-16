import type {
  CurriculumDto,
  TutorLessonSummaryDto,
  TutorSubunitDto,
  TutorUnitDto,
} from './curriculum.dto';

/** Which level of the tree an action is about. */
export type CurriculumLevel = 'unit' | 'subunit' | 'lesson';

/** Where a lesson sits in the tree (see findLesson). */
export interface LessonLocation {
  unit: TutorUnitDto;
  /** 1-based position of the unit in the course. */
  unitNumber: number;
  subunit: TutorSubunitDto;
  lesson: TutorLessonSummaryDto;
}

export type CurriculumUnits = CurriculumDto['units'];
