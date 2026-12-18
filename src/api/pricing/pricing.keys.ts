export const pricingKeys = {
  coursePricing: (courseId: string) => ['course-pricing', courseId] as const,
  /** Every year's earnings (invalidate this after a price change). */
  earnings: ['tutor-earnings'] as const,
  earningsForYear: (year: number | null) => ['tutor-earnings', year ?? 'current'] as const,
};
