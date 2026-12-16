import { describe, expect, it } from 'vitest';
import { niceAxis } from './chart-axis';
import {
  IMPORT_HEADER,
  importErrorsFromDetails,
  importTemplate,
  minutesOf,
  problemsFromDetails,
  quizProblems,
} from './quiz-rules';

const option = (optionText: string | null, isCorrect = false) => ({
  id: String(Math.random()),
  position: 0,
  optionText,
  imageUrl: null,
  isCorrect,
});
const question = (
  questionText: string | null,
  options: ReturnType<typeof option>[],
  imageUrl: string | null = null,
) => ({ questionText, imageUrl, options });

describe('quizProblems (T-QZ-07)', () => {
  it('needs at least one question', () => {
    expect(quizProblems([])).toEqual([{ code: 'NO_QUESTIONS' }]);
  });

  it('accepts a valid question', () => {
    expect(quizProblems([question('2 + 2?', [option('4', true), option('5')])])).toEqual([]);
  });

  it('accepts an image instead of text', () => {
    expect(quizProblems([question(null, [option('A', true), option('B')], 'https://img')])).toEqual(
      [],
    );
  });

  it('lists every problem with the question number', () => {
    const problems = quizProblems([
      question('ok', [option('a', true), option('b')]),
      question('  ', [option('a')]),
      question('two correct', [option('a', true), option('b', true), option(' ')]),
    ]);
    expect(problems).toEqual([
      { code: 'EMPTY_QUESTION', questionNumber: 2 },
      { code: 'TOO_FEW_OPTIONS', questionNumber: 2 },
      { code: 'NO_CORRECT_OPTION', questionNumber: 2 },
      { code: 'MULTIPLE_CORRECT_OPTIONS', questionNumber: 3 },
      { code: 'EMPTY_OPTION', questionNumber: 3 },
    ]);
  });

  it('caps a question at five options', () => {
    const six = Array.from({ length: 6 }, (_, index) => option(String(index), index === 0));
    expect(quizProblems([question('q', six)])).toEqual([
      { code: 'TOO_MANY_OPTIONS', questionNumber: 1 },
    ]);
  });
});

describe('API details', () => {
  it('reads publish problems and skips junk', () => {
    expect(
      problemsFromDetails([
        { code: 'NO_CORRECT_OPTION', questionNumber: 2, message: 'x' },
        { code: 'NO_QUESTIONS' },
        'junk',
        null,
      ]),
    ).toEqual([{ code: 'NO_CORRECT_OPTION', questionNumber: 2 }, { code: 'NO_QUESTIONS' }]);
    expect(problemsFromDetails(undefined)).toEqual([]);
  });

  it('reads CSV row errors', () => {
    expect(
      importErrorsFromDetails([
        { row: 3, column: 'correct', message: 'Use 1-5 or A-E.' },
        { message: 'Missing column: question.' },
        { row: 4 },
      ]),
    ).toEqual([
      { row: 3, column: 'correct', message: 'Use 1-5 or A-E.' },
      { row: 0, message: 'Missing column: question.' },
    ]);
  });
});

describe('importTemplate (T-QZ-05)', () => {
  it('writes a UTF-8 CSV with the header and quoted cells', () => {
    const csv = importTemplate([
      { question: 'Say "hi", please', options: ['a', 'b'], explanation: '' },
    ]);
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    const [header, row] = csv.slice(1).split('\r\n');
    expect(header).toBe(IMPORT_HEADER);
    expect(row).toBe('"Say ""hi"", please",a,b,,,,1,,');
  });
});

describe('minutesOf', () => {
  it('turns seconds into whole minutes, or empty for no limit', () => {
    expect(minutesOf(null)).toBe('');
    expect(minutesOf(1800)).toBe('30');
    expect(minutesOf(90)).toBe('2');
  });
});

describe('niceAxis', () => {
  it('rounds the top up to a 1-2-5 step', () => {
    expect(niceAxis(0)).toEqual({ top: 4, step: 1 });
    expect(niceAxis(3)).toEqual({ top: 3, step: 1 });
    expect(niceAxis(7)).toEqual({ top: 8, step: 2 });
    expect(niceAxis(37)).toEqual({ top: 40, step: 10 });
    expect(niceAxis(120)).toEqual({ top: 150, step: 50 });
  });
});
