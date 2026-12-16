import type { TutorQuizDto } from '@/api/quizzes';

/** Limits shared with the API (T-QZ-02, T-QZ-03, T-QZ-05). */
export const QUIZ_LIMITS = {
  minOptions: 2,
  maxOptions: 5,
  titleMax: 200,
  instructionsMax: 2000,
  questionMax: 5000,
  explanationMax: 5000,
  optionMax: 1000,
  passMarkDefault: 80,
  timeLimitMinMinutes: 1,
  timeLimitMaxMinutes: 240,
  importMaxRows: 200,
  importMaxBytes: 1024 * 1024,
} as const;

export type QuizProblemCode =
  | 'NO_QUESTIONS'
  | 'EMPTY_QUESTION'
  | 'TOO_FEW_OPTIONS'
  | 'TOO_MANY_OPTIONS'
  | 'NO_CORRECT_OPTION'
  | 'MULTIPLE_CORRECT_OPTIONS'
  | 'EMPTY_OPTION';

export interface QuizProblem {
  code: QuizProblemCode;
  /** 1-based question number, when the problem is about one question. */
  questionNumber?: number;
}

type Question = Pick<TutorQuizDto['questions'][number], 'questionText' | 'imageUrl' | 'options'>;

const filled = (text: string | null | undefined) => Boolean(text?.trim());

/**
 * What stops a quiz from being published (T-QZ-07), the same checks as the
 * API's: at least one question; each with text or an image, 2-5 options with
 * content, and exactly one correct option.
 */
export function quizProblems(questions: readonly Question[]): QuizProblem[] {
  if (questions.length === 0) return [{ code: 'NO_QUESTIONS' }];
  const problems: QuizProblem[] = [];
  questions.forEach((question, index) => {
    const questionNumber = index + 1;
    const add = (code: QuizProblemCode) => problems.push({ code, questionNumber });
    if (!filled(question.questionText) && !question.imageUrl) add('EMPTY_QUESTION');
    if (question.options.length < QUIZ_LIMITS.minOptions) add('TOO_FEW_OPTIONS');
    if (question.options.length > QUIZ_LIMITS.maxOptions) add('TOO_MANY_OPTIONS');
    const correct = question.options.filter((option) => option.isCorrect).length;
    if (correct === 0) add('NO_CORRECT_OPTION');
    else if (correct > 1) add('MULTIPLE_CORRECT_OPTIONS');
    if (question.options.some((option) => !filled(option.optionText) && !option.imageUrl)) {
      add('EMPTY_OPTION');
    }
  });
  return problems;
}

/** Problems the API listed in a 409 QUIZ_NOT_PUBLISHABLE answer. */
export function problemsFromDetails(details: unknown): QuizProblem[] {
  if (!Array.isArray(details)) return [];
  const result: QuizProblem[] = [];
  for (const item of details as unknown[]) {
    if (typeof item !== 'object' || item === null) continue;
    const { code, questionNumber } = item as { code?: unknown; questionNumber?: unknown };
    if (typeof code !== 'string') continue;
    result.push({
      code: code as QuizProblemCode,
      ...(typeof questionNumber === 'number' ? { questionNumber } : {}),
    });
  }
  return result;
}

export interface ImportRowError {
  row: number;
  column?: string;
  message: string;
}

/** Row errors from a failed CSV import (`details`: `{ row, column?, message }`). */
export function importErrorsFromDetails(details: unknown): ImportRowError[] {
  if (!Array.isArray(details)) return [];
  const result: ImportRowError[] = [];
  for (const item of details as unknown[]) {
    if (typeof item !== 'object' || item === null) continue;
    const { row, column, message } = item as { row?: unknown; column?: unknown; message?: unknown };
    if (typeof message !== 'string') continue;
    result.push({
      row: typeof row === 'number' ? row : 0,
      ...(typeof column === 'string' ? { column } : {}),
      message,
    });
  }
  return result;
}

/** The CSV header the import expects, and a template with two example rows. */
export const IMPORT_HEADER =
  'question,option_1,option_2,option_3,option_4,option_5,correct,explanation,review_lesson_id';

const BOM = String.fromCharCode(0xfeff);

export function importTemplate(
  examples: { question: string; options: string[]; explanation: string }[],
) {
  const cell = (value: string) =>
    /[",\n]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value;
  const rows = examples.map((example) => {
    const options = Array.from({ length: 5 }, (_, index) => example.options[index] ?? '');
    return [example.question, ...options, '1', example.explanation, ''].map(cell).join(',');
  });
  // A byte-order mark lets spreadsheet apps open Sinhala text as UTF-8.
  return `${BOM}${[IMPORT_HEADER, ...rows].join('\r\n')}\r\n`;
}

/** Time limit in whole minutes for the form; the API stores seconds. */
export function minutesOf(seconds: number | null): string {
  return seconds === null ? '' : String(Math.round(seconds / 60));
}
