import { HE } from '../i18n/he';
import { supabase } from '../lib/supabase';
import type {
  CuratedQuestionRow,
  CuratedQuestionType,
  QuizQuestion,
  StepNumber,
  VerseData,
} from '../types';
import { generateAliyahQuiz, shuffleArray } from '../utils/quizGenerator';
import { normalizeParashaKey } from './sefaria';

const VALID_TYPES = new Set<CuratedQuestionType>([
  'multiple_choice',
  'fill_blank',
  'binary',
]);

function normalizeOptionsArray(rawOptions: unknown): string[] {
  if (Array.isArray(rawOptions)) {
    return rawOptions
      .map((item) => (typeof item === 'string' ? item.trim() : ''))
      .filter((s) => s.length > 0);
  }
  return [];
}

function mapRowToCuratedQuestion(
  raw: Record<string, unknown>
): CuratedQuestionRow | null {
  const id = typeof raw.id === 'string' ? raw.id : String(raw.id ?? '');
  const parasha_key =
    typeof raw.parasha_key === 'string' ? raw.parasha_key : '';
  const aliyah_num = Number(raw.aliyah_num ?? 0) as StepNumber;
  const language = typeof raw.language === 'string' ? raw.language : 'he';
  const qType = raw.question_type as CuratedQuestionType;
  const prompt = typeof raw.prompt === 'string' ? raw.prompt.trim() : '';
  const options = normalizeOptionsArray(raw.options);
  const correct_index = Number(raw.correct_index ?? 0);
  const sort_order = Number(raw.sort_order ?? 0);

  if (
    !id ||
    !parasha_key ||
    aliyah_num < 1 ||
    aliyah_num > 7 ||
    !VALID_TYPES.has(qType) ||
    !prompt ||
    options.length < 2 ||
    correct_index < 0 ||
    correct_index >= options.length
  ) {
    return null;
  }

  return {
    id,
    parasha_key,
    aliyah_num,
    language,
    question_type: qType,
    prompt,
    options,
    correct_index,
    sort_order,
  };
}

/**
 * The answers in a new order each time, each with the id of its place in the row.
 * "נכון / לא נכון" keeps its order, because that is how it is read.
 */
function orderedOptions(
  row: CuratedQuestionRow,
  count: number
): { id: string; text: string }[] {
  const options = row.options.slice(0, count).map((text, idx) => ({
    id: `curated-${row.id}-opt-${idx}`,
    text,
  }));
  const isTrueFalse = options.some((o) => o.text === 'לא נכון');
  return isTrueFalse ? options : shuffleArray(options);
}

export function mapCuratedRowToQuizQuestion(
  row: CuratedQuestionRow
): QuizQuestion {
  const correctId = `curated-${row.id}-opt-${row.correct_index}`;

  if (row.question_type === 'fill_blank') {
    const lines = row.prompt
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);

    let promptLabel: string = HE.quiz.fillBlankPrompt;
    let rawVerseText = row.prompt.trim();

    if (lines.length > 1 && /_{2,}/.test(lines.slice(1).join(' '))) {
      promptLabel = lines[0];
      rawVerseText = lines.slice(1).join(' ');
    }

    const normalizedVerseContext = /_{2,}/.test(rawVerseText)
      ? rawVerseText.replace(/_{2,}/g, HE.quiz.blankToken)
      : rawVerseText;

    return {
      id: `curated-${row.id}`,
      type: 'fill-blank',
      promptLabel,
      verseContext: normalizedVerseContext,
      options: orderedOptions(row, 3).map((option) => ({
        ...option,
        isTorahFont: true,
      })),
      correctOptionId: correctId,
    };
  }

  if (row.question_type === 'binary') {
    const lines = row.prompt
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    const promptLabel = lines[0] ?? row.prompt;
    const verseContext =
      lines.length > 1 ? lines.slice(1).join(' ') : undefined;

    return {
      id: `curated-${row.id}`,
      type: 'binary-order',
      promptLabel,
      verseContext,
      options: orderedOptions(row, 2).map((option, idx) => ({
        ...option,
        subBadge:
          idx === 0
            ? HE.quiz.curatedBinaryBadgeA
            : HE.quiz.curatedBinaryBadgeB,
        isTorahFont: true,
      })),
      correctOptionId: correctId,
    };
  }

  // multiple_choice
  const lines = row.prompt
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  const promptLabel = lines[0] ?? row.prompt;
  const verseContext =
    lines.length > 1 ? lines.slice(1).join(' ') : undefined;

  return {
    id: `curated-${row.id}`,
    type: 'multiple-choice',
    promptLabel,
    verseContext,
    options: orderedOptions(row, 3).map((option) => ({
      ...option,
      isTorahFont: true,
    })),
    correctOptionId: correctId,
  };
}

