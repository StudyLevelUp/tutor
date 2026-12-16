import { CourseFrame } from '@/components/courses/editor/course-frame';

/** Every course editor section shares the loaded course and the course nav. */
export default async function CourseLayout({
  params,
  children,
}: LayoutProps<'/[locale]/courses/[courseId]'>) {
  const { courseId } = await params;
  return <CourseFrame courseId={courseId}>{children}</CourseFrame>;
}
