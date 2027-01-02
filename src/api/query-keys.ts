import { achievementKeys } from './achievements/achievements.keys';
import { catalogKeys } from './catalog/catalog.keys';
import { chapterKeys } from './chapters/chapters.keys';
import { courseKeys } from './courses/courses.keys';
import { curriculumKeys } from './curriculum/curriculum.keys';
import { insightKeys } from './insights/insights.keys';
import { lessonKeys } from './lessons/lessons.keys';
import { pastPaperKeys } from './past-papers/past-papers.keys';
import { pricingKeys } from './pricing/pricing.keys';
import { profileKeys } from './profile/profile.keys';
import { publishingKeys } from './publishing/publishing.keys';
import { qualificationKeys } from './qualifications/qualifications.keys';
import { quizKeys } from './quizzes/quizzes.keys';
import { reportKeys } from './reports/reports.keys';
import { reviewKeys } from './reviews/reviews.keys';
import { videoQuestionKeys } from './video-questions/video-questions.keys';
import { videoKeys } from './videos/videos.keys';

/**
 * Every TanStack Query key of the Tutor App in one object. Each API area owns
 * its keys (`<area>/<area>.keys.ts`); this only collects them for code that
 * touches several areas' caches. All data belongs to the signed-in tutor.
 */
export const queryKeys = {
  ...profileKeys,
  ...qualificationKeys,
  ...achievementKeys,
  ...courseKeys,
  ...publishingKeys,
  ...reviewKeys,
  ...insightKeys,
  ...pricingKeys,
  ...videoKeys,
  ...videoQuestionKeys,
  ...curriculumKeys,
  ...lessonKeys,
  chapters: chapterKeys.chapters,
  allChapters: chapterKeys.all,
  ...pastPaperKeys,
  ...quizKeys,
  ...reportKeys,
  ...catalogKeys,
};