export async function fetchCuratedQuestionsForAliyah(
  parashaKey: string,
  aliyahNum: StepNumber
): Promise<CuratedQuestionRow[]> {
  if (!supabase) return [];
  const normalizedKey = normalizeParashaKey(parashaKey);

  try {
    const { data, error } = await supabase
      .from('parasha_questions')
      .select(
        'id, parasha_key, aliyah_num, language, question_type, prompt, options, correct_index, sort_order'
      )
      .eq('parasha_key', normalizedKey)
      .eq('aliyah_num', aliyahNum)
      .eq('language', 'he')
      .order('sort_order', { ascending: true });

    if (error || !Array.isArray(data)) return [];

    const mapped: CuratedQuestionRow[] = [];
    for (const raw of data) {
      const parsed = mapRowToCuratedQuestion(raw as Record<string, unknown>);
      if (parsed) mapped.push(parsed);
    }
    return mapped;
  } catch {
    return [];
  }
}

/**
 * Smart Hybrid Quiz Builder:
 * Always returns 3 questions total:
 * - 3+ curated => first 3 curated questions
 * - 1 or 2 curated => curated questions first + remaining slots padded from auto-generated questions
 * - 0 curated (or offline) => 3 auto-generated questions
 */
export async function fetchHybridQuizQuestions(
  parashaKey: string,
  aliyahNum: StepNumber,
  verses: VerseData[]
): Promise<QuizQuestion[]> {
  const autoQuestions = generateAliyahQuiz(verses);
  const curatedRows = await fetchCuratedQuestionsForAliyah(
    parashaKey,
    aliyahNum
  );

  if (curatedRows.length === 0) {
    return autoQuestions;
  }

  const curatedQuiz = curatedRows
    .slice(0, 3)
    .map((row) => mapCuratedRowToQuizQuestion(row));

  if (curatedQuiz.length >= 3) {
    return curatedQuiz.slice(0, 3);
  }

  // Pad remaining slots with auto-generated questions, preferring unused question types
  const usedTypes = new Set(curatedQuiz.map((q) => q.type));
  const preferredAuto = [
    ...autoQuestions.filter((q) => !usedTypes.has(q.type)),
    ...autoQuestions.filter((q) => usedTypes.has(q.type)),
  ];

  const needed = 3 - curatedQuiz.length;
  return [...curatedQuiz, ...preferredAuto.slice(0, needed)];
}

export async function saveCuratedQuestionInCloud(input: {
  id?: string;
  parashaKey: string;
  aliyahNum: StepNumber;
  questionType: CuratedQuestionType;
  prompt: string;
  options: string[];
  correctIndex: number;
  sortOrder: number;
}): Promise<boolean> {
  if (!supabase) return false;
  const normalizedKey = normalizeParashaKey(input.parashaKey);

  try {
    const payload = {
      parasha_key: normalizedKey,
      aliyah_num: input.aliyahNum,
      language: 'he',
      question_type: input.questionType,
      prompt: input.prompt.trim(),
      options: input.options.map((o) => o.trim()),
      correct_index: input.correctIndex,
      sort_order: input.sortOrder,
    };

    if (input.id) {
      const { error } = await supabase
        .from('parasha_questions')
        .update(payload)
        .eq('id', input.id);
      return !error;
    }

    const { error } = await supabase
      .from('parasha_questions')
      .insert(payload);
    return !error;
  } catch {
    return false;
  }
}

export async function deleteCuratedQuestionInCloud(
  questionId: string
): Promise<boolean> {
  if (!supabase) return false;
  try {
    const { error } = await supabase
      .from('parasha_questions')
      .delete()
      .eq('id', questionId);
    return !error;
  } catch {
    return false;
  }
}

