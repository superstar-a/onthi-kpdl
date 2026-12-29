import { Question } from '../types';
import { SLIDE_QUESTIONS_A } from './slideQuestionsA';
import { SLIDE_QUESTIONS_B } from './slideQuestionsB';
import { DOCX_UTC_QUESTIONS } from './docxUtcQuestions';
import { DOCX_MDT101_QUESTIONS } from './docxMdt101Questions';

export const ALL_QUESTIONS: Question[] = [
  ...SLIDE_QUESTIONS_A,
  ...SLIDE_QUESTIONS_B,
  ...DOCX_UTC_QUESTIONS,
  ...DOCX_MDT101_QUESTIONS,
];

export const QUESTION_MAP: Record<string, Question> = Object.fromEntries(
  ALL_QUESTIONS.map((q) => [q.id, q])
);
