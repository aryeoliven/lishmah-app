import { HE } from '../i18n/he';
import type { QuizQuestion, VerseData } from '../types';

const SACRED_CONSONANTS = new Set(['יהוה', 'אלהים', 'אדני']);
const COMMON_STOP_CONSONANTS = new Set([
  'את',
  'על',
  'אל',
  'כי',
  'לא',
  'אשר',
  'כל',
  'מן',
  'עם',
  'גם',
  'זה',
  'זאת',
  'הוא',
  'היא',
]);

function consonantsOnly(word: string): string {
  return word.replace(/[^\u05D0-\u05EA]/g, '');
}

function cleanDisplayWord(token: string): string {
  return token.replace(/[׃.,;:"'()[\]{}]/g, '').trim();
}

export function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function truncateWords(text: string, maxWords: number): string {
  const tokens = text.trim().split(/\s+/);
  if (tokens.length <= maxWords) {
    return text.replace(/׃$/, '').trim();
  }
  return `${tokens.slice(0, maxWords).join(' ').replace(/׃$/, '')}...`;
}

function formatVerseRef(verse: VerseData): string {
  return HE.study.chapterVerseBadge(verse.chapter, verse.verseNumber);
}

function buildFillBlankQuestion(verses: VerseData[]): QuizQuestion {
  // Prefer compact-to-medium length verses for comfortable reading
  const sortedCandidates = [...verses].sort((a, b) => {
    const lenA = a.hebrewClean.split(/\s+/).length;
    const lenB = b.hebrewClean.split(/\s+/).length;
    const scoreA = Math.abs(lenA - 10);
    const scoreB = Math.abs(lenB - 10);
    return scoreA - scoreB;
  });

  const targetVerse = sortedCandidates[0] ?? verses[0];
  const rawTokens = targetVerse.hebrewClean.split(/\s+/).filter(Boolean);

  // Pick a meaningful word inside the verse
  const eligibleIndices: number[] = [];
  rawTokens.forEach((tok, idx) => {
    // Expand maqaf-joined clusters only if standalone words are scarce
    if (tok.includes('־')) return;
    const cons = consonantsOnly(tok);
    if (
      cons.length >= 3 &&
      !SACRED_CONSONANTS.has(cons) &&
      !COMMON_STOP_CONSONANTS.has(cons)
    ) {
      eligibleIndices.push(idx);
    }
  });

  let chosenIdx =
    eligibleIndices.length > 0
      ? eligibleIndices[Math.floor(eligibleIndices.length / 2)]
      : -1;

  if (chosenIdx === -1) {
    // Fallback to any word with >= 2 consonants not sacred
    rawTokens.forEach((tok, idx) => {
      const cons = consonantsOnly(tok);
      if (chosenIdx === -1 && cons.length >= 2 && !SACRED_CONSONANTS.has(cons)) {
        chosenIdx = idx;
      }
    });
  }
  if (chosenIdx === -1) chosenIdx = 0;

  const chosenRaw = rawTokens[chosenIdx];
  const endsWithSofPasuq = chosenRaw.endsWith('׃');
  const correctWord = cleanDisplayWord(chosenRaw);
  const correctConsonants = consonantsOnly(correctWord);

  const maskedTokens = rawTokens.map((tok, idx) => {
    if (idx !== chosenIdx) return tok;
    return endsWithSofPasuq ? `${HE.quiz.blankToken}׃` : HE.quiz.blankToken;
  });

  // Collect distinct distractor words from other verses in the aliyah
  const distractorMap = new Map<string, string>();
  for (const v of verses) {
    if (v.id === targetVerse.id) continue;
    for (const tok of v.hebrewClean.split(/\s+/)) {
      if (tok.includes('־')) continue;
      const cleaned = cleanDisplayWord(tok);
      const cons = consonantsOnly(cleaned);
      if (
        cons.length >= 3 &&
        cons !== correctConsonants &&
        !SACRED_CONSONANTS.has(cons) &&
        !COMMON_STOP_CONSONANTS.has(cons) &&
        !distractorMap.has(cons)
      ) {
        distractorMap.set(cons, cleaned);
      }
    }
  }

  // If still fewer than 2 distractors, allow words from same verse or shorter words
  if (distractorMap.size < 2) {
    for (const v of verses) {
      for (const tok of v.hebrewClean.split(/[\s־]+/)) {
        const cleaned = cleanDisplayWord(tok);
        const cons = consonantsOnly(cleaned);
        if (
          cons.length >= 2 &&
          cons !== correctConsonants &&
          !SACRED_CONSONANTS.has(cons) &&
          !distractorMap.has(cons)
        ) {
          distractorMap.set(cons, cleaned);
        }
      }
    }
  }

  const distractors = shuffleArray(Array.from(distractorMap.values())).slice(0, 2);
  const options = shuffleArray([
    { id: 'opt-correct', text: correctWord, isTorahFont: true },
    ...distractors.map((word, idx) => ({
      id: `opt-dist-${idx}`,
      text: word,
      isTorahFont: true,
    })),
  ]);

  return {
    id: 'q1-fill-blank',
    type: 'fill-blank',
    promptLabel: HE.quiz.fillBlankPrompt,
    verseContext: maskedTokens.join(' '),
    verseRefBadge: formatVerseRef(targetVerse),
    options,
    correctOptionId: 'opt-correct',
  };
}

function buildTranslationMatchQuestion(
  verses: VerseData[],
  usedVerseId: string
): QuizQuestion {
  const withOnkelos = verses.filter((v) => v.onkelosClean.trim().length > 6);

  if (withOnkelos.length >= 3) {
    const preferred =
      withOnkelos.find((v) => v.id !== usedVerseId && v.indexInStep > 0) ??
      withOnkelos[0];

    const otherVerses = shuffleArray(
      withOnkelos.filter(
        (v) =>
          v.id !== preferred.id &&
          v.onkelosClean.trim() !== preferred.onkelosClean.trim()
      )
    ).slice(0, 2);

    if (otherVerses.length === 2) {
      const options = shuffleArray([
        {
          id: 'onk-correct',
          text: truncateWords(preferred.onkelosClean, 11),
          isTorahFont: true,
        },
        ...otherVerses.map((v, idx) => ({
          id: `onk-dist-${idx}`,
          text: truncateWords(v.onkelosClean, 11),
          isTorahFont: true,
        })),
      ]);

      return {
        id: 'q2-match-translation',
        type: 'multiple-choice',
        promptLabel: HE.quiz.matchTranslationPrompt,
        verseContext: truncateWords(preferred.hebrewClean, 14),
        verseRefBadge: formatVerseRef(preferred),
        options,
        correctOptionId: 'onk-correct',
      };
    }
  }

  // Fallback: match second half of a Torah verse
  const target =
    verses.find((v) => v.id !== usedVerseId && v.hebrewClean.split(/\s+/).length >= 6) ??
    verses[Math.min(1, verses.length - 1)];
  const words = target.hebrewClean.split(/\s+/);
  const splitPoint = Math.max(2, Math.floor(words.length / 2));
  const firstHalf = `${words.slice(0, splitPoint).join(' ')} ...`;
  const secondHalf = truncateWords(words.slice(splitPoint).join(' '), 9);

  const otherConts = shuffleArray(
    verses
      .filter((v) => v.id !== target.id)
      .map((v) => {
        const w = v.hebrewClean.split(/\s+/);
        const sp = Math.max(1, Math.floor(w.length / 2));
        return truncateWords(w.slice(sp).join(' '), 9);
      })
      .filter((s) => s && s !== secondHalf)
  ).slice(0, 2);

  const options = shuffleArray([
    { id: 'cont-correct', text: secondHalf, isTorahFont: true },
    ...otherConts.map((txt, idx) => ({
      id: `cont-dist-${idx}`,
      text: txt,
      isTorahFont: true,
    })),
  ]);

  return {
    id: 'q2-match-continuation',
    type: 'multiple-choice',
    promptLabel: HE.quiz.matchContinuationPrompt,
    verseContext: firstHalf,
    verseRefBadge: formatVerseRef(target),
    options,
    correctOptionId: 'cont-correct',
  };
}

function buildBinaryOrderQuestion(verses: VerseData[]): QuizQuestion {
  const n = verses.length;
  let earlyIdx = 0;
  let lateIdx = Math.max(1, n - 1);

  if (n >= 5) {
    earlyIdx = Math.floor(Math.random() * Math.max(2, Math.floor(n * 0.38)));
    const minLate = Math.max(earlyIdx + 2, Math.floor(n * 0.6));
    lateIdx =
      minLate + Math.floor(Math.random() * Math.max(1, n - minLate));
  } else if (n >= 2) {
    earlyIdx = 0;
    lateIdx = n - 1;
  }

  const earlyVerse = verses[earlyIdx];
  const lateVerse = verses[Math.min(n - 1, Math.max(earlyIdx + 1, lateIdx))];

  const swap = Math.random() < 0.5;
  const firstCardVerse = swap ? lateVerse : earlyVerse;
  const secondCardVerse = swap ? earlyVerse : lateVerse;

  return {
    id: 'q3-binary-order',
    type: 'binary-order',
    promptLabel: HE.quiz.binaryOrderPrompt,
    options: [
      {
        id: firstCardVerse.id === earlyVerse.id ? 'order-early' : 'order-late',
        subBadge: HE.quiz.optionCardA,
        text: truncateWords(firstCardVerse.hebrewClean, 11),
        isTorahFont: true,
      },
      {
        id: secondCardVerse.id === earlyVerse.id ? 'order-early' : 'order-late',
        subBadge: HE.quiz.optionCardB,
        text: truncateWords(secondCardVerse.hebrewClean, 11),
        isTorahFont: true,
      },
    ],
    correctOptionId: 'order-early',
  };
}

export function generateAliyahQuiz(verses: VerseData[]): QuizQuestion[] {
  const q1 = buildFillBlankQuestion(verses);
  const usedVerse = verses.find(
    (v) => formatVerseRef(v) === q1.verseRefBadge
  );
  const q2 = buildTranslationMatchQuestion(verses, usedVerse?.id ?? '');
  const q3 = buildBinaryOrderQuestion(verses);

  return [q1, q2, q3];
}