export async function bulkImportQuestionsJsonInCloud(
  parashaKey: string,
  rawJsonText: string
): Promise<{ ok: boolean; importedCount?: number; errorMessage?: string }> {
  if (!supabase) {
    return { ok: false, errorMessage: HE.admin.questionsTab.questionErrorToast };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJsonText);
  } catch {
    return { ok: false, errorMessage: HE.admin.questionsTab.bulkInvalidJson };
  }

  if (!Array.isArray(parsed) || parsed.length === 0) {
    return { ok: false, errorMessage: HE.admin.questionsTab.bulkInvalidJson };
  }

  const normalizedKey = normalizeParashaKey(parashaKey);
  const rowsToInsert: {
    parasha_key: string;
    aliyah_num: number;
    language: string;
    question_type: CuratedQuestionType;
    prompt: string;
    options: string[];
    correct_index: number;
    sort_order: number;
  }[] = [];

  const orderTracker = new Map<number, number>();

  for (let i = 0; i < parsed.length; i++) {
    const item = parsed[i] as Record<string, unknown> | null;
    if (!item || typeof item !== 'object') {
      return {
        ok: false,
        errorMessage: HE.admin.questionsTab.bulkItemError(
          i,
          HE.admin.questionsTab.bulkInvalidJson
        ),
      };
    }

    const aliyahNum = Number(item.aliyah_num);
    if (!Number.isInteger(aliyahNum) || aliyahNum < 1 || aliyahNum > 7) {
      return {
        ok: false,
        errorMessage: HE.admin.questionsTab.bulkItemError(
          i,
          HE.admin.questionsTab.bulkErrAliyah
        ),
      };
    }

    const qType = item.question_type as CuratedQuestionType;
    if (!VALID_TYPES.has(qType)) {
      return {
        ok: false,
        errorMessage: HE.admin.questionsTab.bulkItemError(
          i,
          HE.admin.questionsTab.bulkErrType
        ),
      };
    }

    const prompt = typeof item.prompt === 'string' ? item.prompt.trim() : '';
    if (!prompt) {
      return {
        ok: false,
        errorMessage: HE.admin.questionsTab.bulkItemError(
          i,
          HE.admin.questionsTab.bulkErrPrompt
        ),
      };
    }

    const expectedOptionsCount = qType === 'binary' ? 2 : 3;
    const rawOpts = Array.isArray(item.options) ? item.options : [];
    const cleanedOpts = rawOpts
      .map((o) => (typeof o === 'string' ? o.trim() : ''))
      .filter((o) => o.length > 0);

    if (cleanedOpts.length !== expectedOptionsCount) {
      return {
        ok: false,
        errorMessage: HE.admin.questionsTab.bulkItemError(
          i,
          HE.admin.questionsTab.bulkErrOptionsCount(expectedOptionsCount)
        ),
      };
    }

    const correctIdx = Number(item.correct_index);
    if (
      !Number.isInteger(correctIdx) ||
      correctIdx < 0 ||
      correctIdx >= cleanedOpts.length
    ) {
      return {
        ok: false,
        errorMessage: HE.admin.questionsTab.bulkItemError(
          i,
          HE.admin.questionsTab.bulkErrCorrectIdx
        ),
      };
    }

    const nextSort = (orderTracker.get(aliyahNum) ?? 0) + 1;
    orderTracker.set(aliyahNum, nextSort);

    rowsToInsert.push({
      parasha_key: normalizedKey,
      aliyah_num: aliyahNum,
      language: 'he',
      question_type: qType,
      prompt,
      options: cleanedOpts,
      correct_index: correctIdx,
      sort_order: nextSort,
    });
  }

  try {
    const { error } = await supabase
      .from('parasha_questions')
      .insert(rowsToInsert);
    if (error) {
      return {
        ok: false,
        errorMessage: HE.admin.questionsTab.questionErrorToast,
      };
    }
    return { ok: true, importedCount: rowsToInsert.length };
  } catch {
    return {
      ok: false,
      errorMessage: HE.admin.questionsTab.questionErrorToast,
    };
  }
}
